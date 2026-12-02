import * as T from 'three';

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

export function texture(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  const result = new T.CanvasTexture(canvas);
  result.colorSpace = T.SRGBColorSpace;
  return result;
}

function woodGrain() {
  return texture(256, 192, (ctx) => {
    const colors = ctx.createLinearGradient(0, 0, 256, 0);
    colors.addColorStop(0, '#c89465');
    colors.addColorStop(.48, '#edbd8e');
    colors.addColorStop(1, '#ad6a3f');
    ctx.fillStyle = colors;
    ctx.fillRect(0, 0, 256, 192);
    for (let line = 0; line < 115; line++) {
      const x = line * 2.4;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + Math.sin(line * 2) * 17, 58, x + Math.cos(line) * 15, 135, x - 2, 192);
      ctx.strokeStyle = line % 4 ? '#62320e1f' : '#fff5ce4c';
      ctx.lineWidth = line % 7 === 0 ? 2.2 : .7;
      ctx.stroke();
    }
  });
}

export function createCradle(baby: T.Texture | undefined) {
  const group = new T.Group();
  const grain = woodGrain();
  const wood = new T.MeshStandardMaterial({color: 0xa26038, map: grain, roughness: .48});
  const trim = new T.MeshStandardMaterial({color: 0xc98b50, map: grain, roughness: .42});
  const dark = new T.MeshStandardMaterial({color: 0x653820, map: grain, roughness: .54});
  const gold = new T.MeshStandardMaterial({color: 0xc3954b, roughness: .45, metalness: .24});
  const linen = new T.MeshStandardMaterial({color: 0xffe8be, roughness: .9});
  const pillow = new T.MeshStandardMaterial({color: 0xfff3d7, roughness: .93});
  const ellipsoid = new T.SphereGeometry(1, 18, 12);
  const mesh = (geometry: T.BufferGeometry, material: T.Material, position: T.Vector3) => {
    const object = new T.Mesh(geometry, material);
    object.position.copy(position);
    group.add(object);
    return object;
  };
  const ell = (position: T.Vector3, size: T.Vector3, material: T.Material) => {
    const object = mesh(ellipsoid, material, position);
    object.scale.copy(size);
    return object;
  };
  const cube = (position: T.Vector3, size: T.Vector3, material: T.Material) =>
    mesh(new T.BoxGeometry(size.x, size.y, size.z), material, position);
  const curve = (points: T.Vector3[]) => new T.CatmullRomCurve3(points);
  const tube = (path: T.CatmullRomCurve3, radius: number, material: T.Material, steps = 28) =>
    mesh(new T.TubeGeometry(path, steps, radius, 8, false), material, V(0, 0, 0));

  const turnedPost = new T.LatheGeometry([
    [0, 0], [.092, 0], [.107, .07], [.08, .11], [.086, .23], [.105, .31], [.065, .44],
    [.074, .53], [.082, .61], [.06, .74], [.064, .92], [.09, 1.09], [.066, 1.15], [.099, 1.2], [.09, 1.27], [0, 1.31],
  ].map(([r, y]) => new T.Vector2(r, y)), 16);
  const spindle = new T.LatheGeometry([
    [0, 0], [.044, 0], [.041, .08], [.028, .13], [.041, .24], [.052, .32], [.034, .42], [.026, .52], [.04, .61], [.037, .68], [0, .68],
  ].map(([r, y]) => new T.Vector2(r, y)), 10);

  for (const z of [-.54, .54]) {
    const rocker = curve([V(-1.70, .24, z), V(-1.45, .11, z), V(-.83, .034, z), V(0, 0, z), V(.83, .034, z), V(1.45, .11, z), V(1.70, .24, z)]);
    tube(rocker, .091, wood);
    const bead = curve(rocker.getPoints(23).map((p) => p.add(V(0, .006, Math.sign(z) * .082))));
    tube(bead, .018, trim);
    for (const x of [-1.65, 1.65]) ell(V(x, .225, z), V(.13, .09, .108), trim);
    for (const x of [-1.35, 1.35]) {
      mesh(turnedPost, wood, V(x, .11, z));
      ell(V(x, 1.47, z), V(.10, .11, .10), trim);
      ell(V(x, 1.37, z), V(.115, .032, .115), gold);
    }
    cube(V(0, .59, z), V(2.71, .19, .145), dark);
    cube(V(0, .671, z + Math.sign(z) * .072), V(2.64, .034, .028), trim);
    cube(V(0, .525, z + Math.sign(z) * .072), V(2.64, .023, .023), trim);
    const rimHeight = z > 0 ? 1.09 : 1.32;
    tube(curve([V(-1.31, rimHeight, z), V(0, rimHeight - .03, z), V(1.31, rimHeight, z)]), .061, trim, 14);
    for (let index = 0; index < 13; index++) {
      const rail = mesh(spindle, wood, V((index - 6) * .192, .625, z));
      rail.scale.y = (rimHeight - .645) / .68;
    }
  }

  for (const x of [-1.35, 1.35]) {
    cube(V(x, .604, 0), V(.13, .2, 1.15), wood);
    const rim = curve([V(x, 1.32, -.56), V(x, 1.53, -.35), V(x, 1.66, 0), V(x, 1.53, .35), V(x, 1.32, .56)]);
    tube(rim, .066, trim);
    for (let index = -2; index <= 2; index++) {
      const rail = mesh(spindle, wood, V(x, .65, index * .174));
      rail.scale.y = 1.38 - Math.abs(index) * .085;
    }
    ell(V(x * 1.02, 1.61, 0), V(.038, .075, .079), gold);
  }

  ell(V(0, .82, 0), V(1.25, .17, .52), linen);
  const pillowMesh = ell(V(.67, .94, -.1), V(.43, .115, .37), pillow);
  pillowMesh.rotation.y = -.2;
  if (baby) {
    const sprite = mesh(new T.PlaneGeometry(1.96, 1.96 * baby.image.height / baby.image.width), new T.MeshBasicMaterial({
      map: baby, transparent: true, alphaTest: .06, side: T.DoubleSide, depthWrite: false, toneMapped: false,
    }), V(-.07, 1.152, -.08));
    sprite.rotation.x = -Math.PI / 2 + .42;
  } else {
    ell(V(-.23, .92, 0), V(.68, .15, .26), pillow);
    const skin = new T.MeshStandardMaterial({color: 0xb8754f, roughness: .83});
    ell(V(.58, .99, -.045), V(.22, .16, .18), skin);
    ell(V(.66, 1.045, -.09), V(.17, .13, .16), dark);
  }

  const stem = new T.MeshStandardMaterial({color: 0x687644, roughness: .86});
  const leaf = new T.MeshStandardMaterial({color: 0x425736, roughness: .85});
  const garlands = [
    curve([V(-1.42, 1.54, .62), V(-.86, 1.05, .67), V(-.29, 1.075, .66), V(.3, 1.045, .65), V(.88, 1.12, .64), V(1.39, 1.52, .62)]),
    curve([V(-1.43, 1.42, .67), V(-.96, .79, .72), V(-.22, .52, .75), V(.58, .56, .72), V(1.2, .85, .69), V(1.4, 1.38, .64)]),
    curve([V(-1.38, 1.51, -.56), V(-1.48, 1.47, -.24), V(-1.49, 1.46, .12), V(-1.44, 1.47, .54), V(-1.46, .92, .61), V(-1.46, .63, .57)]),
    curve([V(1.36, 1.56, -.59), V(1.47, 1.48, -.27), V(1.47, 1.46, .14), V(1.47, 1.43, .54), V(1.44, 1.08, .63)]),
  ];
  garlands.forEach((path) => tube(path, .025, stem));
  const blossoms = garlands.flatMap((path, i) => {
    const count = [24, 26, 17, 15][i];
    return Array.from({length: count}, (_, j) => ({point: path.getPoint((j + .4) / count), seed: i * 27 + j}));
  });
  const petalGeometry = new T.SphereGeometry(1, 8, 6);
  const petals = new T.InstancedMesh(petalGeometry, new T.MeshStandardMaterial({roughness: .7}), blossoms.length * 8);
  const centers = new T.InstancedMesh(petalGeometry, new T.MeshStandardMaterial({roughness: .72}), blossoms.length);
  const colors = [0xffe8aa, 0xffedc5, 0xffa72c, 0xf28d19, 0xffd95c].map((c) => new T.Color(c));
  const dummy = new T.Object3D();
  blossoms.forEach(({point, seed}, index) => {
    const radius = .068 + Math.sin(seed * 11) * .014;
    const color = colors[(seed * 17 + Math.floor(seed / 3)) % colors.length];
    for (let k = 0; k < 8; k++) {
      const angle = k * Math.PI / 4 + seed * .7;
      dummy.position.copy(point).add(V(Math.cos(angle) * radius * .68, Math.sin(angle) * radius * .68, .025 + Math.sin(k) * .018));
      dummy.rotation.set(.17 * Math.sin(seed), .4 * Math.cos(seed), angle);
      dummy.scale.set(radius * .72, radius * .38, radius * .43);
      dummy.updateMatrix();
      petals.setMatrixAt(index * 8 + k, dummy.matrix);
      petals.setColorAt(index * 8 + k, color);
    }
    dummy.position.copy(point).add(V(0, 0, .053));
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(radius * .4, radius * .4, radius * .32);
    dummy.updateMatrix();
    centers.setMatrixAt(index, dummy.matrix);
    centers.setColorAt(index, colors[4]);
    if (index % 4 === 0) {
      const sprig = ell(point.clone().add(V(.07, -.07, -.01)), V(.105, .032, .014), leaf);
      sprig.rotation.z = seed * 1.75;
    }
  });
  group.add(petals, centers);

  const featherCanvas = texture(160, 280, (ctx) => {
    for (let filament = 0; filament < 75; filament++) {
      const t = filament / 74;
      for (const direction of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(78, 258 - t * 177);
        ctx.quadraticCurveTo(80 + direction * 32, 220 - t * 159, 80 + direction * Math.sin(t * Math.PI * .92) * 72, 214 - t * 201);
        ctx.strokeStyle = ['#4a6339', '#8b9a55', '#c0a361', '#37634d'][filament % 4];
        ctx.lineWidth = filament % 3 === 0 ? 1.7 : .85;
        ctx.stroke();
      }
    }
    const rings = ['#77945a', '#a27942', '#3b8f7d', '#4eb5b6', '#254f81', '#172b45'];
    rings.forEach((color, i) => {
      ctx.beginPath();
      ctx.ellipse(80, 82 + i * 1.4, 32 - i * 4.5, 42 - i * 5.9, 0, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
    });
    ctx.beginPath();
    ctx.moveTo(80, 103);
    ctx.quadraticCurveTo(75, 184, 80, 275);
    ctx.strokeStyle = '#a98649';
    ctx.lineWidth = 3;
    ctx.stroke();
  });
  const feather = mesh(new T.PlaneGeometry(.64, 1.3), new T.MeshBasicMaterial({
    map: featherCanvas, transparent: true, side: T.DoubleSide, depthWrite: false,
  }), V(1.27, 1.84, -.49));
  feather.rotation.set(-.13, -.25, -.25);

  return group;
}
