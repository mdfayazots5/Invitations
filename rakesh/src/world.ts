import * as T from 'three';
import {createCradle, texture} from './cradle';
import {createGarden} from './garden';

const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

// Positions on one garden path, in invitation order.
const stations = [
  {eye: vec(0, 2.1, 8.4), look: vec(0, 2.3, 1), sky: '#f2b99b', mist: '#ffe2b7', sun: '#ffead0'},
  {eye: vec(1.12, 2.65, -11.2), look: vec(0, 1.61, -19.8), sky: '#dbb69b', mist: '#fae3bc', sun: '#ffe3ba'},
  {eye: vec(-.68, 2.17, -34.7), look: vec(0, 2.01, -44.2), sky: '#bdc8a5', mist: '#fae9c5', sun: '#fff1c9'},
  {eye: vec(.41, 2.25, -59.7), look: vec(0, 1.83, -69.2), sky: '#e1ae94', mist: '#ffdbad', sun: '#ffd1a2'},
  {eye: vec(-.6, 2.84, -83.2), look: vec(0, 1.72, -91.45), sky: '#aa7c7e', mist: '#f6be8c', sun: '#ffbc86'},
].map((station) => ({...station, sky: new T.Color(station.sky), mist: new T.Color(station.mist), sun: new T.Color(station.sun)}));
const lastStation = stations.length - 1;
const eyePath = new T.CatmullRomCurve3(stations.map(({eye}) => eye));
const lookPath = new T.CatmullRomCurve3(stations.map(({look}) => look));

export type GardenWorld = Awaited<ReturnType<typeof createWorld>>;

export async function createWorld(canvas: HTMLCanvasElement, art: string, reduced: MediaQueryList, onReady: (ready: boolean) => void) {
  const renderer = new T.WebGLRenderer({canvas, antialias: true, powerPreference: 'low-power'});
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  let ratio = Math.min(devicePixelRatio, 1.35);
  renderer.setPixelRatio(ratio);

  const scene = new T.Scene();
  const fog = new T.Fog(stations[0].mist, 9, 36);
  scene.fog = fog;
  const camera = new T.PerspectiveCamera(48, 1, .08, 105);
  const light = new T.HemisphereLight(0xffebd5, 0xc29270, 2.28);
  const sun = new T.DirectionalLight(0xffdaaa, 1.9);
  sun.position.set(-5, 7, 3);
  scene.add(light, sun);

  const skyMaterial = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      zenith: {value: stations[0].sky.clone()},
      horizon: {value: stations[0].mist.clone()},
      sunTint: {value: stations[0].sun.clone()},
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 direction;
      uniform vec3 zenith;
      uniform vec3 horizon;
      uniform vec3 sunTint;
      void main() {
        vec3 ray = normalize(direction);
        float elevation = smoothstep(-0.12, 0.66, ray.y);
        vec3 color = mix(horizon, zenith, elevation);
        vec3 sun = normalize(vec3(0.52, 0.19, -0.84));
        float facing = max(0.0, dot(ray, sun));
        color = mix(color, sunTint, pow(facing, 11.0) * 0.58);
        color = mix(color, vec3(1.0, 0.89, 0.66), smoothstep(0.9980, 0.9988, facing) * 0.68);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const sky = new T.Mesh(new T.SphereGeometry(78, 28, 16), skyMaterial);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  scene.add(sky);

  const garden = createGarden(scene);
  const baby = await new T.TextureLoader().loadAsync(`${art}baby.webp`).catch(() => undefined);
  if (baby) baby.colorSpace = T.SRGBColorSpace;
  const firstCradle = createCradle(baby);
  firstCradle.position.set(0, .385, -19);
  firstCradle.rotation.y = -.11;
  const closingCradle = firstCradle.clone(true);
  closingCradle.position.z = -91;
  closingCradle.rotation.y = .17;
  scene.add(firstCradle, closingCradle);

  const shadowTexture = texture(96, 96, (ctx) => {
    const gradient = ctx.createRadialGradient(48, 48, 2, 48, 48, 47);
    gradient.addColorStop(0, '#66321d88');
    gradient.addColorStop(.55, '#66321d50');
    gradient.addColorStop(1, '#66321d00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 96, 96);
  });
  for (const z of [-19, -91]) {
    const shadow = new T.Mesh(new T.PlaneGeometry(4.5, 2.5), new T.MeshBasicMaterial({
      map: shadowTexture, transparent: true, depthWrite: false, toneMapped: false,
    }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, .317, z);
    scene.add(shadow);
  }

  let position = 0;
  let target = 0;
  let openTime: number | undefined;
  let curtainsOpen = false;
  let frame = 0;
  let last = 0;
  let contextLost = false;
  let firstPaint = true;
  let probeStart = 0;
  let probeFrames = 0;
  const eye = new T.Vector3();
  const look = new T.Vector3();
  const uniforms = skyMaterial.uniforms;
  let width = 0;
  let height = 0;

  function size() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = 59;
  }

  function draw(now: number) {
    if (!width || !height || contextLost) return;
    const motion = !reduced.matches;
    const elapsed = last ? now - last : 0;
    const dt = Math.min(elapsed, 65) / 1000;
    last = now;
    if (motion) position += (target - position) * (1 - Math.exp(-dt * 5.7));
    if (!motion || Math.abs(target - position) < .002) position = target;
    const pathProgress = position / lastStation;
    eyePath.getPoint(pathProgress, eye);
    lookPath.getPoint(pathProgress, look);
    if (motion) eye.y += .044 * Math.sin(now / 1700);
    camera.position.copy(eye);
    camera.lookAt(look);
    sky.position.copy(eye);

    const intro = T.MathUtils.smoothstep(position, 0, 1);
    camera.setViewOffset(width, height, 0, -height * (.07 + intro * .12), width, height);

    const from = Math.min(lastStation - 1, Math.floor(position));
    const weight = T.MathUtils.smoothstep(position - from, 0, 1);
    const a = stations[from];
    const b = stations[from + 1];
    uniforms.zenith.value.copy(a.sky).lerp(b.sky, weight);
    uniforms.horizon.value.copy(a.mist).lerp(b.mist, weight);
    uniforms.sunTint.value.copy(a.sun).lerp(b.sun, weight);
    fog.color.copy(uniforms.horizon.value);
    sun.color.copy(uniforms.sunTint.value);
    const curtain = openTime === undefined ? Number(curtainsOpen) : T.MathUtils.smoothstep(now - openTime, 0, 1450);
    garden.update(now / 1000, motion ? curtain : Number(curtainsOpen), eye.z, motion);
    firstCradle.rotation.z = closingCradle.rotation.z = motion ? Math.sin(now / 990) * .033 : 0;
    renderer.render(scene, camera);

    if (firstPaint) {
      firstPaint = false;
      onReady(true);
    }

    if (motion && ratio > 1 && probeStart) {
      probeFrames++;
      if (now - probeStart > 1300) {
        if (probeFrames < 40) {
          ratio = 1;
          renderer.setPixelRatio(ratio);
          size();
        }
        probeStart = 0;
      }
    }
  }

  function loop(now: number) {
    frame = 0;
    draw(now);
    if (!reduced.matches && !document.hidden && !contextLost) frame = requestAnimationFrame(loop);
  }

  function restart() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (contextLost || document.hidden) return;
    last = 0;
    loop(performance.now());
  }

  size();
  const observer = new ResizeObserver(() => {
    size();
    if (reduced.matches) draw(performance.now());
  });
  observer.observe(canvas);
  document.addEventListener('visibilitychange', restart);
  reduced.addEventListener('change', restart);
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    contextLost = true;
    onReady(false);
    restart();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    firstPaint = true;
    restart();
  });

  return {
    follow(progress: number, jump = false) {
      target = T.MathUtils.clamp(progress, 0, lastStation);
      if (jump) position = target;
      if (!frame || jump) restart();
    },
    open(animate: boolean) {
      curtainsOpen = true;
      openTime = animate ? performance.now() : undefined;
      if (animate) {
        probeFrames = 0;
        probeStart = openTime!;
      }
    },
  };
}
