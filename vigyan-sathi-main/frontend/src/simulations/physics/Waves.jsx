import React from 'react';
import PlotEngine from '../engines/PlotEngine';

export const controls = [
  { key: 'amp', label: 'Amplitude', min: 1, max: 3, default: 2 },
  { key: 'freqA', label: 'Wave A frequency', min: 1, max: 6, default: 2 },
  { key: 'freqB', label: 'Wave B frequency', min: 1, max: 6, default: 3 },
];

// Superposition of two travelling waves, the amber sum shows constructive
// and destructive interference live as the frequencies are tuned.
const draw = (ctx, { toPx, axes, xRange }, params, t) => {
  axes();
  const amp = params.amp ?? 2;
  const kA = (params.freqA ?? 2) * 0.5;
  const kB = (params.freqB ?? 3) * 0.5;
  const [xMin, xMax] = xRange;

  const curve = (fn, color, width) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
    for (let x = xMin; x <= xMax; x += 0.04) {
      const [px, py] = toPx(x, fn(x));
      x === xMin ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
  };

  const yA = (x) => amp * Math.sin(kA * x - t * 2);
  const yB = (x) => amp * Math.sin(kB * x - t * 2);

  curve(yA, 'rgba(37,99,235,0.5)', 1.5);
  curve(yB, 'rgba(124,58,237,0.5)', 1.5);
  curve((x) => yA(x) + yB(x), '#f59e0b', 2.6);

  ctx.fillStyle = '#f8fafc'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Amber = A + B  (interference)', 12, 16);
};

const Waves = ({ params = {}, running, resetKey, height }) => (
  <PlotEngine draw={draw} running={running} resetKey={resetKey} params={params} height={height} xRange={[-10, 10]} yRange={[-5, 5]} />
);

export default Waves;
