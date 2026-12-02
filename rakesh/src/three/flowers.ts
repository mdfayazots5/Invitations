import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {texture} from './materials';

export type Plant = {position: T.Vector3; size: number; color: T.Color; rotation?: T.Euler};

/** A curved lanceolate leaf with a raised center ridge and its UVs facing the tip. */
export function leafGeometry(width: number, length: number, fold = .12) {
  const geometry = new T.PlaneGeometry(1, 1, 2, 6);
  const vertices = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < vertices.count; i++) {
    const t = uv.getY(i), side = vertices.getX(i);
    const profile = Math.pow(Math.sin(t * Math.PI), .78);
    vertices.setXYZ(i, side * width * profile, t * length, (Math.sin(t * Math.PI * .9) - Math.abs(side) * profile * .78) * fold);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function leafMaterial() {
  const map = texture(64, 144, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 64, 0);
    gradient.addColorStop(0, '#47743b');
    gradient.addColorStop(.5, '#97a75c');
    gradient.addColorStop(1, '#54783e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 144);
    ctx.strokeStyle = '#c7d18b75';
    ctx.beginPath(); ctx.moveTo(32, 144); ctx.lineTo(32, 0); ctx.stroke();
    ctx.strokeStyle = '#dce3a144';
    for (let y = 18; y < 144; y += 10) {
      ctx.beginPath(); ctx.moveTo(1, y - 14); ctx.lineTo(32, y); ctx.lineTo(63, y - 14); ctx.stroke();
    }
  });
  return new T.MeshStandardMaterial({map, side: T.DoubleSide, roughness: .81});
}

export function blossomGeometry(petals = 12, flute = .18) {
  const components: T.BufferGeometry[] = [];
  for (let i = 0; i < petals; i++) {
    const inner = i % 2 === 1;
    const petal = new T.PlaneGeometry(1, 1, 2, 2);
    const vertex = petal.attributes.position;
    for (let k = 0; k < vertex.count; k++) {
      const u = vertex.getX(k), t = vertex.getY(k) + .5;
      vertex.setXYZ(k, u * (.07 + .27 * Math.sin(t * 2.05)), t * (inner ? .39 : .53), Math.sin(t * Math.PI * .65) * flute - .16 * Math.abs(u));
    }
    petal.rotateZ((i / petals) * Math.PI * 2);
    petal.computeVertexNormals();
    components.push(petal);
  }
  components.push(new T.SphereGeometry(.10, 6, 3).scale(1, .92, .60).translate(0, 0, .062));
  const geometry = mergeGeometries(components)!;
  components.forEach((petal) => petal.dispose());
  return geometry;
}

export function plantBatch(geometry: T.BufferGeometry, material: T.Material, plants: Plant[]) {
  const batch = new T.InstancedMesh(geometry, material, plants.length);
  const sample = new T.Object3D();
  plants.forEach(({position, size, color, rotation}, index) => {
    sample.position.copy(position);
    if (rotation) sample.rotation.copy(rotation);
    else sample.rotation.set(Math.sin(index * 2.1) * .49, Math.cos(index * 2.7) * .54, index * 2.39996);
    sample.scale.setScalar(size);
    sample.updateMatrix();
    batch.setMatrixAt(index, sample.matrix);
    batch.setColorAt(index, color);
  });
  return batch;
}
