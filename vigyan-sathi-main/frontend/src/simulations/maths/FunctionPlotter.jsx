import React from 'react';
import PlotEngine from '../engines/PlotEngine';

export const controls = [
  { key: 'a', label: 'a (x²)', min: -3, max: 3, default: 1 },
  { key: 'b', label: 'b (x)', min: -5, max: 5, default: 0 },
  { key: 'c', label: 'c (const)', min: -5, max: 5, default: 0 },
];

const draw = (ctx, { toPx, axes, xRange }, params) => {
  axes();
  const a = params.a ?? 1, b = params.b ?? 0, c = params.c ?? 0;
  const [xMin, xMax] = xRange;

  ctx.strokeStyle = '#059669'; ctx.lineWidth = 2.5; ctx.beginPath();
  for (let x = xMin; x <= xMax; x += 0.05) {
    const y = a * x * x + b * x + c;
    const [px, py] = toPx(x, y);
    x === xMin ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();

  ctx.fillStyle = '#f8fafc'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`y = ${a}x² + ${b}x + ${c}`, 12, 16);
};

const FunctionPlotter = ({ params = {}, running, resetKey, height }) => (
  <PlotEngine draw={draw} running={running} resetKey={resetKey} params={params} height={height} xRange={[-10, 10]} yRange={[-10, 10]} />
);

export default FunctionPlotter;
