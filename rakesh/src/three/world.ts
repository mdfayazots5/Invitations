import * as T from 'three';
import {createCradle, CRADLE_Z} from './cradle';
import {createGarden} from './garden';
import {texture} from './materials';
import {createLightShafts, createSky} from './sky';
import {createLights} from './lights';
import {stations, lastStation, eyePath, lookPath} from './stations';
import {QUALITY, tierFromProbe, requestedTier} from './quality';
import {SETTINGS} from '../settings';
import {createParticles} from './particles';
import {createPost} from './post';

export type GardenWorld = Awaited<ReturnType<typeof createWorld>>;

export function createWorld(canvas: HTMLCanvasElement, reduced: MediaQueryList, onReady: (ready: boolean) => void) {
  const params = new URLSearchParams(location.search);
  const poster = params.has('og');
  const forced = requestedTier(location.search);
  let tier = forced ?? 'mid';
  const renderer = new T.WebGLRenderer({canvas, antialias: forced === 'high', powerPreference: 'high-performance', preserveDrawingBuffer: new URLSearchParams(location.search).has('autotest')});
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  renderer.info.autoReset = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY[tier].dpr));
  const post = createPost(renderer);

  const scene = new T.Scene();
  const fog = new T.FogExp2(stations[0].mist, .051);
  scene.fog = fog;
  const camera = new T.PerspectiveCamera(48, 1, .08, 105);
  const lighting = createLights(scene, renderer);

  const {sky, uniforms} = createSky(scene, lighting.direction);

  const garden = createGarden(scene);
  const particles = createParticles(scene, CRADLE_Z);
  const cradle = createCradle();
  cradle.group.position.set(0, .385, CRADLE_Z);
  cradle.group.rotation.y = -.11;
  scene.add(cradle.group);

  const shadowTexture = texture(96, 96, (ctx) => {
    const gradient = ctx.createRadialGradient(48, 48, 2, 48, 48, 47);
    gradient.addColorStop(0, '#66321d88');
    gradient.addColorStop(.55, '#66321d50');
    gradient.addColorStop(1, '#66321d00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 96, 96);
  });
  const contact = new T.Mesh(new T.PlaneGeometry(4.3, 2.2), new T.MeshBasicMaterial({
    map: shadowTexture, transparent: true, depthWrite: false, toneMapped: false,
  }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0, .362, CRADLE_Z);
  scene.add(contact);

  scene.traverse((object) => {
    if (!(object instanceof T.Mesh) || !(object.material instanceof T.MeshStandardMaterial)) return;
    object.receiveShadow = true;
    if (!(object instanceof T.InstancedMesh) && object.position.y > .14) object.castShadow = true;
  });
  createLightShafts(scene, -22);
  lighting.configure(tier);

  let position = 0;
  let target = 0;
  let held = 0;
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
  let manualClock = false;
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
    post.size(QUALITY[tier].post, width, height);
    camera.aspect = width / height;
    camera.fov = poster ? 33 : 59;
  }

  function draw(timestamp: number) {
    rawTime = timestamp;
    const now = clock(timestamp);
    if (!width || !height || contextLost) return;
    const motion = !reduced.matches && !poster;
    const elapsed = last ? now - last : 0;
    const dt = Math.min(elapsed, 65) / 1000;
    last = now;
    if (motion) position += (target - position) * (1 - Math.exp(-dt * 1000 / Math.max(60, SETTINGS.glideMs * .16)));
    if (!motion || Math.abs(target - position) < .002) position = target;
    const pathProgress = position / lastStation;
    eyePath.getPoint(pathProgress, eye);
    lookPath.getPoint(pathProgress, look);
    if (poster) {
      eye.set(3.02, 2.78, CRADLE_Z + 7.1);
      look.set(-.12, 1.58, CRADLE_Z);
    }
    const steady = motion && position > .98 && Math.abs(target - position) < .035 && Math.abs(target - Math.round(target)) < .02;
    held = steady ? Math.min(1, held + dt / 8) : Math.max(0, held - dt * 2.5);
    if (held > 0) {
      eye.lerp(look, .03 * held);
      const angle = Math.sin(now / 3300) * T.MathUtils.degToRad(1.5) * held;
      const x = eye.x - look.x, z = eye.z - look.z;
      eye.x = look.x + x * Math.cos(angle) - z * Math.sin(angle);
      eye.z = look.z + x * Math.sin(angle) + z * Math.cos(angle);
    }
    camera.position.copy(eye);
    camera.lookAt(look);
    sky.position.copy(eye);

    const from = Math.min(lastStation - 1, Math.floor(position));
    const weight = T.MathUtils.smoothstep(position - from, 0, 1);
    const a = stations[from];
    const b = stations[from + 1];
    camera.setViewOffset(width, height, 0, poster ? -height * .035 : -height * T.MathUtils.lerp(a.drop, b.drop, weight), width, height);
    uniforms.zenith.value.copy(a.sky).lerp(b.sky, weight);
    uniforms.horizon.value.copy(a.mist).lerp(b.mist, weight);
    uniforms.sunTint.value.copy(a.sun).lerp(b.sun, weight);
    fog.color.copy(uniforms.horizon.value);
    lighting.update(look, uniforms.sunTint.value);
    const t = openTime === undefined ? Number(curtainsOpen) : T.MathUtils.clamp((now - openTime) / 1450, 0, 1);
    const curtain = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    garden.update(now / 1000, motion ? curtain : Number(curtainsOpen), eye.z, motion);
    particles(now / 1000, eye, motion, QUALITY[tier].particles, position, renderer.getPixelRatio());
    cradle.update(now / 1000, motion);
    renderer.info.reset();
    post.render(scene, camera);

    if (firstPaint) {
      firstPaint = false;
      onReady(true);
    }

    if (!sampleStart) sampleStart = timestamp;
    renderedFrames++;
    if (timestamp - sampleStart > 1000) {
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
    if (!manualClock && !reduced.matches && !poster && !document.hidden && !contextLost) frame = requestAnimationFrame(loop);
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
    if (reduced.matches || manualClock || poster) draw(Number(document.timeline.currentTime ?? rawTime));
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
    lighting.restore();
    restart();
  });
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    contextLost = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener('visibilitychange', restart);
    reduced.removeEventListener('change', restart);
    const resources = new Set<T.BufferGeometry | T.Material | T.Texture>();
    scene.traverse((object) => {
      if (!(object instanceof T.Mesh || object instanceof T.Points)) return;
      resources.add(object.geometry);
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        resources.add(material);
        for (const value of Object.values(material)) if (value instanceof T.Texture) resources.add(value);
      }
    });
    resources.forEach((resource) => resource.dispose());
    lighting.dispose();
    post.dispose();
    renderer.dispose();
  });

  return {
    setClock(source: (timestamp: number) => number, manual = false) {
      clock = source;
      manualClock = manual;
      last = 0;
    },
    info: () => ({tier, fps: averageFps, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, cradleTriangles: cradle.triangles(), geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures}),
    follow(progress: number, jump = false, hold?: number) {
      target = T.MathUtils.clamp(progress, 0, lastStation);
      if (jump) position = target;
      if (hold !== undefined) held = hold;
      if (!frame || jump) restart();
    },
    open(animate: boolean, start = clock(rawTime)) {
      curtainsOpen = true;
      openTime = animate ? start : undefined;
      if (animate && !manualClock) {
        probeFrames = 0;
        probeStart = rawTime;
      }
    },
    close() { curtainsOpen = false; openTime = undefined; },
  };
}
