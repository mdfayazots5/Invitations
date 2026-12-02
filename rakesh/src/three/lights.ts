import * as T from 'three';

export function createLights(scene: T.Scene) {
  const light = new T.HemisphereLight(0xffebd5, 0xc29270, 2.28);
  const sun = new T.DirectionalLight(0xffdaaa, 1.9);
  sun.position.set(-5, 7, 3);
  scene.add(light, sun);

  return {light, sun};
}
