import React, { useRef, useState } from 'react';
import InteractiveCanvas from '../engines/InteractiveCanvas';
import { Hand } from 'lucide-react';

export const controls = [];

const UNIT = 26;

const arrow = (ctx, x0, y0, x1, y1, color, w = 2.6) => {
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - 11 * Math.cos(a - 0.4), y1 - 11 * Math.sin(a - 0.4));
  ctx.lineTo(x1 - 11 * Math.cos(a + 0.4), y1 - 11 * Math.sin(a + 0.4));
  ctx.closePath(); ctx.fill();
};

const VectorAddition = ({ running, resetKey, height }) => {
  const sim = useRef(null);
  const [ui, setUi] = useState({ a: [4, 2], b: [2, 4], r: [6, 6], mag: 8.49, ang: 45 });

  const compute = (s, env) => {
    const O = { x: env.W / 2, y: env.H / 2 };
    const ax = (s.A.x - O.x) / UNIT, ay = (O.y - s.A.y) / UNIT;
    const bx = (s.B.x - O.x) / UNIT, by = (O.y - s.B.y) / UNIT;
    const rx = ax + bx, ry = ay + by;
    setUi({ a: [Math.round(ax), Math.round(ay)], b: [Math.round(bx), Math.round(by)], r: [Math.round(rx), Math.round(ry)], mag: +Math.hypot(rx, ry).toFixed(2), ang: Math.round((Math.atan2(ry, rx) * 180) / Math.PI) });
  };

  const onInit = (env) => {
    const O = { x: env.W / 2, y: env.H / 2 };
    const s = { O, A: { x: O.x + 4 * UNIT, y: O.y - 2 * UNIT }, B: { x: O.x + 2 * UNIT, y: O.y - 4 * UNIT }, drag: null };
    sim.current = s;
    setTimeout(() => compute(s, env), 0);
    return s;
  };

  const onDraw = (ctx, s, env) => {
    const { W, H } = env;
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);
    const O = { x: W / 2, y: H / 2 }; s.O = O;

    // grid
    ctx.strokeStyle = 'rgba(148,163,184,0.12)'; ctx.lineWidth = 1;
    for (let x = O.x % UNIT; x < W; x += UNIT) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = O.y % UNIT; y < H; y += UNIT) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // axes
    ctx.strokeStyle = 'rgba(226,232,240,0.4)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, O.y); ctx.lineTo(W, O.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(O.x, 0); ctx.lineTo(O.x, H); ctx.stroke();

    const R = { x: s.A.x + (s.B.x - O.x), y: s.A.y + (s.B.y - O.y) };
    // parallelogram guides
    ctx.strokeStyle = 'rgba(148,163,184,0.35)'; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(s.A.x, s.A.y); ctx.lineTo(R.x, R.y); ctx.lineTo(s.B.x, s.B.y); ctx.stroke();
    ctx.setLineDash([]);

    arrow(ctx, O.x, O.y, R.x, R.y, '#f59e0b', 3);   // resultant
    arrow(ctx, O.x, O.y, s.A.x, s.A.y, '#2563eb');   // A
    arrow(ctx, O.x, O.y, s.B.x, s.B.y, '#7c3aed');   // B

    // labels
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#60a5fa'; ctx.fillText('A', s.A.x + 6, s.A.y - 4);
    ctx.fillStyle = '#a78bfa'; ctx.fillText('B', s.B.x + 6, s.B.y - 4);
    ctx.fillStyle = '#fbbf24'; ctx.fillText('A+B', R.x + 6, R.y - 4);

    // draggable handles
    [[s.A, '#2563eb'], [s.B, '#7c3aed']].forEach(([p, c]) => {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.stroke();
    });
  };

  const onPointer = (type, pt, s, env) => {
    if (type === 'down') {
      if (Math.hypot(pt.x - s.A.x, pt.y - s.A.y) < 18) { s.drag = 'A'; return true; }
      if (Math.hypot(pt.x - s.B.x, pt.y - s.B.y) < 18) { s.drag = 'B'; return true; }
      return false;
    }
    if (type === 'move' && s.drag) {
      // snap to grid
      const gx = s.O.x + Math.round((pt.x - s.O.x) / UNIT) * UNIT;
      const gy = s.O.y + Math.round((pt.y - s.O.y) / UNIT) * UNIT;
      s[s.drag] = { x: gx, y: gy };
      compute(s, env);
      return false;
    }
    if (type === 'up') { s.drag = null; return false; }
    return false;
  };

  const row = (label, v, color) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '14px', color }}>
      <span>{label}</span><b>({v[0]}, {v[1]})</b>
    </div>
  );

  return (
    <div style={{ position: 'relative' }}>
      <InteractiveCanvas onInit={onInit} onDraw={onDraw} onPointer={onPointer}
        running={running} resetKey={resetKey} height={height} cursor="grab" />
      <div style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(2,6,23,0.62)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: '12px', padding: '10px 12px', color: '#e2e8f0', fontSize: '0.74rem', backdropFilter: 'blur(6px)', minWidth: '128px' }}>
        {row('A', ui.a, '#60a5fa')}
        {row('B', ui.b, '#a78bfa')}
        {row('A + B', ui.r, '#fbbf24')}
        <div style={{ marginTop: '4px', paddingTop: '4px', borderTop: '1px solid rgba(148,163,184,0.25)', display: 'flex', justifyContent: 'space-between', gap: '14px' }}><span>|R|, θ</span><b>{ui.mag} · {ui.ang}°</b></div>
      </div>
      <div style={{ position: 'absolute', bottom: 10, left: 12, color: 'rgba(226,232,240,0.75)', fontSize: '0.68rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
        <Hand size={12} /> Drag the A and B arrowheads, the amber resultant updates live.
      </div>
    </div>
  );
};

export default VectorAddition;
