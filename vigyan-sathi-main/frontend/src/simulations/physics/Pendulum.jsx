import React, { useRef, useState } from 'react';
import InteractiveCanvas from '../engines/InteractiveCanvas';
import { Hand, Timer } from 'lucide-react';

export const controls = [];

const G = 900;                 // px/s², tuned for a natural-looking swing
const TARGET_PERIOD = 2.0;     // mission: tune length to this period

const Pendulum = ({ running, resetKey, height }) => {
  const sim = useRef(null);
  const [ui, setUi] = useState({ angle: 35, period: 0, matched: false });
  const airRef = useRef(false);
  const [, force] = useState(0);

  const periodOf = (L) => 2 * Math.PI * Math.sqrt(L / G);

  const onInit = (env) => {
    const pivot = { x: env.W / 2, y: 40 };
    const L = Math.min(210, env.H - 110);
    const theta0 = (35 * Math.PI) / 180;
    const s = { pivot, L, theta: theta0, omega: 0, theta0, dragging: false, bob: { x: 0, y: 0 } };
    sim.current = s;
    setUi({ angle: 35, period: +periodOf(L).toFixed(2), matched: false });
    return s;
  };

  const bobPos = (s) => ({ x: s.pivot.x + s.L * Math.sin(s.theta), y: s.pivot.y + s.L * Math.cos(s.theta) });

  const onFrame = (s) => {
    if (s.dragging) return;
    const dt = 0.016;
    const alpha = -(G / s.L) * Math.sin(s.theta) - (airRef.current ? 0.8 : 0.06) * s.omega;
    s.omega += alpha * dt;
    s.theta += s.omega * dt;
  };

  const onDraw = (ctx, s, env) => {
    const { W, H } = env;
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);
    const b = bobPos(s); s.bob = b;

    // ceiling
    ctx.fillStyle = '#1e293b'; ctx.fillRect(s.pivot.x - 40, 24, 80, 8);
    // equilibrium guide
    ctx.strokeStyle = 'rgba(148,163,184,0.2)'; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(s.pivot.x, s.pivot.y); ctx.lineTo(s.pivot.x, s.pivot.y + s.L + 20); ctx.stroke();
    ctx.setLineDash([]);

    // rod + bob
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(s.pivot.x, s.pivot.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.arc(s.pivot.x, s.pivot.y, 5, 0, Math.PI * 2); ctx.fill();
    const grad = ctx.createRadialGradient(b.x - 5, b.y - 5, 2, b.x, b.y, 20);
    grad.addColorStop(0, '#60a5fa'); grad.addColorStop(1, '#2563eb');
    ctx.fillStyle = s.dragging ? '#f59e0b' : grad;
    ctx.beginPath(); ctx.arc(b.x, b.y, 18, 0, Math.PI * 2); ctx.fill();

    // energy bars
    const maxE = G * s.L * (1 - Math.cos(Math.abs(s.theta0) || 0.001));
    const pe = G * s.L * (1 - Math.cos(s.theta));
    const ke = Math.max(0, 0.5 * (s.L * s.omega) ** 2);
    const total = Math.max(maxE, pe + ke, 1);
    const barH = Math.min(150, H - 90), barY = 50, bx = W - 70;
    const drawBar = (x, frac, color, label) => {
      ctx.fillStyle = 'rgba(148,163,184,0.15)'; ctx.fillRect(x, barY, 18, barH);
      const h = barH * Math.max(0, Math.min(1, frac));
      ctx.fillStyle = color; ctx.fillRect(x, barY + barH - h, 18, h);
      ctx.fillStyle = '#cbd5e1'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(label, x + 9, barY + barH + 14);
    };
    drawBar(bx, ke / total, '#38bdf8', 'KE');
    drawBar(bx + 30, pe / total, '#f59e0b', 'PE');
    ctx.fillStyle = 'rgba(226,232,240,0.75)'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('Energy', W - 22, 44);
  };

  const onPointer = (type, pt, s) => {
    const b = s.bob;
    if (type === 'down') {
      if (Math.hypot(pt.x - b.x, pt.y - b.y) < 28) { s.dragging = true; return true; }
      return false;
    }
    if (type === 'move' && s.dragging) {
      const dx = pt.x - s.pivot.x, dy = pt.y - s.pivot.y;
      s.theta = Math.atan2(dx, dy);
      s.L = Math.max(70, Math.min(260, Math.hypot(dx, dy)));
      s.omega = 0; s.theta0 = s.theta;
      const T = periodOf(s.L);
      setUi({ angle: Math.round((s.theta * 180) / Math.PI), period: +T.toFixed(2), matched: Math.abs(T - TARGET_PERIOD) < 0.08 });
      return false;
    }
    if (type === 'up') { s.dragging = false; return false; }
    return false;
  };

  const toggleAir = () => { airRef.current = !airRef.current; force((n) => n + 1); };

  return (
    <div style={{ position: 'relative' }}>
      <InteractiveCanvas onInit={onInit} onFrame={onFrame} onDraw={onDraw} onPointer={onPointer}
        running={running} resetKey={resetKey} height={height} cursor="grab" />

      <div style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(2,6,23,0.62)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: '12px', padding: '10px 12px', color: '#e2e8f0', fontSize: '0.72rem', backdropFilter: 'blur(6px)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}><span>Amplitude</span><b>{Math.abs(ui.angle)}°</b></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}><span>Period T</span><b>{ui.period}s</b></div>
      </div>

      <div style={{ position: 'absolute', top: 10, right: 10, background: ui.matched ? 'rgba(34,197,94,0.9)' : 'rgba(2,6,23,0.62)', border: `1px solid ${ui.matched ? '#22c55e' : 'rgba(148,163,184,0.25)'}`, borderRadius: '10px', padding: '7px 11px', color: '#fff', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', maxWidth: '62%', backdropFilter: 'blur(6px)' }}>
        <Timer size={13} /> {ui.matched ? `Nailed it, T = ${TARGET_PERIOD}s!` : `Mission: tune length to T = ${TARGET_PERIOD}s`}
      </div>

      <div style={{ position: 'absolute', bottom: 10, left: 10, right: 10, display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ color: 'rgba(226,232,240,0.75)', fontSize: '0.68rem', display: 'flex', alignItems: 'center', gap: '5px' }}><Hand size={12} /> Drag the bob to swing it, length changes the period, amplitude doesn’t.</span>
        <div style={{ flex: 1 }} />
        <button onClick={toggleAir} style={{ padding: '5px 10px', borderRadius: '8px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: `1px solid ${airRef.current ? 'var(--accent-blue)' : 'var(--card-border)'}`, background: airRef.current ? 'rgba(37,99,235,0.14)' : 'var(--bg-primary)', color: airRef.current ? 'var(--accent-blue)' : 'var(--text-secondary)' }}>Damping</button>
      </div>
    </div>
  );
};

export default Pendulum;
