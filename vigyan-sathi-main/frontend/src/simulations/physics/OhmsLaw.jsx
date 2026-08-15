import React from 'react';
import PlotEngine from '../engines/PlotEngine';

export const controls = [
  { key: 'voltage', label: 'Voltage (V)', min: 1, max: 12, default: 6 },
  { key: 'resistance', label: 'Resistance (Ω)', min: 1, max: 12, default: 3 },
];

// V–I characteristic line (slope = 1/R) with the operating point marked,
// making Ohm's law I = V/R visible and interactive.
const draw = (ctx, { toPx, axes, xRange }, params) => {
  axes();
  const V = params.voltage ?? 6;
  const R = params.resistance ?? 3;
  const [xMin, xMax] = xRange;

  ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 2.5; ctx.beginPath();
  for (let v = xMin; v <= xMax; v += 0.1) {
    const [px, py] = toPx(v, v / R);
    v === xMin ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();

  const I = V / R;
  const [px, py] = toPx(V, I);
  const [ox] = toPx(0, 0);

  ctx.strokeStyle = 'rgba(245,158,11,0.6)'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(px, toPx(V, 0)[1]); ctx.lineTo(px, py); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ox, py); ctx.lineTo(px, py); ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`I = V / R = ${V} / ${R} = ${I.toFixed(2)} A`, 12, 16);
  ctx.font = '11px sans-serif'; ctx.fillStyle = '#94a3b8';
  ctx.fillText('x: Voltage (V)   y: Current (A)', 12, 32);
};

const OhmsLaw = ({ params = {}, running, resetKey, height }) => (
  <PlotEngine draw={draw} running={running} resetKey={resetKey} params={params} height={height} xRange={[0, 12]} yRange={[0, 12]} />
);

export default OhmsLaw;
