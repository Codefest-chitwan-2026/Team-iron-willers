import React from 'react';
import PlotEngine from '../engines/PlotEngine';

export const controls = [
  { key: 're', label: 'Real Part', min: -8, max: 8, default: 3 },
  { key: 'im', label: 'Imaginary Part', min: -8, max: 8, default: 4 },
];

const draw = (ctx, { toPx, axes }, params) => {
  axes();
  const re = params.re ?? 3, im = params.im ?? 4;
  const [ox, oy] = toPx(0, 0), [px, py] = toPx(re, im);

  ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(px, py); ctx.stroke();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();

  const r = Math.hypot(re, im);
  const theta = ((Math.atan2(im, re) * 180) / Math.PI).toFixed(1);
  ctx.fillStyle = '#f8fafc'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`z = ${re} + ${im}i,  |z| = ${r.toFixed(2)},  θ = ${theta}°`, 12, 16);
};

const ComplexNumbers = ({ params = {}, running, resetKey, height }) => (
  <PlotEngine draw={draw} running={running} resetKey={resetKey} params={params} height={height} xRange={[-10, 10]} yRange={[-10, 10]} />
);

export default ComplexNumbers;
