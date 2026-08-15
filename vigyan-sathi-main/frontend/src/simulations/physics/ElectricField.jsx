import React, { useRef, useState } from 'react';
import InteractiveCanvas from '../engines/InteractiveCanvas';
import { Plus, Minus, Trash2, Play, Target } from 'lucide-react';

export const controls = [];

const K = 1400;      // field constant (visual)
const GRID = 40;

const ElectricField = ({ running, resetKey, height }) => {
  const sim = useRef(null);
  const [ui, setUi] = useState({ n: 2, status: '' });
  const [, force] = useState(0);

  const fieldAt = (charges, x, y) => {
    let ex = 0, ey = 0;
    for (const c of charges) {
      const dx = x - c.x, dy = y - c.y;
      const d2 = Math.max(dx * dx + dy * dy, 120);
      const d = Math.sqrt(d2);
      const e = (K * c.q) / d2;
      ex += (e * dx) / d; ey += (e * dy) / d;
    }
    return [ex, ey];
  };

  const onInit = (env) => {
    const s = {
      charges: [
        { x: env.W * 0.35, y: env.H * 0.5, q: 1 },
        { x: env.W * 0.65, y: env.H * 0.5, q: -1 },
      ],
      drag: -1,
      test: null,
      goal: { x: env.W * 0.85, y: env.H * 0.3, r: 20 },
    };
    sim.current = s;
    setUi({ n: 2, status: '' });
    return s;
  };

  const onFrame = (s, env) => {
    const t = s.test;
    if (!t || !t.active) return;
    const [ex, ey] = fieldAt(s.charges, t.x, t.y);
    t.vx += ex * 0.12; t.vy += ey * 0.12;
    t.vx *= 0.99; t.vy *= 0.99;
    t.x += t.vx * env.dt * 6; t.y += t.vy * env.dt * 6;
    t.trail.push({ x: t.x, y: t.y });
    if (t.trail.length > 220) t.trail.shift();
    if (Math.hypot(t.x - s.goal.x, t.y - s.goal.y) < s.goal.r + 4) {
      t.active = false; s.goal.hit = true;
      setUi((u) => ({ ...u, status: 'Test charge reached the goal' }));
    } else if (t.x < -20 || t.x > env.W + 20 || t.y < -20 || t.y > env.H + 20) {
      t.active = false;
      setUi((u) => ({ ...u, status: 'Flew off, reposition the charges and retry.' }));
    }
  };

  const onDraw = (ctx, s, env) => {
    const { W, H } = env;
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);

    // field vector grid
    for (let x = GRID / 2; x < W - 40; x += GRID) {
      for (let y = GRID / 2; y < H; y += GRID) {
        const [ex, ey] = fieldAt(s.charges, x, y);
        const mag = Math.hypot(ex, ey);
        if (mag < 0.02) continue;
        const ang = Math.atan2(ey, ex);
        const len = Math.min(16, 5 + Math.log(1 + mag) * 4);
        const t = Math.min(1, mag / 6);
        ctx.strokeStyle = `rgba(${Math.round(96 + 130 * t)},${Math.round(165 - 120 * t)},${Math.round(250 - 200 * t)},0.75)`;
        ctx.lineWidth = 1.4;
        const x1 = x - Math.cos(ang) * len / 2, y1 = y - Math.sin(ang) * len / 2;
        const x2 = x + Math.cos(ang) * len / 2, y2 = y + Math.sin(ang) * len / 2;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - Math.cos(ang - 0.5) * 4, y2 - Math.sin(ang - 0.5) * 4);
        ctx.lineTo(x2 - Math.cos(ang + 0.5) * 4, y2 - Math.sin(ang + 0.5) * 4);
        ctx.closePath(); ctx.fillStyle = ctx.strokeStyle; ctx.fill();
      }
    }

    // goal
    const g = s.goal;
    ctx.strokeStyle = g.hit ? '#22c55e' : '#34d399'; ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = g.hit ? 'rgba(34,197,94,0.25)' : 'rgba(52,211,153,0.15)';
    ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); ctx.fill();

    // test charge trail + dot
    if (s.test) {
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.beginPath();
      s.test.trail.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(s.test.x, s.test.y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fbbf24'; ctx.stroke();
    }

    // charges
    for (const c of s.charges) {
      const grad = ctx.createRadialGradient(c.x - 4, c.y - 4, 2, c.x, c.y, 16);
      if (c.q > 0) { grad.addColorStop(0, '#f87171'); grad.addColorStop(1, '#dc2626'); }
      else { grad.addColorStop(0, '#60a5fa'); grad.addColorStop(1, '#2563eb'); }
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(c.x, c.y, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(c.q > 0 ? '+' : '−', c.x, c.y + 1);
    }
    ctx.textBaseline = 'alphabetic';
  };

  const onPointer = (type, pt, s) => {
    if (type === 'down') {
      for (let i = 0; i < s.charges.length; i++) {
        if (Math.hypot(pt.x - s.charges[i].x, pt.y - s.charges[i].y) < 18) { s.drag = i; return true; }
      }
      return false;
    }
    if (type === 'move' && s.drag >= 0) { s.charges[s.drag].x = pt.x; s.charges[s.drag].y = pt.y; return false; }
    if (type === 'up') { s.drag = -1; return false; }
    return false;
  };

  const addCharge = (q) => { const s = sim.current; if (!s) return; s.charges.push({ x: 60 + Math.random() * 80, y: 60 + Math.random() * 80, q }); setUi((u) => ({ ...u, n: s.charges.length })); };
  const clearCharges = () => { const s = sim.current; if (!s) return; s.charges = []; s.test = null; setUi({ n: 0, status: '' }); };
  const launchTest = () => {
    const s = sim.current; if (!s) return;
    s.goal.hit = false;
    s.test = { x: 30, y: s.goal ? (sim.current.charges[0]?.y ?? 100) : 100, vx: 0, vy: 0, trail: [], active: true };
    s.test.y = 40 + Math.random() * 40;
    setUi((u) => ({ ...u, status: 'Test charge released…' }));
  };

  const btn = (color) => ({ padding: '5px 10px', borderRadius: '8px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: '1px solid var(--card-border)', background: 'var(--bg-primary)', color, display: 'inline-flex', alignItems: 'center', gap: '4px' });

  return (
    <div style={{ position: 'relative' }}>
      <InteractiveCanvas onInit={onInit} onFrame={onFrame} onDraw={onDraw} onPointer={onPointer}
        running={running} resetKey={resetKey} height={height} cursor="grab" />

      <div style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(2,6,23,0.62)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: '10px', padding: '7px 11px', color: '#e2e8f0', fontSize: '0.72rem', backdropFilter: 'blur(6px)' }}>
        Drag charges · {ui.n} placed
      </div>
      <div style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(2,6,23,0.62)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: '10px', padding: '7px 11px', color: '#fff', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', maxWidth: '60%', backdropFilter: 'blur(6px)' }}>
        <Target size={13} /> {ui.status || 'Mission: steer the test charge to the goal'}
      </div>

      <div style={{ position: 'absolute', bottom: 10, left: 10, right: 10, display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        <button onClick={() => addCharge(1)} style={btn('#f87171')}><Plus size={11} /> Charge</button>
        <button onClick={() => addCharge(-1)} style={btn('#60a5fa')}><Minus size={11} /> Charge</button>
        <button onClick={clearCharges} style={btn('var(--text-secondary)')}><Trash2 size={11} /> Clear</button>
        <div style={{ flex: 1 }} />
        <button onClick={launchTest} className="btn-primary" style={{ padding: '6px 12px', fontSize: '0.76rem' }}><Play size={12} /> Launch test charge</button>
      </div>
    </div>
  );
};

export default ElectricField;
