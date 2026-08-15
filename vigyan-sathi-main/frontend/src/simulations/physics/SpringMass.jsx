import React from 'react';
import MatterEngine from '../engines/MatterEngine';

export const controls = [
  { key: 'stiffness', label: 'Spring Stiffness', min: 5, max: 100, default: 40 },
  { key: 'mass', label: 'Mass', min: 10, max: 100, default: 50 },
  { key: 'gravity', label: 'Gravity', min: 20, max: 100, default: 50 },
];

const SpringMass = ({ params = {}, running, resetKey, height }) => {
  const setup = (Matter, world, engine, { width }) => {
    const { Bodies, Constraint, Composite } = Matter;
    engine.gravity.y = (params.gravity ?? 50) / 500;

    const anchor = { x: width / 2, y: 30 };
    const massRadius = 12 + ((params.mass ?? 50) / 100) * 20;
    const block = Bodies.circle(anchor.x, 160, massRadius, {
      frictionAir: 0.02, render: { fillStyle: '#7c3aed' },
    });
    const spring = Constraint.create({
      pointA: anchor, bodyB: block, length: 120,
      stiffness: Math.max(0.01, (params.stiffness ?? 40) / 300),
      damping: 0.02,
      render: { strokeStyle: '#94a3b8', lineWidth: 2, type: 'line' },
    });
    Composite.add(world, [block, spring]);
  };

  return (
    <MatterEngine
      setup={setup}
      running={running}
      height={height}
      resetKey={`${resetKey}-${params.stiffness}-${params.mass}-${params.gravity}`}
    />
  );
};

export default SpringMass;
