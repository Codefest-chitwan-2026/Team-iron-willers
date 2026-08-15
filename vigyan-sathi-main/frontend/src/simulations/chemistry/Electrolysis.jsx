import React from 'react';
import ParticleEngine from '../engines/ParticleEngine';

export const controls = [
  { key: 'voltage', label: 'Voltage', min: 10, max: 100, default: 60 },
  { key: 'ions', label: 'Ion Count', min: 10, max: 60, default: 30 },
];

const init = (params) => Array.from({ length: params.ions ?? 30 }, () => ({
  x: Math.random(), y: Math.random(), q: Math.random() > 0.5 ? 1 : -1,
}));

const step = (particles, dt, params) => {
  const speed = ((params.voltage ?? 60) / 100) * 0.6;
  particles.forEach((p) => {
    p.x += p.q * speed * dt + (Math.random() - 0.5) * 0.01;
    p.y += (Math.random() - 0.5) * 0.01;
    if (p.x <= 0.03 || p.x >= 0.97) { p.x = Math.random() * 0.4 + 0.3; p.y = Math.random(); }
    p.y = Math.max(0, Math.min(1, p.y));
  });
};

const draw = (ctx, particles, W, H) => {
  ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#334155';
  ctx.fillRect(20, 10, 14, H - 20);
  ctx.fillRect(W - 34, 10, 14, H - 20);
  ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('−', 27, H - 6); ctx.fillText('+', W - 27, H - 6);
  particles.forEach((p) => {
    ctx.fillStyle = p.q > 0 ? '#dc2626' : '#2563eb';
    ctx.beginPath(); ctx.arc(30 + p.x * (W - 60), 20 + p.y * (H - 40), 5, 0, Math.PI * 2); ctx.fill();
  });
};

const Electrolysis = ({ params = {}, running, resetKey, height }) => (
  <ParticleEngine
    init={init} step={step} draw={draw} running={running} params={params} height={height}
    resetKey={`${resetKey}-${params.ions}`}
  />
);

export default Electrolysis;
