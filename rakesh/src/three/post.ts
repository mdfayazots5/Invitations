import * as T from 'three';

/** The high tier alone uses an MSAA target and a single color-grade pass. */
export function createPost(renderer: T.WebGLRenderer) {
  let target: T.WebGLRenderTarget | undefined;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;
  const material = new T.ShaderMaterial({
    uniforms: {picture: {value: null}},
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 coords; void main() { coords = uv; gl_Position = vec4(position.xy,0.,1.); }',
    fragmentShader: `
      uniform sampler2D picture;
      varying vec2 coords;
      void main() {
        vec3 color = texture2D(picture, coords).rgb;
        float radius = length((coords-.5)*vec2(.92, 1.0));
        color *= (1. - .10*smoothstep(.20, .71, radius)) * vec3(1.025,1.003,.98);
        float grain = fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
        gl_FragColor = vec4(max(vec3(0.),color+grain*.014),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  screen.frustumCulled = false;
  scene.add(screen);

  return {
    size(enabled: boolean, width: number, height: number) {
      if (!enabled) {
        target?.dispose();
        target = undefined;
        material.uniforms.picture.value = null;
        return;
      }
      const w = Math.round(width * renderer.getPixelRatio()), h = Math.round(height * renderer.getPixelRatio());
      if (!w || !h) return;
      if (!target) {
        const type = renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType;
        target = new T.WebGLRenderTarget(w, h, {samples: Math.min(4, renderer.capabilities.maxSamples), type});
        material.uniforms.picture.value = target.texture;
      } else target.setSize(w, h);
    },
    render(world: T.Scene, view: T.Camera) {
      renderer.setRenderTarget(target ?? null);
      renderer.render(world, view);
      if (!target) return;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    dispose() { target?.dispose(); screen.geometry.dispose(); material.dispose(); },
  };
}
