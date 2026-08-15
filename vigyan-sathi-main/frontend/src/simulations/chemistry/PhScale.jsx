import React, { useRef, useState } from 'react';
import InteractiveCanvas from '../engines/InteractiveCanvas';
import { Droplet, Target, FlaskConical } from 'lucide-react';

export const controls = [];

const colorForPh = (ph) => {
  const stops = [
    [0, [220, 38, 38]], [3, [234, 88, 12]], [6, [234, 179, 8]],
    [7, [34, 197, 94]], [9, [8, 145, 178]], [11, [37, 99, 235]], [14, [88, 28, 135]],
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const [p0, c0] = stops[i], [p1, c1] = stops[i + 1];
    if (ph >= p0 && ph <= p1) {
      const t = (ph - p0) / (p1 - p0);
      return c0.map((c, k) => Math.round(c + (c1[k] - c) * t));
    }
  }
  return stops[stops.length - 1][1];
};

const PhScale = ({ running, resetKey, height }) => {
  const sim = useRef(null);
  const [ui, setUi] = useState({ ph: 7 });
  const [, force] = useState(0);

  const onInit = () => {
    const start = Math.random() > 0.5 ? 2 + Math.random() * 2 : 10 + Math.random() * 2;
    const ions = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3 }));
    const s = { ph: start, target: start, ions, t: 0 };
    sim.current = s;
    setUi({ ph: +start.toFixed(1) });
    return s;
  };

  const onFrame = (s) => {
    s.ph += (s.target - s.ph) * 0.12;
    s.ions.forEach((p) => {
      p.x += p.vx * 0.01; p.y += p.vy * 0.01;
      if (p.x < 0 || p.x > 1) p.vx *= -1;
      if (p.y < 0 || p.y > 1) p.vy *= -1;
      p.x = Math.max(0, Math.min(1, p.x)); p.y = Math.max(0, Math.min(1, p.y));
    });
  };

  const onDraw = (ctx, s, env) => {
    const { W, H } = env;
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);

    // beaker geometry
    const bw = Math.min(W * 0.4, 200), bx = W * 0.30 - bw / 2 + 20;
    const by = 40, bh = H - 80;
    const liquidTop = by + bh * 0.30;

    // liquid
    const [r, g, b] = colorForPh(s.ph);
    ctx.fillStyle = `rgba(${r},${g},${b},0.55)`;
    ctx.fillRect(bx, liquidTop, bw, by + bh - liquidTop);

    // ions: red H+ when acidic, blue OH- when basic
    const acidFrac = Math.max(0, (7 - s.ph) / 7);
    const baseFrac = Math.max(0, (s.ph - 7) / 7);
    s.ions.forEach((p, i) => {
      const px = bx + 8 + p.x * (bw - 16);
      const py = liquidTop + 8 + p.y * (by + bh - liquidTop - 16);
      const isH = (i / s.ions.length) < 0.5 + (acidFrac - baseFrac) * 0.5;
      ctx.fillStyle = isH ? 'rgba(248,113,113,0.9)' : 'rgba(96,165,250,0.9)';
      ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
    });

    // beaker outline
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by); ctx.stroke();

    // vertical pH scale (right)
    const sx = W - 60, sy0 = 40, sh = H - 80;
    for (let i = 0; i <= 14; i++) {
      const [cr, cg, cb] = colorForPh(i);
      ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
      ctx.fillRect(sx, sy0 + (i / 14) * sh - 2, 22, sh / 14 + 2);
    }
    const my = sy0 + (s.ph / 14) * sh;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(sx - 8, my); ctx.lineTo(sx - 2, my - 5); ctx.lineTo(sx - 2, my + 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#94a3b8'; ctx.font = '9px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('0', sx - 6, sy0 + 6); ctx.fillText('14', sx - 6, sy0 + sh);
  };

  const add = (d) => { const s = sim.current; if (!s) return; s.target = Math.max(0, Math.min(14, s.target + d)); force((x) => x + 1); setUi({ ph: +s.target.toFixed(1) }); };
  const dilute = () => { const s = sim.current; if (!s) return; s.target += (7 - s.target) * 0.3; force((x) => x + 1); setUi({ ph: +s.target.toFixed(1) }); };

  const ph = ui.ph;
  const label = ph < 6.5 ? 'Acidic' : ph > 7.5 ? 'Basic' : 'Neutral';
  const neutral = Math.abs(ph - 7) < 0.3;

  return (
    <div style={{ position: 'relative' }}>
      <InteractiveCanvas onInit={onInit} onFrame={onFrame} onDraw={onDraw}
        running={running} resetKey={resetKey} height={height} />

      <div style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(2,6,23,0.62)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: '12px', padding: '10px 14px', color: '#e2e8f0', textAlign: 'center', backdropFilter: 'blur(6px)' }}>
        <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#fff', lineHeight: 1 }}>pH {ph.toFixed(1)}</div>
        <div style={{ fontSize: '0.72rem', marginTop: '3px', color: neutral ? '#34d399' : '#e2e8f0' }}>{label}</div>
      </div>

      <div style={{ position: 'absolute', top: 10, right: 78, background: neutral ? 'rgba(34,197,94,0.9)' : 'rgba(2,6,23,0.62)', border: `1px solid ${neutral ? '#22c55e' : 'rgba(148,163,184,0.25)'}`, borderRadius: '10px', padding: '7px 11px', color: '#fff', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', backdropFilter: 'blur(6px)', maxWidth: '52%' }}>
        <Target size={13} /> {neutral ? 'Neutralized to pH 7' : 'Mission: neutralize to pH 7'}
      </div>

      <div style={{ position: 'absolute', bottom: 10, left: 10, right: 10, display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center' }}>
        <button onClick={() => add(-0.6)} style={{ padding: '7px 12px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: '1px solid var(--card-border)', background: 'var(--bg-primary)', color: '#f87171', display: 'inline-flex', alignItems: 'center', gap: '5px' }}><Droplet size={13} /> Add Acid</button>
        <button onClick={dilute} style={{ padding: '7px 12px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: '1px solid var(--card-border)', background: 'var(--bg-primary)', color: '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: '5px' }}><FlaskConical size={13} /> Add Water</button>
        <button onClick={() => add(0.6)} style={{ padding: '7px 12px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: '1px solid var(--card-border)', background: 'var(--bg-primary)', color: '#60a5fa', display: 'inline-flex', alignItems: 'center', gap: '5px' }}><Droplet size={13} /> Add Base</button>
      </div>
    </div>
  );
};

export default PhScale;
