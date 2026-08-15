import React, { useRef, useState } from 'react';
import InteractiveCanvas from '../engines/InteractiveCanvas';
import { Flame, Snowflake, Target, MoveVertical } from 'lucide-react';

export const controls = [];

const N = 46;

const BoylesLaw = ({ running, resetKey, height }) => {
  const sim = useRef(null);
  const [ui, setUi] = useState({ P: 0, V: 0, T: 300, target: 0 });
  const [, force] = useState(0);

  const geom = (env, s) => {
    const cw = Math.min(env.W * 0.42, 200);
    const cx = env.W * 0.36;
    const left = cx - cw / 2, right = cx + cw / 2;
    const bottom = env.H - 22, topLimit = 30;
    return { cw, left, right, bottom, topLimit };
  };

  const onInit = (env) => {
    const bottom = env.H - 22;
    const pistonY = env.H * 0.42;
    const parts = Array.from({ length: N }, () => ({
      x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 2.4, vy: (Math.random() - 0.5) * 2.4,
    }));
    const s = { pistonY, T: 300, parts, drag: false, target: 1.4 + Math.random() * 0.8 };
    sim.current = s;
    setUi({ P: 0, V: 0, T: 300, target: +s.target.toFixed(2) });
    return s;
  };

  const onFrame = (s, env) => {
    const g = geom(env, s);
    const gasH = g.bottom - s.pistonY;
    const speed = 1.2 * Math.sqrt(s.T / 300);
    s.parts.forEach((p) => {
      // p.x, p.y are fractions of gas box
      p.x += p.vx * env.dt * speed; p.y += p.vy * env.dt * speed;
      if (p.x < 0) { p.x = 0; p.vx = Math.abs(p.vx); }
      if (p.x > 1) { p.x = 1; p.vx = -Math.abs(p.vx); }
      if (p.y < 0) { p.y = 0; p.vy = Math.abs(p.vy); }
      if (p.y > 1) { p.y = 1; p.vy = -Math.abs(p.vy); }
    });
    // readouts
    const V = gasH;
    const P = (N * s.T) / Math.max(V, 1) / 40; // arbitrary units
    if (!s._acc || s._acc > 6) { setUi({ P: +P.toFixed(2), V: +(V / 100).toFixed(2), T: Math.round(s.T), target: +s.target.toFixed(2) }); s._acc = 0; }
    s._acc = (s._acc || 0) + 1;
  };

  const onDraw = (ctx, s, env) => {
    const { W, H } = env;
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);
    const g = geom(env, s);

    // flame / ice under cylinder
    const heat = (s.T - 100) / 400;
    ctx.fillStyle = s.T > 300 ? `rgba(249,115,22,${0.25 + heat * 0.5})` : `rgba(56,189,248,${0.2 + (1 - heat) * 0.3})`;
    ctx.fillRect(g.left, g.bottom + 2, g.cw, 14);

    // cylinder walls
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(g.left, g.topLimit); ctx.lineTo(g.left, g.bottom);
    ctx.lineTo(g.right, g.bottom); ctx.lineTo(g.right, g.topLimit);
    ctx.stroke();

    // gas particles
    const gasH = g.bottom - s.pistonY;
    ctx.fillStyle = '#38bdf8';
    s.parts.forEach((p) => {
      const px = g.left + 6 + p.x * (g.cw - 12);
      const py = s.pistonY + 6 + p.y * (gasH - 12);
      ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill();
    });

    // piston
    ctx.fillStyle = '#475569'; ctx.fillRect(g.left - 4, s.pistonY - 10, g.cw + 8, 12);
    ctx.fillStyle = '#64748b'; ctx.fillRect(g.left + g.cw / 2 - 5, s.pistonY - 34, 10, 24);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(g.left + g.cw / 2 - 16, s.pistonY - 40, 32, 8);

    // pressure gauge (right)
    const gx = W - 90, gy = H / 2;
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(gx, gy, 40, Math.PI, 0); ctx.stroke();
    const P = (N * s.T) / Math.max(gasH, 1) / 40;
    const frac = Math.max(0, Math.min(1, P / 4));
    const ang = Math.PI + frac * Math.PI;
    ctx.strokeStyle = frac > 0.75 ? '#dc2626' : '#22c55e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 34 * Math.cos(ang), gy + 34 * Math.sin(ang)); ctx.stroke();
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('Pressure', gx, gy + 20);
  };

  const onPointer = (type, pt, s, env) => {
    const g = geom(env, s);
    if (type === 'down') {
      if (pt.x > g.left - 10 && pt.x < g.right + 10 && Math.abs(pt.y - s.pistonY) < 26) { s.drag = true; return true; }
      return false;
    }
    if (type === 'move' && s.drag) {
      s.pistonY = Math.max(g.topLimit + 20, Math.min(g.bottom - 30, pt.y));
      return false;
    }
    if (type === 'up') { s.drag = false; return false; }
    return false;
  };

  const setT = (d) => { const s = sim.current; if (!s) return; s.T = Math.max(100, Math.min(500, s.T + d)); force((x) => x + 1); };

  const hit = ui.P > 0 && Math.abs(ui.P - ui.target) < 0.15;

  return (
    <div style={{ position: 'relative' }}>
      <InteractiveCanvas onInit={onInit} onFrame={onFrame} onDraw={onDraw} onPointer={onPointer}
        running={running} resetKey={resetKey} height={height} cursor="ns-resize" />

      <div style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(2,6,23,0.62)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: '12px', padding: '10px 12px', color: '#e2e8f0', fontSize: '0.72rem', backdropFilter: 'blur(6px)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '18px' }}><span>Pressure</span><b>{ui.P}</b></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '18px' }}><span>Volume</span><b>{ui.V}</b></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '18px' }}><span>Temp</span><b>{ui.T} K</b></div>
      </div>

      <div style={{ position: 'absolute', top: 10, right: 10, background: hit ? 'rgba(34,197,94,0.9)' : 'rgba(2,6,23,0.62)', border: `1px solid ${hit ? '#22c55e' : 'rgba(148,163,184,0.25)'}`, borderRadius: '10px', padding: '7px 11px', color: '#fff', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', backdropFilter: 'blur(6px)' }}>
        <Target size={13} /> {hit ? 'Target pressure reached!' : `Mission: reach P ≈ ${ui.target}`}
      </div>

      <div style={{ position: 'absolute', bottom: 10, left: 10, right: 10, display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ color: 'rgba(226,232,240,0.75)', fontSize: '0.68rem', display: 'flex', alignItems: 'center', gap: '5px' }}><MoveVertical size={12} /> Drag the piston to change volume.</span>
        <div style={{ flex: 1 }} />
        <button onClick={() => setT(-40)} style={{ padding: '6px 10px', borderRadius: '8px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: '1px solid var(--card-border)', background: 'var(--bg-primary)', color: '#38bdf8', display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Snowflake size={12} /> Cool</button>
        <button onClick={() => setT(40)} style={{ padding: '6px 10px', borderRadius: '8px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: '1px solid var(--card-border)', background: 'var(--bg-primary)', color: '#f97316', display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Flame size={12} /> Heat</button>
      </div>
    </div>
  );
};

export default BoylesLaw;
