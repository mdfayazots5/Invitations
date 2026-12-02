import * as T from 'three';
import {texture} from './materials';
import {QUALITY, type Tier} from './quality';
import type {Palette} from './stations';

export function createLights(scene: T.Scene, renderer: T.WebGLRenderer) {
  const fill = new T.HemisphereLight(0xc5daf4, 0xa27954, .66);
  const sun = new T.DirectionalLight(0xffddab, 2.85);
  const direction = new T.Vector3(-.73, .49, -.44).normalize();
  scene.add(fill, sun, sun.target);

  const sky = texture(256, 128, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 128);
    gradient.addColorStop(0, '#91b0d2');
    gradient.addColorStop(.46, '#f5dfbd');
    gradient.addColorStop(.61, '#efd3a7');
    gradient.addColorStop(1, '#987751');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 128);
    const glow = ctx.createRadialGradient(48, 47, 2, 48, 47, 34);
    glow.addColorStop(0, '#fff3d9');
    glow.addColorStop(1, '#ffd99900');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 256, 128);
  });
  sky.mapping = T.EquirectangularReflectionMapping;
  scene.environmentIntensity = .64;
  let environment: T.WebGLRenderTarget | undefined;
  function restore() {
    environment?.dispose();
    const pmrem = new T.PMREMGenerator(renderer);
    environment = pmrem.fromEquirectangular(sky);
    scene.environment = environment.texture;
    pmrem.dispose();
  }
  restore();

  const shadow = sun.shadow;
  shadow.camera.left = shadow.camera.bottom = -6.2;
  shadow.camera.right = shadow.camera.top = 6.2;
  shadow.camera.near = .2;
  shadow.camera.far = 32;
  shadow.camera.updateProjectionMatrix();
  shadow.bias = -.00035;
  shadow.normalBias = .026;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  return {
    direction,
    restore,
    dispose() { environment?.dispose(); sky.dispose(); shadow.dispose(); },
    configure(tier: Tier) {
      const size = QUALITY[tier].shadows;
      renderer.shadowMap.enabled = sun.castShadow = size > 0;
      if (size && shadow.mapSize.x !== size) {
        shadow.map?.dispose();
        shadow.map = null;
        shadow.mapSize.setScalar(size);
      }
    },
    update(target: T.Vector3, palette: Palette) {
      fill.color.copy(palette.hemiSky);
      fill.groundColor.copy(palette.hemiGround);
      fill.intensity=palette.hemi;
      sun.color.copy(palette.light);
      sun.intensity=palette.lightI;
      direction.set(-.73,palette.sunY,-.44).normalize();
      scene.environmentIntensity=.61-palette.stars*.28;
      sun.target.position.set(target.x, .5, target.z);
      sun.position.copy(sun.target.position).addScaledVector(direction, 15);
    },
  };
}
