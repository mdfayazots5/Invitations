import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function texture(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  const result = new T.CanvasTexture(canvas);
  result.colorSpace = T.SRGBColorSpace;
  return result;
}

/** Merge rigid meshes sharing material and shadow state. Animated and instanced objects stay independent. */
export function batchMeshes(group: T.Group) {
  const buckets = new Map<string, T.Mesh<T.BufferGeometry, T.Material>[]>();
  for (const object of group.children) {
    if (!(object instanceof T.Mesh) || object instanceof T.InstancedMesh || Array.isArray(object.material)) continue;
    const key = `${object.material.id}:${object.castShadow}:${object.receiveShadow}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(object);
  }
  const originals = new Set<T.BufferGeometry>();
  for (const meshes of buckets.values()) {
    if (meshes.length < 2) continue;
    const parts = meshes.map((mesh) => {
      mesh.updateMatrix();
      originals.add(mesh.geometry);
      return (mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()).applyMatrix4(mesh.matrix);
    });
    const merged = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    if (!merged) continue;
    const joined = new T.Mesh(merged, meshes[0].material);
    joined.castShadow = meshes[0].castShadow;
    joined.receiveShadow = meshes[0].receiveShadow;
    group.remove(...meshes);
    group.add(joined);
  }
  for (const remaining of group.children) if (remaining instanceof T.Mesh) originals.delete(remaining.geometry);
  originals.forEach((geometry) => geometry.dispose());
}

export function bevelledPanel(width: number, height: number, depth: number, bevel: number) {
  const shape = new T.Shape();
  shape.moveTo(-width / 2, -height / 2);
  shape.lineTo(width / 2, -height / 2);
  shape.lineTo(width / 2, height / 2);
  shape.lineTo(-width / 2, height / 2);
  shape.closePath();
  return new T.ExtrudeGeometry(shape, {depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 2})
    .translate(0, 0, -depth / 2);
}

const grain = (x: number, y: number) => {
  const drift = Math.sin(y * .028 + x * .018) * 2 + Math.sin(y * .067) * .5;
  return Math.sin(x * .62 + drift) * .52 + Math.sin(x * 1.41 + drift * 2) * .30 + Math.sin(x * 3.2 + y * .028) * .12;
};

export function alongRail(geometry: T.BufferGeometry) {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * .68, uv.getX(i) * .65);
  return geometry;
}

export function woodMaterial() {
  const grainMap = (kind: 'color' | 'normal' | 'roughness') => texture(128, 128, (ctx) => {
    const image = ctx.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const n = grain(x, y), i = (y * 128 + x) * 4;
      if (kind === 'normal') {
        image.data[i] = 128 + (n - grain(x + 1, y)) * 14;
        image.data[i + 1] = 128 + (grain(x, y + 1) - n) * 21;
        image.data[i + 2] = 248;
      } else if (kind === 'roughness') {
        image.data[i] = image.data[i + 1] = image.data[i + 2] = 172 + n * 21;
      } else {
        const band = Math.sin(x * .07 + Math.sin(y * .02)) * 7;
        image.data[i] = 150 + n * 14 + band;
        image.data[i + 1] = 79 + n * 12 + band;
        image.data[i + 2] = 46 + n * 8 + band * .5;
      }
      image.data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  });
  const map = grainMap('color'), normalMap = grainMap('normal'), roughnessMap = grainMap('roughness');
  normalMap.colorSpace = roughnessMap.colorSpace = T.NoColorSpace;
  for (const item of [map, normalMap, roughnessMap]) item.wrapS = item.wrapT = T.RepeatWrapping;
  return new T.MeshPhysicalMaterial({map, normalMap, roughnessMap, roughness: .62, clearcoat: .25, clearcoatRoughness: .32});
}

export const brassMaterial = () => new T.MeshPhysicalMaterial({color: 0xaf7438, metalness: .85, roughness: .35});
