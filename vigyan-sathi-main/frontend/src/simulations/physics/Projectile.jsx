import React, { useRef, useState } from 'react';
import InteractiveCanvas from '../engines/InteractiveCanvas';
import { Rocket, Target, Wind } from 'lucide-react';

// No slider panel, this sim is driven by dragging the cannon.
export const controls = [];

const GRAVITY = { Earth: 9.8, Moon: 1.6, Jupiter: 24.8 };
const K = 4;          // pixels per metre
const TIME_SCALE = 1.35;

const Projectile = ({ running, resetKey, height }) => {
  const sim = useRef(null);
  const [ui, setUi] = useState({ angle: 45, speed: 28, result: null, mission: '', hit: false });
  const gravityRef = useRef('Earth');
  const airRef = useRef(false);
  const [, force] = useState(0);

  const newTarget = (env) => {
    const W = env ? env.W : 700;
    return { x: W * (0.5 + Math.random() * 0.32), hit: false };
  };

  const onInit = (env) => {
    const ground = env.H - 34;
    const s = {
      x0: 62, y0: ground, ground,
      angle: 45, speed: 28,
      ball: { x: 62, y: ground, vx: 0, vy: 0, flying: false },
      trail: [], apexY: ground, t: 0,
      aim: null, target: newTarget(env), landed: null,
    };
    sim.current = s;
    setUi({ angle: 45, speed: 28, result: null, mission: '', hit: false });
    return s;
  };

  const launch = () => {
    const s = sim.current; if (!s) return;
    const v = s.speed * K * TIME_SCALE;
    const rad = (s.angle * Math.PI) / 180;
    s.ball = { x: s.x0, y: s.y0, vx: v * Math.cos(rad), vy: -v * Math.sin(rad), flying: true };
    s.trail = []; s.apexY = s.y0; s.t = 0; s.landed = null;
    setUi((u) => ({ ...u, result: null, mission: '', hit: false }));
  };

  const onFrame = (s, env) => {
    if (!s.ball.flying) return;
    const g = GRAVITY[gravityRef.current] * K * TIME_SCALE * TIME_SCALE;
    const dt = env.dt;
    if (airRef.current) {
      const drag = 0.0016;
      const sp = Math.hypot(s.ball.vx, s.ball.vy);
      s.ball.vx -= s.ball.vx * sp * drag * dt;
      s.ball.vy -= s.ball.vy * sp * drag * dt;
    }
    s.ball.vy += g * dt;
    s.ball.x += s.ball.vx * dt;
    s.ball.y += s.ball.vy * dt;
    s.t += dt * TIME_SCALE;
    s.trail.push({ x: s.ball.x, y: s.ball.y });
    if (s.trail.length > 600) s.trail.shift();
    if (s.ball.y < s.apexY) s.apexY = s.ball.y;

    if (s.ball.y >= s.ground) {
      s.ball.y = s.ground; s.ball.flying = false;
      const range = (s.ball.x - s.x0) / K;
      const apex = (s.y0 - s.apexY) / K;
      const dist = Math.abs(s.ball.x - s.target.x);
      const hit = dist < 22;
      s.target.hit = hit;
      setUi((u) => ({
        ...u,
        result: { range: range.toFixed(1), apex: apex.toFixed(1), time: s.t.toFixed(2) },
        mission: hit ? 'Bullseye. Target hit.' : `Landed ${(dist / K).toFixed(1)} m ${s.ball.x > s.target.x ? 'past' : 'short of'} the target.`,
        hit,
      }));
    }
  };

  const onDraw = (ctx, s, env) => {
    const { W, H } = env;
    // sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0b1220'); sky.addColorStop(1, '#0e1a2f');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    // ground
    ctx.fillStyle = '#14532d'; ctx.fillRect(0, s.ground, W, H - s.ground);
    ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, s.ground); ctx.lineTo(W, s.ground); ctx.stroke();

    // distance ticks
    ctx.fillStyle = 'rgba(148,163,184,0.5)'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
    for (let m = 20; m * K + s.x0 < W; m += 20) {
      const x = s.x0 + m * K;
      ctx.fillRect(x, s.ground, 1, 6);
      ctx.fillText(`${m}m`, x, s.ground + 18);
    }

    // target
    const t = s.target;
    ctx.save();
    ctx.translate(t.x, s.ground);
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
    ctx.fillStyle = t.hit ? '#22c55e' : '#dc2626';
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(22, -28); ctx.lineTo(0, -22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = t.hit ? 'rgba(34,197,94,0.25)' : 'rgba(220,38,38,0.22)';
    ctx.beginPath(); ctx.arc(0, 0, 22, Math.PI, 0); ctx.fill();
    ctx.restore();

    // trajectory trail
    if (s.trail.length > 1) {
      ctx.strokeStyle = 'rgba(245,158,11,0.9)'; ctx.lineWidth = 2.5; ctx.beginPath();
      s.trail.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    }

    // aim preview (dashed predicted arc while dragging)
    if (s.aim) {
      const v = s.speed * K * TIME_SCALE;
      const rad = (s.angle * Math.PI) / 180;
      let px = s.x0, py = s.y0, vx = v * Math.cos(rad), vy = -v * Math.sin(rad);
      const g = GRAVITY[gravityRef.current] * K * TIME_SCALE * TIME_SCALE;
      ctx.strokeStyle = 'rgba(96,165,250,0.7)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(px, py);
      for (let i = 0; i < 200; i++) {
        vy += g * 0.02; px += vx * 0.02; py += vy * 0.02;
        ctx.lineTo(px, py);
        if (py > s.ground) break;
      }
      ctx.stroke(); ctx.setLineDash([]);
    }

    // cannon
    const rad = (s.angle * Math.PI) / 180;
    ctx.save();
    ctx.translate(s.x0, s.y0);
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.arc(0, 0, 14, Math.PI, 0); ctx.fill();
    ctx.rotate(-rad);
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, -6, 34, 12);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(30, -6, 6, 12);
    ctx.restore();

    // ball + velocity vectors
    const b = s.ball;
    if (b.flying) {
      // velocity components
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + b.vx * 0.12, b.y); ctx.stroke();
      ctx.strokeStyle = '#f472b6';
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, b.y + b.vy * 0.12); ctx.stroke();
    }
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.arc(b.x, b.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
  };

  const onPointer = (type, pt, s) => {
    if (s.ball.flying) return false;
    if (type === 'down') {
      s.aim = pt; updateAim(s, pt); return true;
    }
    if (type === 'move' && s.aim) { s.aim = pt; updateAim(s, pt); return false; }
    if (type === 'up' && s.aim) { s.aim = null; launch(); return false; }
    return false;
  };

  const updateAim = (s, pt) => {
    const dx = pt.x - s.x0, dy = s.y0 - pt.y;
    let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    angle = Math.max(2, Math.min(88, angle));
    const dist = Math.hypot(dx, dy);
    const speed = Math.max(8, Math.min(45, dist / (K * 1.4)));
    s.angle = angle; s.speed = speed;
    setUi((u) => ({ ...u, angle: Math.round(angle), speed: Math.round(speed) }));
  };

  const setGravity = (name) => { gravityRef.current = name; force((n) => n + 1); };
  const toggleAir = () => { airRef.current = !airRef.current; force((n) => n + 1); };
  const resetTarget = () => { if (sim.current) { sim.current.target = newTarget({ W: sim.current.ground ? 700 : 700 }); force((n) => n + 1); } };

  const chip = (active) => ({
    padding: '5px 10px', borderRadius: '8px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer',
    fontFamily: 'inherit', border: `1px solid ${active ? 'var(--accent-blue)' : 'var(--card-border)'}`,
    background: active ? 'rgba(37,99,235,0.14)' : 'var(--bg-primary)', color: active ? 'var(--accent-blue)' : 'var(--text-secondary)',
  });

  return (
    <div style={{ position: 'relative' }}>
      <InteractiveCanvas
        onInit={onInit} onFrame={onFrame} onDraw={onDraw} onPointer={onPointer}
        running={running} resetKey={resetKey} height={height} cursor="crosshair"
      />

      {/* Readout panel */}
      <div style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(2,6,23,0.62)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: '12px', padding: '10px 12px', color: '#e2e8f0', fontSize: '0.72rem', backdropFilter: 'blur(6px)', minWidth: '128px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '14px' }}><span>Angle</span><b>{ui.angle}°</b></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '14px' }}><span>Speed</span><b>{ui.speed} m/s</b></div>
        {ui.result && (
          <div style={{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid rgba(148,163,184,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '14px' }}><span>Range</span><b>{ui.result.range} m</b></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '14px' }}><span>Max height</span><b>{ui.result.apex} m</b></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '14px' }}><span>Time</span><b>{ui.result.time} s</b></div>
          </div>
        )}
      </div>

      {/* Mission chip */}
      <div style={{ position: 'absolute', top: 10, right: 10, background: ui.hit ? 'rgba(34,197,94,0.9)' : 'rgba(2,6,23,0.62)', border: `1px solid ${ui.hit ? '#22c55e' : 'rgba(148,163,184,0.25)'}`, borderRadius: '10px', padding: '7px 11px', color: '#fff', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', maxWidth: '60%', backdropFilter: 'blur(6px)' }}>
        <Target size={13} /> {ui.mission || 'Mission: hit the target'}
      </div>

      {/* Control bar */}
      <div style={{ position: 'absolute', bottom: 10, left: 10, right: 10, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
        {Object.keys(GRAVITY).map((g) => (
          <button key={g} onClick={() => setGravity(g)} style={chip(gravityRef.current === g)}>{g}</button>
        ))}
        <button onClick={toggleAir} style={chip(airRef.current)}><Wind size={11} style={{ verticalAlign: '-1px' }} /> Air</button>
        <div style={{ flex: 1 }} />
        <button onClick={resetTarget} style={{ ...chip(false), color: 'var(--text-secondary)' }}>New target</button>
        <button onClick={launch} className="btn-primary" style={{ padding: '7px 14px', fontSize: '0.78rem' }}><Rocket size={13} /> Fire</button>
      </div>

      <div style={{ position: 'absolute', bottom: 44, left: 12, color: 'rgba(226,232,240,0.75)', fontSize: '0.68rem', pointerEvents: 'none' }}>
        Drag from the cannon to aim &amp; set power, release to fire.
      </div>
    </div>
  );
};

export default Projectile;
