import * as T from 'three';

export function createParticles(scene: T.Scene) {
  const poses = new T.Object3D();
  const moteMaterial = new T.MeshBasicMaterial({color: 0xf6d695, transparent: true, opacity: .72, depthWrite: false});
  const motes = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), moteMaterial, 42);
  motes.frustumCulled = false;
  scene.add(motes);

  return (time: number, cameraZ: number, motion: boolean, density = 1) => {
    motes.visible = motion;
    if (!motion) return;
    motes.count = Math.round(42 * Math.min(1, density));
      for (let i = 0; i < motes.count; i++) {
        poses.position.set(Math.sin(i * 9.6 + time * .14) * 5.85, .28 + ((i * .259 + time * .135) % 1) * 3.6, cameraZ - 2.0 - (i * 2.71) % 18.5);
        poses.rotation.set(time * .14 + i, time * .4 + i, 0);
        poses.scale.setScalar(.024 + i % 4 * .009);
        poses.updateMatrix();
        motes.setMatrixAt(i, poses.matrix);
      }
      motes.instanceMatrix.needsUpdate = true;
  };
}
