import * as T from 'three';
import {createCradle} from './cradle';
import {createGarden} from './garden';
import {texture} from './materials';
import {createLightShafts, createSky} from './sky';
import {createLights} from './lights';
import {stations, lastStation, eyePath, lookPath} from './stations';
import {QUALITY, tierFromProbe, requestedTier} from './quality';

export type GardenWorld = Awaited<ReturnType<typeof createWorld>>;

export async function createWorld(canvas: HTMLCanvasElement, art: string, reduced: MediaQueryList, onReady: (ready: boolean) => void) {
  const forced = requestedTier(location.search);
  let tier = forced ?? 'mid';
  const renderer = new T.WebGLRenderer({canvas, antialias: forced === 'high', powerPreference: 'high-performance', preserveDrawingBuffer: new URLSearchParams(location.search).has('autotest')});
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY[tier].dpr));

  const scene = new T.Scene();
  const fog = new T.FogExp2(stations[0].mist, .051);
  scene.fog = fog;
  const camera = new T.PerspectiveCamera(48, 1, .08, 105);
  const lighting = createLights(scene, renderer);

  const {sky, uniforms} = createSky(scene, lighting.direction);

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

  scene.traverse((object) => {
    if (!(object instanceof T.Mesh) || !(object.material instanceof T.MeshStandardMaterial)) return;
    object.receiveShadow = true;
    if (!(object instanceof T.InstancedMesh) && object.position.y > .14) object.castShadow = true;
  });
  for (const cradle of [firstCradle, closingCradle]) cradle.traverse((object) => {
    if (object instanceof T.Mesh && object.material instanceof T.MeshStandardMaterial) object.castShadow = true;
  });
  createLightShafts(scene, -22);
  lighting.configure(tier);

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
  let clock = (timestamp: number) => timestamp;
  let rawTime = Number(document.timeline.currentTime ?? 0);
  let renderedFrames = 0;
  let averageFps = 0;
  let sampleStart = 0;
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

  function draw(timestamp: number) {
    rawTime = timestamp;
    const now = clock(timestamp);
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
    lighting.update(look, uniforms.sunTint.value);
    const curtain = openTime === undefined ? Number(curtainsOpen) : T.MathUtils.smoothstep(now - openTime, 0, 1450);
    garden.update(now / 1000, motion ? curtain : Number(curtainsOpen), eye.z, motion, QUALITY[tier].particles);
    firstCradle.rotation.z = closingCradle.rotation.z = motion ? Math.sin(now / 990) * .033 : 0;
    renderer.render(scene, camera);

    if (firstPaint) {
      firstPaint = false;
      onReady(true);
    }

    if (!sampleStart) sampleStart = timestamp;
    if (++renderedFrames && timestamp - sampleStart > 1000) {
      averageFps = Math.round(renderedFrames * 1000 / (timestamp - sampleStart));
      sampleStart = timestamp;
      renderedFrames = 0;
    }
    if (motion && !forced && probeStart) {
      probeFrames++;
      if (timestamp - probeStart > 1000) {
        tier = tierFromProbe((timestamp - probeStart) / probeFrames);
        renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY[tier].dpr));
        lighting.configure(tier);
        size();
        probeStart = 0;
        if (new URLSearchParams(location.search).has('test')) console.info('[Rakesh 3D] tier:', tier);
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
    loop(Number(document.timeline.currentTime ?? rawTime));
  }

  size();
  const observer = new ResizeObserver(() => {
    size();
    if (reduced.matches) draw(Number(document.timeline.currentTime ?? rawTime));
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
    setClock(source: (timestamp: number) => number) {
      clock = source;
      last = 0;
    },
    info: () => ({tier, fps: averageFps, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures}),
    follow(progress: number, jump = false) {
      target = T.MathUtils.clamp(progress, 0, lastStation);
      if (jump) position = target;
      if (!frame || jump) restart();
    },
    open(animate: boolean) {
      curtainsOpen = true;
      openTime = animate ? clock(rawTime) : undefined;
      if (animate) {
        probeFrames = 0;
        probeStart = rawTime;
      }
    },
  };
}
