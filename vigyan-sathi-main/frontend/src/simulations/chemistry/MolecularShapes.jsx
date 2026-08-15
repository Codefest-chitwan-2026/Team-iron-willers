import React from 'react';
import ThreeEngine from '../engines/ThreeEngine';

export const controls = [
  { key: 'shape', label: 'Geometry (1 Linear to 5 Octahedral)', min: 1, max: 5, default: 3 },
];

const GEOMETRIES = {
  1: [[0, 0, 1], [0, 0, -1]],
  2: [[1, 0, 0], [-0.5, 0.87, 0], [-0.5, -0.87, 0]],
  3: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]],
  4: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1]],
  5: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
};

const MolecularShapes = ({ params = {}, running, resetKey, height }) => {
  const setup = ({ THREE, scene, camera }) => {
    camera.position.set(0, 1.5, 6);
    camera.lookAt(0, 0, 0);

    const group = new THREE.Group();
    group.name = 'molecule';
    scene.add(group);

    const center = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 24), new THREE.MeshStandardMaterial({ color: 0x7c3aed }));
    group.add(center);

    const shapeKey = Math.round(params.shape ?? 3);
    const dirs = GEOMETRIES[shapeKey] || GEOMETRIES[3];
    dirs.forEach((d) => {
      const v = new THREE.Vector3(...d).normalize().multiplyScalar(1.6);
      const atom = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 20), new THREE.MeshStandardMaterial({ color: 0x0891b2 }));
      atom.position.copy(v);
      group.add(atom);
      group.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), v]),
        new THREE.LineBasicMaterial({ color: 0x94a3b8 })
      ));
    });
  };

  const onFrame = ({ scene }, t) => {
    const group = scene.getObjectByName('molecule');
    if (group) group.rotation.y = t * 0.4;
  };

  return (
    <ThreeEngine
      setup={setup} onFrame={onFrame} running={running} height={height}
      resetKey={`${resetKey}-${params.shape}`}
    />
  );
};

export default MolecularShapes;
