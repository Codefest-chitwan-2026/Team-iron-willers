import React from 'react';
import PlotEngine from '../engines/PlotEngine';

export const controls = [
  { key: 'a', label: 'Frequency a (x)', min: 1, max: 5, default: 3 },
  { key: 'b', label: 'Frequency b (y)', min: 1, max: 5, default: 2 },
  { key: 'delta', label: 'Phase δ (°)', min: 0, max: 180, default: 90 },
];

// Lissajous figure: x = sin(a·s + δ), y = sin(b·s). Traces the full curve
// with a moving pen, the pattern of two perpendicular oscillations.
const draw = (ctx, { toPx }, params, t) => {
  ctx.fillStyle = '#0b1220';
  const [w] = toPx(1.2, 0), [, h] = toPx(0, -1.2);
  ctx.fillRect(0, 0, w * 2, h * 2);

  const a = params.a ?? 3;
  const b = params.b ?? 2;
  const delta = ((params.delta ?? 90) * Math.PI) / 180;

  ctx.strokeStyle = '#db2777'; ctx.lineWidth = 2; ctx.beginPath();
  for (let s = 0; s <= Math.PI * 2 + 0.02; s += 0.01) {
    const x = Math.sin(a * s + delta);
    const y = Math.sin(b * s);
    const [px, py] = toPx(x, y);
    s === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();

  // moving pen
  const s = (t * 1.2) % (Math.PI * 2);
  const [px, py] = toPx(Math.sin(a * s + delta), Math.sin(b * s));
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#f8fafc'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`a : b = ${a} : ${b}`, 12, 16);
};

const Lissajous = ({ params = {}, running, resetKey, height }) => (
  <PlotEngine draw={draw} running={running} resetKey={resetKey} params={params} height={height} xRange={[-1.2, 1.2]} yRange={[-1.2, 1.2]} />
);

export default Lissajous;
