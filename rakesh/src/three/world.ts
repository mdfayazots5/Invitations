import * as T from 'three';
import {createCradle, CRADLE_Z} from './cradle';
import {createMandapam} from './places/mandapam';
import {createGate} from './places/gate';
import {createCourtyard} from './places/courtyard';
import {createCurtain} from './places/curtain';
import {createBanyan} from './places/banyan';
import {makeKit} from './places/kit';
import {createHorizon, createLane, createVerge} from './horizon';
import {texture} from './materials';
import {createLightShafts, createSky} from './sky';
import {createLights} from './lights';
import {STATIONS, EVENT_CRADLE_Z, BANYAN_CRADLE_Z, lastStation, camPath, lookPath, newPalette, paletteAt} from './stations';
import {QUALITY, tierFromProbe, requestedTier} from './quality';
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
  const fog = new T.Fog(STATIONS[0].palette.horizon, 14, 90);
  scene.fog = fog;
  const camera = new T.PerspectiveCamera(48, 1, .08, 145);
  const lighting = createLights(scene, renderer);

  const {sky, uniforms} = createSky(scene, lighting.direction);

  const kit=makeKit();
  createLane(scene);
  const updateHorizon=createHorizon(scene);
  const updateVerge=createVerge(scene,kit);
  const zones: {group:T.Group; from:number; to:number}[]=[];
  function beginZone(from:number,to:number,z:number) {
    const group=new T.Group();
    group.position.z=z;
    zones.push({group,from,to});
    scene.add(group);
    return group;
  }
  const curtainZone=beginZone(0,.24,0);
  const gateZone=beginZone(.30,1.86,-45);
  const familyZone=beginZone(1.24,2.29,-100);
  const eventZone=beginZone(2.26,3.48,EVENT_CRADLE_Z-CRADLE_Z);
  const banyanZone=beginZone(3.29,4,-215.7);
  const updateCurtain=createCurtain(curtainZone,kit);
  const updateGate=createGate(gateZone,kit);
  const updateFamily=createCourtyard(familyZone,kit);
  const updateEvent=createMandapam(eventZone);
  const updateBanyan=createBanyan(banyanZone,kit);
  createLightShafts(gateZone,-10.1);
  createLightShafts(familyZone,-10.6);
  const particles = createParticles(scene, BANYAN_CRADLE_Z);
  const cradle = createCradle();
  cradle.group.position.set(0, .385, EVENT_CRADLE_Z);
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
  contact.position.set(0, .362, EVENT_CRADLE_Z);
  scene.add(contact);
  const duskLamp=new T.PointLight(0xffc291,0,6.5,2);
  duskLamp.position.set(-.72,2.37,BANYAN_CRADLE_Z+2.2);
  scene.add(duskLamp);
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
  const palette=newPalette();
  const app=canvas.parentElement;
  let activePlace=-1;
  let previousStill:HTMLCanvasElement|undefined;
  let fadedStill:HTMLCanvasElement|undefined;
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
    position = poster ? 3 : target;
    const pathProgress = position / lastStation;
    camPath.getPoint(pathProgress, eye);
    lookPath.getPoint(pathProgress, look);
    if (poster) {
      eye.set(2.7, 2.89, EVENT_CRADLE_Z + 9.7);
      look.set(-.12, 1.63, EVENT_CRADLE_Z);
    }
    const steady = motion && position > .98 && Math.abs(target - position) < .035 && Math.abs(target - Math.round(target)) < .02;
    held = steady ? Math.min(1, held + dt / 2.5) : Math.max(0, held - dt * 2.5);
    if (held > 0) {
      eye.lerp(look, .045 * held);
      const angle = Math.sin(now / 3300) * T.MathUtils.degToRad(1.5) * held;
      const x = eye.x - look.x, z = eye.z - look.z;
      eye.x = look.x + x * Math.cos(angle) - z * Math.sin(angle);
      eye.z = look.z + x * Math.sin(angle) + z * Math.cos(angle);
    }
    camera.position.copy(eye);
    camera.lookAt(look);
    sky.position.copy(eye);

    const shortViewport = 1 - T.MathUtils.smoothstep(height, 640, 800);
    const atFamily = 1 - T.MathUtils.smoothstep(Math.abs(position - 2), .15, .55);
    const drop = paletteAt(position,palette) + .105 * shortViewport * atFamily;
    camera.setViewOffset(width, height, 0, poster ? -height * .035 : -height * drop, width, height);
    uniforms.zenith.value.copy(palette.top);
    uniforms.middle.value.copy(palette.mid);
    uniforms.horizon.value.copy(palette.horizon);
    uniforms.sunTint.value.copy(palette.sun);
    uniforms.stars.value=palette.stars;
    uniforms.clouds.value=palette.clouds;
    fog.color.copy(palette.horizon);
    fog.near=palette.fogNear;
    fog.far=palette.fogFar;
    lighting.update(look,palette);
    updateHorizon(eye,palette.horizon,position);
    updateVerge(eye.z);
    for(const zone of zones) zone.group.visible=position>=zone.from && position<=zone.to;
    const place=Math.round(position);
    if(app && activePlace!==place){
      if(reduced.matches && activePlace>=0 && !poster && !manualClock && previousStill){
        fadedStill?.remove();
        const outgoing=previousStill;
        previousStill=undefined;
        fadedStill=outgoing;
        canvas.after(outgoing);
        outgoing.animate([{opacity:1},{opacity:0}],{duration:175}).onfinish=()=>{
          outgoing.remove();
          if(fadedStill===outgoing) fadedStill=undefined;
        };
      }
      app.dataset.place=STATIONS[place].name;
      activePlace=place;
    }
    const t = openTime === undefined ? Number(curtainsOpen) : T.MathUtils.clamp((now - openTime) / 1450, 0, 1);
    const curtain = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    if(curtainZone.visible) updateCurtain(motion ? curtain : Number(curtainsOpen));
    const seconds=now/1000;
    if(gateZone.visible) updateGate(motion?seconds:0,motion?T.MathUtils.smoothstep(position,.76,1):1);
    if(familyZone.visible) updateFamily(seconds,motion,motion?T.MathUtils.smoothstep(position,1.8,2):1);
    if(eventZone.visible) updateEvent(seconds,motion);
    if(banyanZone.visible) updateBanyan(seconds,motion,T.MathUtils.smoothstep(position,3.32,3.93));
    // The same model is reused after the camera passes the event stage and before the pond appears through the mist.
    const atPond=position>=3.49;
    const cradleZ=atPond?BANYAN_CRADLE_Z:EVENT_CRADLE_Z;
    const cradleVisible=position>=2.34 && (position<=3.42 || position>=3.60);
    cradle.group.visible=contact.visible=cradleVisible;
    cradle.setBabyVisible(!atPond);
    cradle.group.position.set(0,atPond?.284:.385,cradleZ);
    contact.position.set(0,atPond?.267:.362,cradleZ);
    duskLamp.position.z=cradleZ+2.2;
    duskLamp.intensity=atPond ? palette.stars*19 : cradleVisible ? T.MathUtils.smoothstep(position,2.76,3)*4.2 : 0;
    particles(now / 1000, eye, motion, QUALITY[tier].particles, position, renderer.getPixelRatio());
    cradle.update(now / 1000, motion);
    renderer.info.reset();
    post.render(scene, camera);
    if(reduced.matches && !poster && !manualClock){
      previousStill ??= document.createElement('canvas');
      previousStill.className='scene-still';
      previousStill.setAttribute('aria-hidden','true');
      if(previousStill.width!==canvas.width || previousStill.height!==canvas.height){
        previousStill.width=canvas.width;
        previousStill.height=canvas.height;
      }
      previousStill.getContext('2d')?.drawImage(canvas,0,0);
    }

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
    fadedStill?.remove();
    previousStill=undefined;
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
    info: () => ({tier, fps: averageFps, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, cradleTriangles: cradle.triangles(), geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, position, eyeZ:eye.z, place:STATIONS[Math.round(position)].name}),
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
