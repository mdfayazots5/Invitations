import * as T from 'three';
import {STATIONS} from './stations';
import {texture} from './materials';

export function createSky(scene: T.Scene, direction: T.Vector3) {
  const uniforms = {
    zenith: {value: STATIONS[0].palette.top.clone()},
    middle: {value: STATIONS[0].palette.mid.clone()},
    horizon: {value: STATIONS[0].palette.horizon.clone()},
    sunTint: {value: STATIONS[0].palette.sun.clone()},
    stars: {value: 0}, clouds: {value: .55},
    sunDirection: {value: direction},
  };
  const skyMaterial = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 direction;
      uniform vec3 zenith, middle, horizon, sunTint, sunDirection;
      uniform float stars, clouds;
      float hash(vec2 p) { return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x), mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
      }
      void main() {
        vec3 ray = normalize(direction);
        vec3 low = mix(horizon, sunTint, .20);
        vec3 color = mix(low, middle, smoothstep(-.075,.36,ray.y));
        color = mix(color, zenith, smoothstep(.28,.82,ray.y));
        vec2 uv = vec2(ray.x * 12.0 + ray.z * 2.5, ray.y * 24.0);
        float cloud = smoothstep(.48,.76,noise(uv)*.68 + noise(uv*2.03)*.32);
        color = mix(color, horizon, cloud * smoothstep(.03,.22,ray.y) * (1.0-smoothstep(.36,.63,ray.y)) * clouds * .58);
        float facing = max(0.0, dot(ray, sunDirection));
        color = mix(color, sunTint, pow(facing, 9.0) * 0.55);
        color = mix(color, vec3(1.0, .93, .76), smoothstep(.9980,.9991,facing) * .75 * (1.-stars));
        vec2 field = vec2(atan(ray.x, -ray.z), asin(ray.y))*94.;
        vec2 cell = floor(field);
        vec2 point = fract(field)-vec2(.2+.6*hash(cell+74.),.2+.6*hash(cell+51.));
        float sparkle = step(.957,hash(cell+12.))*(1.-smoothstep(.035,.16,length(point)));
        color += sparkle*stars*smoothstep(.04,.24,ray.y)*vec3(.74,.76,.86);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const sky = new T.Mesh(new T.SphereGeometry(78, 20, 12), skyMaterial);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  scene.add(sky);
  return {sky, uniforms};
}

export function createLightShafts(scene: T.Group, z: number) {
  const map = texture(64, 128, (ctx) => {
    ctx.translate(32, 60);
    ctx.scale(.55, 1);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 60);
    gradient.addColorStop(0, '#ffe4ba80');
    gradient.addColorStop(1, '#ffe4ba00');
    ctx.fillStyle = gradient;
    ctx.fillRect(-60, -60, 120, 120);
  });
  for (const [x, angle, opacity] of [[-.97, -.44, .14], [.62, -.57, .09]]) {
    const beam = new T.Mesh(new T.PlaneGeometry(2.1, 7), new T.MeshBasicMaterial({
      map, color: 0xffd798, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity, side: T.DoubleSide,
    }));
    beam.position.set(x, 3.6, z);
    beam.rotation.z = angle;
    scene.add(beam);
  }
}
