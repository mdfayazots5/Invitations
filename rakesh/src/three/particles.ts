import * as T from 'three';

const palettes = [
  [0xeaa866, 0xfae2ab],
  [0xd9a86e, 0xffe1b0],
  [0xe1b36b, 0xffefb2],
].map(([a, b]) => [new T.Color(a), new T.Color(b)]);
const counts = [40, 26, 38];

function swarm(mode: number, scene: T.Scene) {
  const base = counts[mode];
  const geometry = new T.BufferGeometry();
  const extent = Math.ceil(base * 1.5);
  const seeds = new Float32Array(extent * 3);
  for (let i = 0; i < extent; i++) {
    seeds.set([((i + 1) * .618034) % 1, ((i + 1) * .368) % 1, ((i + 1) * .743145) % 1], i * 3);
  }
  geometry.setAttribute('position', new T.BufferAttribute(seeds, 3));
  const [shade, highlight] = palettes[mode];
  const uniforms = {
    time: {value: 0}, center: {value: new T.Vector3()}, strength: {value: 0},
    ratio: {value: 1}, mode: {value: mode}, shade: {value: shade}, highlight: {value: highlight},
  };
  const material = new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    blending: mode === 0 ? T.NormalBlending : T.AdditiveBlending,
    vertexShader: `
      uniform vec3 center;
      uniform float time, ratio, mode;
      varying float alpha, tilt, hue;
      void main() {
        vec3 seed = position;
        float age = fract(seed.y + time * (mode < .5 ? .125 : .07));
        float phase = time * (.9 + seed.x) + seed.z * 21.;
        float span = mode < .5 ? 8.2 : mode < 1.5 ? 3.6 : 3.2;
        vec3 particle = center + vec3((seed.x-.5)*span + sin(phase)*.37, 0., -seed.z*span);
        particle.y = mode < .5 ? 4.4 - age*4.3 : .4 + seed.y*(mode < 1.5 ? 3.4 : 1.9) + sin(phase)*.29;
        vec4 view = modelViewMatrix * vec4(particle, 1.);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp((mode < .5 ? 93. : mode < 1.5 ? 30. : 39.) * ratio * (.53+seed.y*.53) / max(.8, -view.z), .6, 14. * ratio);
        alpha = smoothstep(0.,.15,age) * (1.-smoothstep(.77,1.,age));
        tilt = phase;
        hue = seed.z;
      }
    `,
    fragmentShader: `
      uniform vec3 shade, highlight;
      uniform float strength, mode;
      varying float alpha, tilt, hue;
      void main() {
        vec2 p = gl_PointCoord - .5;
        float a;
        if (mode < .5) {
          mat2 r = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt));
          p = r * p;
          p.x *= 1.13 + abs(cos(tilt))*1.2;
          p.x += p.y*.19;
          a = 1.-smoothstep(.15,.42,length(p + vec2(.03*sin(p.y*7.),0.)));
        } else {
          float radius = length(p);
          a = max(0., .49-radius) * 1.65;
          if (mode > 1.5) a *= .67 + .33 * pow(abs(sin(tilt)),3.);
        }
        gl_FragColor = vec4(mix(shade,highlight,hue),a*alpha*strength);
        #include <colorspace_fragment>
      }
    `,
  });
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);
  return {
    place(time: number, position: T.Vector3, strength: number, density: number, ratio: number) {
      points.visible = strength > .003;
      if (!points.visible) return;
      geometry.setDrawRange(0, Math.round(base * density));
      uniforms.time.value = time;
      uniforms.center.value.copy(position);
      uniforms.strength.value = strength;
      uniforms.ratio.value = ratio;
    },
  };
}

function bird(scene: T.Scene) {
  const flight = new T.Group();
  const shape = new T.BufferGeometry();
  shape.setAttribute('position', new T.Float32BufferAttribute([
    0,0,0, .63,.105,-.14, .44,-.033,.015,
    0,0,0, .44,-.033,.015, .10,-.033,.18,
    .10,-.033,.18, .44,-.033,.015, .25,-.042,.20,
  ],3));
  const material = new T.MeshBasicMaterial({color:0x785845, side:T.DoubleSide, transparent:true, depthWrite:false});
  const right = new T.Mesh(shape, material);
  const left = new T.Mesh(shape, material);
  left.scale.x = -1;
  flight.add(right,left);
  scene.add(flight);
  return (time: number, enable: boolean, cameraZ: number) => {
    const pass = (time + 8) % 25;
    flight.visible = enable && pass < 5.2;
    if (!flight.visible) return;
    const progress=pass/5.2;
    flight.position.set(-9+progress*19, 6.5+Math.sin(progress*Math.PI)*.69, cameraZ-24-progress*5.3);
    flight.rotation.set(.13,.57,-.09);
    const flap = Math.sin(time*9.1) * (.33+Math.cos(time*.78)*.12);
    right.rotation.z=flap;
    left.rotation.z=-flap;
    material.opacity=Math.sin(Math.PI*progress)*.65;
  };
}

export function createParticles(scene: T.Scene, cradleZ: number) {
  const petals = swarm(0, scene), dust = swarm(1, scene), glints = swarm(2, scene);
  const fly = bird(scene);
  const relative = new T.Vector3();
  const shaft = new T.Vector3(-.5, 0, 0);
  const cradle = new T.Vector3(.32, 0, cradleZ + 1.15);
  return (time: number, camera: T.Vector3, motion: boolean, density: number, progress: number, ratio: number) => {
    relative.set(camera.x*.4,0,camera.z-2.3);
    shaft.z=camera.z-6;
    const family = T.MathUtils.smoothstep(progress,.41,1.14);
    const closing = T.MathUtils.smoothstep(progress,3.28,3.9);
    petals.place(time,relative,motion ? family*.73*(1-closing*.86) : 0,density,ratio);
    dust.place(time,shaft,motion ? T.MathUtils.smoothstep(progress,1.22,1.85)*(1-closing)*.64 : 0,density,ratio);
    glints.place(time,cradle,motion ? closing*.77 : 0,density,ratio);
    fly(time,motion && density>=1 && progress>.55 && progress<1.65,camera.z);
  };
}
