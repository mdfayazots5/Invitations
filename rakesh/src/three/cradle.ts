import * as T from 'three';
import {SHOW_BABY_FACE} from '../invite.config';
import {alongRail, batchMeshes, bevelledPanel, brassMaterial, texture, woodMaterial} from './materials';
import {blossomGeometry, leafGeometry, leafMaterial, plantBatch, type Plant} from './flowers';

const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export const CRADLE_Z = -19;

export function createCradle() {
  const group = new T.Group();
  const rigid = new T.Group();
  group.add(rigid);
  const teak = woodMaterial();
  const brass = brassMaterial();
  const cord = new T.MeshStandardMaterial({color: 0x81744a, roughness: .92});
  const fabricMap = texture(128, 128, (ctx) => {
    ctx.fillStyle = '#fff0d3';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 1; i < 128; i += 2) {
      ctx.fillStyle = i % 4 === 1 ? '#d7ba8828' : '#fff8e36b';
      ctx.fillRect(i, 0, 1, 128);
      ctx.fillRect(0, i, 128, 1);
    }
    for (const y of [9, 14, 114, 119]) {
      ctx.strokeStyle = '#c49551';
      ctx.setLineDash(y % 2 ? [2, 2] : [4, 1]);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke();
    }
  });
  const muslin = new T.MeshPhysicalMaterial({
    map: fabricMap, roughness: .84, sheen: .73, sheenColor: new T.Color(0xffedcb), sheenRoughness: .72,
  });
  const flowers = new T.MeshStandardMaterial({roughness: .73, side: T.DoubleSide, emissive: 0x573416, emissiveIntensity: .16});
  const leaves = leafMaterial();

  function add(geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number, parent = rigid) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const lathe = (profile: [number, number][]) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 24);
  const post = lathe([[0, 0], [.083, 0], [.085, .12], [.109, .15], [.062, .23], [.076, .34], [.045, .51], [.068, .84], [.075, 1.08], [.106, 1.13], [.055, 1.21], [0, 1.21]]);
  const spindle = lathe([[0, 0], [.037, 0], [.03, .06], [.021, .17], [.043, .26], [.035, .34], [.021, .46], [.033, .51], [0, .54]]);
  const finial = lathe([[0, 0], [.071, 0], [.075, .019], [.044, .039], [.073, .081], [.062, .117], [.028, .142], [0, .153]]);
  const rockerShape = new T.Shape();
  rockerShape.moveTo(-1.66, .23);
  rockerShape.bezierCurveTo(-1.12, .004, 1.14, .004, 1.66, .23);
  rockerShape.bezierCurveTo(1.69, .28, 1.65, .35, 1.56, .33);
  rockerShape.bezierCurveTo(.90, .13, -.87, .13, -1.57, .34);
  rockerShape.bezierCurveTo(-1.65, .35, -1.69, .29, -1.66, .23);
  const rocker = alongRail(new T.ExtrudeGeometry(rockerShape, {depth: .13, bevelSize: .034, bevelThickness: .03, bevelSegments: 2, curveSegments: 14}).translate(0, 0, -.065));

  for (const z of [-.53, .53]) {
    add(rocker, teak, 0, 0, z);
    for (const x of [-1.36, 1.36]) {
      add(post, teak, x, .13, z);
      add(finial, brass, x, 1.31, z);
    }
    const low = z > 0;
    const railY = low ? 1.00 : 1.19;
    add(alongRail(bevelledPanel(2.69, .14, .105, .024)), teak, 0, .56, z);
    add(alongRail(bevelledPanel(2.69, .061, .093, .025)), teak, 0, railY, z);
    add(bevelledPanel(2.58, .012, .031, .006), brass, 0, .602, z + Math.sign(z) * .057);
    for (let i = -4; i <= 4; i++) {
      add(spindle, teak, i * .265, .605, z).scale.y = (railY - .60) / .54;
    }
  }

  for (const x of [-1.36, 1.36]) {
    add(bevelledPanel(1.09, .17, .12, .025).rotateY(Math.PI / 2), teak, x, .57, 0);
    const crown = new T.CatmullRomCurve3([vec(x, 1.06, -.54), vec(x, 1.35, -.27), vec(x, 1.44, 0), vec(x, 1.30, .29), vec(x, 1.02, .54)]);
    add(new T.TubeGeometry(crown, 19, .068, 9, false), teak, 0, 0, 0);
    for (const z of [-.22, .22]) add(spindle, teak, x, .631, z).scale.y = (1.38 - Math.abs(z) * .45 - .63) / .54;
  }
  batchMeshes(rigid);

  function cushion(x: number, y: number, z: number, sx: number, sy: number, sz: number, folds: number) {
    const geometry = new T.SphereGeometry(1, 22, 12);
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const px = positions.getX(i), py = positions.getY(i), pz = positions.getZ(i);
      const ripple = Math.sin(px * 19 + pz * 16) * Math.sin(pz * 8 - py * 4) * folds;
      positions.setXYZ(i, px * sx, py * sy + ripple, pz * sz);
    }
    geometry.computeVertexNormals();
    return add(geometry, muslin, x, y, z, group);
  }
  cushion(0, .72, 0, 1.26, .145, .49, .012);
  cushion(.61, .855, -.07, .44, .12, .29, .009).rotation.y = -.27;
  const swaddle = cushion(-.24, .955, .035, .79, .225, .31, .016);
  swaddle.rotation.set(.13, -.15, .09);
  // Everything that is the baby, so the banyan scene can show the cradle without him.
  const babyParts: T.Object3D[] = [swaddle];
  if (SHOW_BABY_FACE) {
    const head = new T.Group();
    head.position.set(.61, 1.145, .145);
    head.rotation.set(-.38, -.12, -.45);
    group.add(head);
    babyParts.push(head);
    const skin = new T.MeshStandardMaterial({color: 0xc58a65, roughness: .79});
    const hair = new T.MeshStandardMaterial({color: 0x33221a, roughness: .9});
    const eyelid = new T.MeshStandardMaterial({color: 0x573327, roughness: .85});
    const lips = new T.MeshStandardMaterial({color: 0x995747, roughness: .86});
    const oval = (material: T.Material, x: number, y: number, z: number, width: number, height: number, depth: number, segments = 8, rings = 5) => {
      const part = add(new T.SphereGeometry(1, segments, rings), material, x, y, z, head);
      part.scale.set(width, height, depth);
    };
    oval(hair, 0, .039, -.051, .218, .209, .168, 14, 8);
    oval(skin, 0, -.015, .018, .204, .183, .160, 18, 10);
    for (const side of [-1, 1]) {
      oval(skin, side * .193, -.037, .017, .038, .054, .029);
      const x = side * .085;
      const closed = new T.CatmullRomCurve3([vec(x - .036, -.018, .156), vec(x, -.031, .168), vec(x + .036, -.020, .156)]);
      add(new T.TubeGeometry(closed, 5, .007, 4, false), eyelid, 0, 0, 0, head);
    }
    oval(skin, 0, -.055, .174, .028, .027, .026);
    const mouth = new T.CatmullRomCurve3([vec(-.025, -.098, .154), vec(0, -.104, .160), vec(.025, -.098, .154)]);
    add(new T.TubeGeometry(mouth, 5, .005, 4, false), lips, 0, 0, 0, head);
    batchMeshes(head);
  } else {
    cushion(.55, 1.025, -.053, .265, .199, .227, .009).rotation.z = -.16;
  }

  const garland = new T.Group();
  group.add(garland);
  const blooms: Plant[] = [];
  const sprigs: Plant[] = [];
  const colors = [0xe98219, 0xffb033, 0xf7d678, 0xffeac0].map((color) => new T.Color(color));
  for (const [z, height, sag, count] of [[.646, 1.27, .34, 22], [.71, 1.20, .67, 20], [-.59, 1.40, .16, 9]]) {
    const path = new T.CatmullRomCurve3(Array.from({length: 15}, (_, i) => {
      const t = i / 7 - 1;
      return vec(t * 1.38, height - sag * (Math.cosh(1) - Math.cosh(t)) / (Math.cosh(1) - 1), z);
    }));
    add(new T.TubeGeometry(path, 28, .011, 5, false), cord, 0, 0, 0, garland);
    for (let i = 0; i < count; i++) {
      const position = path.getPoint(i / (count - 1));
      position.z += Math.cos(i * 2.1) * .053;
      blooms.push({position, size: .133 + (i % 4) * .025, color: colors[(i * 3 + count) % colors.length]});
      if (i % 2 === 0) sprigs.push({
        position: position.clone().add(vec(.016, .007, -.038)), size: .145,
        color: new T.Color(0xb5ac67), rotation: new T.Euler(.31, i % 3 * .42, i * 1.67),
      });
    }
  }
  batchMeshes(garland);
  garland.add(plantBatch(blossomGeometry(), flowers, blooms), plantBatch(leafGeometry(.65, 1), leaves, sprigs));

  const quill = new T.Group();
  quill.position.set(1.12, 1.10, -.48);
  quill.rotation.z = -.27;
  const stem = new T.MeshStandardMaterial({color: 0x7f873c, roughness: .73, side: T.DoubleSide});
  const shaft = new T.CatmullRomCurve3([vec(0, 0, 0), vec(-.05, .61, -.11), vec(-.015, 1.13, -.15), vec(.035, 1.37, -.11)]);
  add(new T.TubeGeometry(shaft, 21, .009, 5), cord, 0, 0, 0, quill);
  const barbs: number[] = [];
  for (let i = 0; i < 54; i++) {
    const t = .23 + i * .014;
    const point = shaft.getPoint(t);
    const width = Math.sin(Math.PI * (t - .20) / .82) ** 1.15 * .23;
    for (const sign of [-1, 1]) {
      const middle = point.clone().add(vec(sign * width * .63, .072, .025));
      const tip = point.clone().add(vec(sign * width, .146, .056));
      const a = point.clone().add(vec(0, -.009, 0));
      const b = middle.clone().add(vec(0, .010, 0));
      barbs.push(...a, ...middle, ...b, ...a, ...b, ...point, ...middle, ...tip, ...b);
    }
  }
  const barbGeometry = new T.BufferGeometry();
  barbGeometry.setAttribute('position', new T.Float32BufferAttribute(barbs, 3));
  barbGeometry.computeVertexNormals();
  add(barbGeometry, stem, 0, 0, 0, quill);
  const eye = texture(64, 94, (ctx) => {
    ['#7c873f', '#ba8c50', '#30827c', '#469db0', '#254c75', '#1b2a44'].forEach((color, index) => {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.ellipse(32, 47 + index * 1.8, 29 - index * 4.4, 40 - index * 6.3, 0, 0, Math.PI * 2); ctx.fill();
    });
  });
  const eyeMaterial = new T.MeshStandardMaterial({map: eye, alphaTest: .3, side: T.DoubleSide, roughness: .87});
  add(new T.PlaneGeometry(.31, .43), eyeMaterial, -.01, 1.035, -.074, quill);
  group.add(quill);

  return {
    group,
    update(time: number, motion: boolean) {
      const rocking = motion ? Math.sin(time * Math.PI * 1.10) * .03316 : 0;
      group.rotation.z = rocking;
      swaddle.rotation.x = .13 + rocking * .16;
      garland.rotation.x = motion ? Math.sin(time * Math.PI * 1.10 - .36) * .014 : 0;
      quill.rotation.z = -.27 + rocking * .21;
    },
    setBabyVisible(visible: boolean) {
      for (const part of babyParts) part.visible = visible;
    },
    triangles() {
      let triangles = 0;
      group.traverse((object) => {
        if (!(object instanceof T.Mesh)) return;
        const base = (object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3;
        triangles += base * (object instanceof T.InstancedMesh ? object.count : 1);
      });
      return triangles;
    },
  };
}
