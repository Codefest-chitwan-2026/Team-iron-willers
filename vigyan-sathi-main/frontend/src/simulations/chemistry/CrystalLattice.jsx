import React from 'react';
import ThreeEngine from '../engines/ThreeEngine';

export const controls = [
  { key: 'size', label: 'Lattice size (n × n × n)', min: 2, max: 4, default: 3 },
  { key: 'spacing', label: 'Ion spacing', min: 10, max: 20, default: 14 },
];

// A 3D NaCl-style rock-salt lattice: alternating Na⁺ (small, purple) and
// Cl⁻ (large, teal) ions on a cubic grid. Rotates for depth.
const CrystalLattice = ({ params = {}, running, resetKey, height }) => {
  const setup = ({ THREE, scene, camera }) => {
    camera.position.set(6, 5, 7);
    camera.lookAt(0, 0, 0);

    const group = new THREE.Group();
    group.name = 'lattice';
    scene.add(group);

    const n = Math.round(params.size ?? 3);
    const gap = (params.spacing ?? 14) / 10;
    const offset = ((n - 1) * gap) / 2;

    const na = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.35 });
    const cl = new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.35 });
    const naGeo = new THREE.SphereGeometry(0.28, 20, 20);
    const clGeo = new THREE.SphereGeometry(0.48, 20, 20);

    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        for (let k = 0; k < n; k++) {
          const isNa = (i + j + k) % 2 === 0;
          const ion = new THREE.Mesh(isNa ? naGeo : clGeo, isNa ? na : cl);
          ion.position.set(i * gap - offset, j * gap - offset, k * gap - offset);
          group.add(ion);
        }
  };

  const onFrame = ({ scene }, t) => {
    const group = scene.getObjectByName('lattice');
    if (group) { group.rotation.y = t * 0.35; group.rotation.x = Math.sin(t * 0.2) * 0.2; }
  };

  return (
    <ThreeEngine
      setup={setup} onFrame={onFrame} running={running} height={height}
      resetKey={`${resetKey}-${params.size}-${params.spacing}`}
    />
  );
};

export default CrystalLattice;
