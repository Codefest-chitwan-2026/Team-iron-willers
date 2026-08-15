import React from 'react';
import ParticleEngine from '../engines/ParticleEngine';

export const controls = [
  { key: 'temp', label: 'Temperature (K)', min: 100, max: 500, default: 300 },
  { key: 'molecules', label: 'Molecules', min: 10, max: 60, default: 30 },
];

// Charles's law: at constant pressure V ∝ T. The piston rises and the
// molecules move faster as temperature increases.
const init = (params) => Array.from({ length: params.molecules ?? 30 }, () => ({
  x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2,
}));

const step = (particles, dt, params) => {
  const speed = Math.sqrt((params.temp ?? 300) / 300); // rms speed ∝ √T
  particles.forEach((p) => {
    p.x += p.vx * speed * dt;
    p.y += p.vy * speed * dt;
    if (p.x < 0) { p.x = 0; p.vx *= -1; }
    if (p.x > 1) { p.x = 1; p.vx *= -1; }
    if (p.y < 0) { p.y = 0; p.vy *= -1; }
    if (p.y > 1) { p.y = 1; p.vy *= -1; }
  });
};

const draw = (ctx, particles, W, H, params) => {
  ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);
  const T = params.temp ?? 300;
  const volFrac = 0.25 + (T / 500) * 0.7;              // volume grows with T
  const boxW = W - 80, boxX = 40;
  const boxH = (H - 60) * volFrac, boxTop = (H - 30) - boxH;

  // cylinder walls + piston
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxTop, boxW, boxH);
  ctx.fillStyle = '#475569';
  ctx.fillRect(boxX - 6, boxTop - 12, boxW + 12, 12); // piston

  ctx.fillStyle = '#f87171';
  particles.forEach((p) => {
    const px = boxX + p.x * boxW, py = boxTop + p.y * boxH;
    ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
  });

  ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`V ∝ T   ·   T = ${T} K`, 12, 16);
};

const CharlesLaw = ({ params = {}, running, resetKey, height }) => (
  <ParticleEngine
    init={init} step={step} draw={draw} running={running} params={params} height={height}
    resetKey={`${resetKey}-${params.molecules}`}
  />
);

export default CharlesLaw;
