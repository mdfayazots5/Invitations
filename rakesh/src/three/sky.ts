import * as T from 'three';
import {stations} from './stations';

export function createSky(scene: T.Scene) {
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

  return {sky, uniforms: skyMaterial.uniforms};
}
