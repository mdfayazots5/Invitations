import * as T from 'three';
import {texture} from './cradle';

const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const mat = (color: number, roughness = .8) => new T.MeshStandardMaterial({color, roughness});

export function createGarden(scene: T.Scene) {
  const cream = mat(0xf0d4ad);
  const sandstone = mat(0xbc8060);
  const bronze = mat(0xaf7438, .45);
  const leaf = mat(0x748446);
  const darkLeaf = mat(0x4d6637);
  const soil = mat(0x7f8251);
  const wood = mat(0x835640);
  const marble = mat(0xe8c5a3);
  const petalColors = [0xf3a481, 0xe78e69, 0xffd094, 0xffe5b6, 0xfbe8ca, 0xe5a344].map((color) => new T.Color(color));
  const tiles: T.Matrix4[] = [];
  const greenery: {position: T.Vector3; size: T.Vector3; color: T.Color}[] = [];
  const flowers: {position: T.Vector3; size: number; color: T.Color}[] = [];
  const plantingZones: {mesh: T.InstancedMesh; z: number}[] = [];
  const poses = new T.Object3D();
  const clusters = new T.SphereGeometry(1, 10, 7);
  const petals = new T.SphereGeometry(1, 6, 4);
  const foliageColors = [0x7e8c50, 0x566839, 0x879755, 0xa3a165, 0x657d49].map((color) => new T.Color(color));
  const put = (parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const box = (parent: T.Object3D, material: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) =>
    put(parent, new T.BoxGeometry(w, h, d), material, x, y, z);
  const tube = (parent: T.Object3D, curve: T.Curve<T.Vector3>, material: T.Material, radius: number) =>
    put(parent, new T.TubeGeometry(curve, 24, radius, 6), material, 0, 0, 0);

  const pavers = texture(192, 192, (ctx) => {
    ctx.fillStyle = '#f0d5b6';
    ctx.fillRect(0, 0, 192, 192);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 3 ? '#7e49301a' : '#ffffdf90';
      ctx.fillRect((i * 73.71) % 192, (i * i * 11.13) % 192, 1 + i % 3, 1);
    }
    ctx.strokeStyle = '#8d634329';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 188, 188);
  });
  box(scene, soil, 0, -.21, -46, 108, .4, 154);
  box(scene, sandstone, 0, -.022, -41, 5.4, .07, 113);
  for (const side of [-1, 1]) box(scene, cream, side * 2.73, .025, -41, .11, .13, 113);
  for (let row = 0; row < 88; row++) {
    for (let col = -2; col <= 2; col++) {
      poses.position.set(col * 1.02, .026, 13 - row * 1.27);
      poses.updateMatrix();
      tiles.push(poses.matrix.clone());
    }
  }
  const paving = new T.InstancedMesh(new T.BoxGeometry(.995, .06, 1.24), new T.MeshStandardMaterial({map: pavers}), tiles.length);
  tiles.forEach((matrix, index) => paving.setMatrixAt(index, matrix));
  scene.add(paving);

  function flowerBed(x: number, z: number, count: number, length = 3.6) {
    for (let i = 0; i < count; i++) {
      const px = x + Math.sin(i * 5.72) * .69;
      const pz = z + Math.cos(i * 4.13) * length / 2;
      const y = .23 + (Math.sin(i * 7.9) + 1) * .14;
      greenery.push({position: vec(px, y * .48, pz), size: vec(.235, y * .76, .20), color: foliageColors[i % 5]});
      if (i % 3 !== 0) flowers.push({position: vec(px, y, pz), size: .10 + (i % 4) * .023, color: petalColors[i % 6]});
    }
  }

  function flowersOn(curve: T.Curve<T.Vector3>, count: number, size: number) {
    for (let i = 0; i < count; i++) {
      const position = curve.getPoint(i / (count - 1));
      position.x += Math.sin(i * 7) * size * .81;
      position.z += Math.cos(i * 5) * size * .85;
      flowers.push({position, size: size * (.73 + i % 5 * .11), color: petalColors[i % 6]});
      if (i % 2 === 0) greenery.push({position, size: vec(size * 1.57, size * .74, size * 1.05), color: foliageColors[i % 5]});
    }
  }

  function tree(x: number, z: number, height: number, seed: number) {
    const trunk = new T.CatmullRomCurve3([vec(x, 0, z), vec(x - .12, height * .42, z), vec(x + .23, height * .86, z + .25)]);
    tube(scene, trunk, wood, height * .032);
    for (let i = 0; i < 5; i++) {
      const angle = seed + i * 2.4;
      const spread = height * (.22 + i % 2 * .07);
      const tip = vec(x + Math.cos(angle) * spread, height * (.70 + i % 3 * .105), z + Math.sin(angle) * spread);
      const branch = new T.CatmullRomCurve3([trunk.getPoint(.51 + i * .042), trunk.getPoint(.72).lerp(tip, .6), tip]);
      tube(scene, branch, wood, height * .014);
      greenery.push({position: tip, size: vec(height * .24, height * .17, height * .19), color: foliageColors[(i + seed) % 5]});
      for (let j = 0; j < 8; j++) {
        const p = tip.clone().add(vec(Math.sin(j * 2.7) * height * .17, Math.sin(j * 3.7) * height * .1, Math.cos(j * 2.2) * height * .15));
        greenery.push({position: p, size: vec(height * .11, height * .09, height * .10), color: foliageColors[(j + seed) % 5]});
        if ((i + j) % 3 === 0) flowers.push({position: p.clone().add(vec(0, height * .07, .18)), size: .16 + height * .01, color: petalColors[(i + j) % 6]});
      }
    }
  }

  function arch(x: number, z: number, half: number, spring: number, crown: number, decoration: boolean) {
    const archGroup = new T.Group();
    archGroup.position.set(x, 0, z);
    scene.add(archGroup);
    for (const side of [-1, 1]) {
      const pillarX = side * half;
      box(archGroup, cream, pillarX, spring / 2, 0, .47, spring, .62);
      box(archGroup, sandstone, pillarX, .17, 0, .74, .32, .85);
      box(archGroup, cream, pillarX, .39, 0, .61, .13, .72);
      box(archGroup, bronze, pillarX, spring - .16, 0, .56, .08, .68);
    }
    const archPath = new T.CatmullRomCurve3(Array.from({length: 17}, (_, i) => {
      const angle = Math.PI - Math.PI * i / 16;
      return vec(Math.cos(angle) * half, spring + Math.sin(angle) * crown, 0);
    }));
    tube(archGroup, archPath, cream, .246);
    const fineTrim = new T.CatmullRomCurve3(archPath.getPoints(18).map((p) => p.add(vec(0, 0, .222))));
    tube(archGroup, fineTrim, bronze, .032);
    if (decoration) {
      const garland = new T.CatmullRomCurve3(archPath.getPoints(22).map((p) => p.add(vec(x, .216, z + .14))));
      tube(scene, garland, leaf, .052);
      flowersOn(garland, 75, .164);
    }
  }

  const platform = (z: number, radius: number) => {
    put(scene, new T.CylinderGeometry(radius + .25, radius + .31, .15, 48), sandstone, 0, .09, z);
    put(scene, new T.CylinderGeometry(radius, radius + .06, .16, 48), marble, 0, .23, z);
    put(scene, new T.CylinderGeometry(radius, radius, .032, 48), bronze, 0, .149, z);
  };

  const lamps: T.Object3D[] = [];
  const glow = new T.MeshBasicMaterial({color: 0xffcb72, toneMapped: false});
  function lamp(x: number, z: number, size: number) {
    const group = new T.Group();
    group.position.set(x, .02, z);
    group.scale.setScalar(size);
    const profile = [[0, 0], [.27, 0], [.3, .055], [.19, .12], [.088, .22], [.077, .52], [.108, .58], [.07, .73], [.30, .77], [.35, .86], [.31, .91], [0, .91]];
    put(group, new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 15), bronze, 0, 0, 0);
    const flame = put(group, new T.SphereGeometry(1, 8, 6), glow, 0, .98, 0);
    flame.scale.set(.038, .105, .037);
    lamps.push(flame);
    scene.add(group);
  }

  for (const side of [-1, 1]) {
    for (let i = 0; i < 18; i++) flowerBed(side * (3.2 + (i % 3) * .31), 8 - i * 6.2, 19, 5.4);
    for (let i = 0; i < 12; i++) tree(side * (6.3 + (i % 3) * 1.14), 4 - i * 8.9, 3.5 + (i % 4) * .42, i + (side > 0 ? 4 : 0));
    for (const z of [-8, -15, -33, -43, -57, -64, -80, -87]) lamp(side * 2.15, z, z < -54 && z > -68 ? 1.55 : 1.06);
  }

  // The cradle, colonnade, ceremony entrance, and closing terrace share one garden path.
  platform(-19, 2.52);
  arch(0, -21.8, 2.65, 2.85, 1.55, true);
  arch(0, -43.7, 2.65, 2.98, 1.37, true);
  for (const side of [-1, 1]) arch(side * 4.82, -44.85, 1.91, 2.7, 1.21, false);
  platform(-70, 2.72);
  arch(0, -68.2, 2.52, 2.81, 1.68, true);
  arch(0, -72.5, 2.38, 2.73, 1.67, false);
  platform(-91, 2.61);
  arch(0, -94, 2.7, 2.8, 1.55, true);
  for (const side of [-1, 1]) {
    flowerBed(side * 4, -20, 28, 4.8);
    flowerBed(side * 4, -64, 31, 5.4);
    flowerBed(side * 4, -91, 32, 4.6);
  }

  // Floor-length silk at the first station, with folds in the mesh and geometry behind the opening.
  const drapes = new T.Group();
  drapes.position.z = 1;
  scene.add(drapes);
  arch(0, .67, 3.1, 4.22, .95, false);
  const curtainRail = new T.CatmullRomCurve3([vec(-3.3, 4.24, 1.25), vec(0, 4.25, 1.25), vec(3.3, 4.24, 1.25)]);
  tube(scene, curtainRail, bronze, .069);
  const welcomeGarland = new T.CatmullRomCurve3([vec(-3.28, 4.31, 1.36), vec(-1.59, 3.98, 1.36), vec(0, 4.16, 1.36), vec(1.60, 3.98, 1.36), vec(3.28, 4.31, 1.36)]);
  tube(scene, welcomeGarland, darkLeaf, .061);
  flowersOn(welcomeGarland, 54, .164);
  const silk = mat(0xdfab88, .58);
  silk.side = T.DoubleSide;
  const curtains = [-1, 1].map((side) => {
    const shape = new T.PlaneGeometry(3.25, 4.17, 28, 12).translate(side * -1.625, 2.11, 0);
    const positions = shape.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      positions.setZ(i, Math.sin(x * 13.6) * (.115 + (4.2 - y) * .015));
    }
    shape.computeVertexNormals();
    const holder = new T.Group();
    drapes.add(holder);
    put(holder, shape, silk, 0, 0, 0);
    const hem = new T.CatmullRomCurve3(Array.from({length: 18}, (_, i) => {
      const x = side * (-3.24 + i / 17 * 3.24);
      return vec(x, .078, Math.sin(x * 13.6) * .173 + .03);
    }));
    tube(holder, hem, bronze, .025);
    return {side, holder};
  });

  const foliageMaterial = mat(0xffffff, .86);
  const petalMaterial = mat(0xffffff, .78);
  const zoneLength = 14;
  for (let z = 7; z >= -105; z -= zoneLength) {
    const inZone = ({position}: {position: T.Vector3}) => position.z > z - zoneLength / 2 && position.z <= z + zoneLength / 2;
    const plants = greenery.filter(inZone);
    const blossoms = flowers.filter(inZone);
    const foliage = new T.InstancedMesh(clusters, foliageMaterial, plants.length);
    plants.forEach(({position, size, color}, i) => {
      poses.position.copy(position);
      poses.rotation.set(.2 * Math.sin(i), i * 2.3, .2 * Math.cos(i));
      poses.scale.copy(size);
      poses.updateMatrix();
      foliage.setMatrixAt(i, poses.matrix);
      foliage.setColorAt(i, color);
    });
    const bloom = new T.InstancedMesh(petals, petalMaterial, blossoms.length * 5);
    blossoms.forEach(({position, size, color}, i) => {
      for (let p = 0; p < 5; p++) {
        const a = p * Math.PI * .4 + i * .78;
        poses.position.copy(position).add(vec(Math.cos(a) * size * .61, Math.sin(a) * size * .44, .073 + Math.sin(p * .7) * size * .23));
        poses.rotation.set(.5 + Math.sin(i) * .46, Math.cos(i) * .5, a);
        poses.scale.set(size * .72, size * .58, size * .31);
        poses.updateMatrix();
        bloom.setMatrixAt(i * 5 + p, poses.matrix);
        bloom.setColorAt(i * 5 + p, color);
      }
    });
    scene.add(foliage, bloom);
    plantingZones.push({mesh: foliage, z}, {mesh: bloom, z});
  }

  const hills = new T.Group();
  for (let i = 0; i < 12; i++) {
    const hill = put(hills, clusters, i % 3 ? darkLeaf : leaf, (i - 5.5) * 8.1, -.6, -106 - (i % 3) * 6.7);
    hill.scale.set(9, 2.5 + i % 4 * .82, 7.6);
  }
  scene.add(hills);

  const moteMaterial = new T.MeshBasicMaterial({color: 0xf6d695, transparent: true, opacity: .72, depthWrite: false});
  const motes = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), moteMaterial, 42);
  motes.frustumCulled = false;
  scene.add(motes);

  return {
    update(time: number, curtain: number, cameraZ: number, motion: boolean) {
      for (const {side, holder} of curtains) {
        holder.position.x = side * (3.25 - .19 * curtain);
        holder.scale.x = 1 - .73 * curtain;
        holder.rotation.y = side * .14 * curtain;
      }
      drapes.visible = cameraZ > -.8;
      // A planting zone can be skipped once it is fully behind the camera or hidden by the garden mist.
      for (const {mesh, z} of plantingZones) mesh.visible = z < cameraZ + 12 && z > cameraZ - 46;
      motes.visible = motion;
      if (!motion) return;
      lamps.forEach((lamp, index) => { lamp.scale.y = .105 + Math.sin(time * 6.5 + index * 2.3) * .023; });
      for (let i = 0; i < motes.count; i++) {
        poses.position.set(Math.sin(i * 9.6 + time * .14) * 5.85, .28 + ((i * .259 + time * .135) % 1) * 3.6, cameraZ - 2.0 - (i * 2.71) % 18.5);
        poses.rotation.set(time * .14 + i, time * .4 + i, 0);
        poses.scale.setScalar(.024 + i % 4 * .009);
        poses.updateMatrix();
        motes.setMatrixAt(i, poses.matrix);
      }
      motes.instanceMatrix.needsUpdate = true;
    },
  };
}
