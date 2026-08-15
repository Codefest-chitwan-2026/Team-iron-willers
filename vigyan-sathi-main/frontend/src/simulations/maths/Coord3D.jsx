import React from 'react';
import ThreeEngine from '../engines/ThreeEngine';

export const controls = [
  { key: 'x', label: 'X', min: -5, max: 5, default: 3 },
  { key: 'y', label: 'Y', min: -5, max: 5, default: 2 },
  { key: 'z', label: 'Z', min: -5, max: 5, default: 2 },
];

const Coord3D = ({ params = {}, running, resetKey, height }) => {
  const setup = ({ THREE, scene, camera }) => {
    camera.position.set(5, 4, 7);
    camera.lookAt(0, 0, 0);

    const mkAxis = (dir, color) => new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(...dir).multiplyScalar(4)]),
      new THREE.LineBasicMaterial({ color })
    );
    scene.add(mkAxis([1, 0, 0], 0xdc2626));
    scene.add(mkAxis([0, 1, 0], 0x22c55e));
    scene.add(mkAxis([0, 0, 1], 0x2563eb));
    scene.add(new THREE.GridHelper(8, 8, 0x334155, 0x1e293b));

    const point = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 20), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
    point.name = 'point';
    scene.add(point);

    const guide = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.6 }));
    guide.name = 'guide';
    scene.add(guide);
  };

  const onFrame = ({ scene, THREE }) => {
    const point = scene.getObjectByName('point');
    const guide = scene.getObjectByName('guide');
    if (!point || !guide) return;
    const x = params.x ?? 3, y = params.y ?? 2, z = params.z ?? 2;
    point.position.set(x, y, z);
    guide.geometry.setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(x, y, z)]);
  };

  return <ThreeEngine setup={setup} onFrame={onFrame} running={running} height={height} resetKey={resetKey} />;
};

export default Coord3D;
