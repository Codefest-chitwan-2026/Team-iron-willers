import React, { useRef, useState, useEffect, useCallback } from 'react';
import InteractiveCanvas from '../engines/InteractiveCanvas';
import {
  Rocket, Target, RotateCcw, Play, Pause, Repeat, LineChart, Gauge, Move3d, Trophy,
} from 'lucide-react';

// This showcase drives itself: no dispatcher slider panel.
export const controls = [];

/* ------------------------------------------------------------------ *
 * Physics model — everything below is exact, closed-form projectile
 * motion in SI units. The animation advances a single clock `t`; the
 * position, velocity, trajectory, telemetry, graphs and results are
 * ALL derived from that same clock and the same launch parameters, so
 * nothing is ever "faked" independently of the physics.
 * ------------------------------------------------------------------ */
const GRAVITY = { Earth: 9.8, Moon: 1.62, Mars: 3.72, Jupiter: 24.79 };

const flightTime = (v0, angDeg, g, h0) => {
  const vy0 = v0 * Math.sin((angDeg * Math.PI) / 180);
  return (vy0 + Math.sqrt(vy0 * vy0 + 2 * g * h0)) / g;
};
const solve = (v0, angDeg, g, h0) => {
  const rad = (angDeg * Math.PI) / 180;
  const vx = v0 * Math.cos(rad);
  const vy0 = v0 * Math.sin(rad);
  const T = flightTime(v0, angDeg, g, h0);
  const tApex = Math.max(0, vy0 / g);
  const apex = h0 + (vy0 * vy0) / (2 * g);
  const range = vx * T;
  const vyImpact = vy0 - g * T;
  const vImpact = Math.hypot(vx, vyImpact);
  return { vx, vy0, T, tApex, apex, range, vyImpact, vImpact };
};
// state at a given time t (0..T), all from the same equations
const stateAt = (t, v0, angDeg, g, h0) => {
  const rad = (angDeg * Math.PI) / 180;
  const vx = v0 * Math.cos(rad);
  const vy0 = v0 * Math.sin(rad);
  const x = vx * t;
  const y = h0 + vy0 * t - 0.5 * g * t * t;
  const vy = vy0 - g * t;
  return { x, y, vx, vy, v: Math.hypot(vx, vy), dir: (Math.atan2(vy, vx) * 180) / Math.PI };
};

const fmt = (n, d = 1) => (Number.isFinite(n) ? n.toFixed(d) : '—');

/* --- tiny inline SVG graph (no external chart dep) ---------------- */
const MiniGraph = ({ data, xKey, series, width = 250, height = 96, xlabel, }) => {
  if (!data || data.length < 2) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'var(--text-muted)', fontSize: '0.7rem', border: '1px dashed var(--card-border)', borderRadius: 10 }}>
        Launch to record data
      </div>
    );
  }
  const xs = data.map((d) => d[xKey]);
  const xMin = Math.min(...xs), xMax = Math.max(...xs) || 1;
  const allY = series.flatMap((s) => data.map((d) => d[s.key]));
  const yMin = Math.min(0, ...allY), yMax = Math.max(...allY) || 1;
  const pad = 6;
  const px = (x) => pad + ((x - xMin) / (xMax - xMin || 1)) * (width - 2 * pad);
  const py = (y) => height - pad - ((y - yMin) / (yMax - yMin || 1)) * (height - 2 * pad);
  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ display: 'block' }}>
      <rect x="0" y="0" width={width} height={height} fill="#0b1220" rx="10" />
      <line x1={pad} y1={py(0)} x2={width - pad} y2={py(0)} stroke="rgba(148,163,184,0.35)" strokeWidth="1" />
      {series.map((s) => (
        <polyline key={s.key} fill="none" stroke={s.color} strokeWidth="1.8"
          points={data.map((d) => `${px(d[xKey])},${py(d[s.key])}`).join(' ')} />
      ))}
      {series.map((s, i) => (
        <text key={s.key} x={pad + 2} y={12 + i * 12} fill={s.color} fontSize="9" fontWeight="700">{s.label}</text>
      ))}
      {xlabel && <text x={width - pad} y={height - 2} fill="rgba(148,163,184,0.8)" fontSize="8" textAnchor="end">{xlabel}</text>}
    </svg>
  );
};

const Projectile = ({ running, resetKey, height }) => {
  const lab = useRef(null);

  const [v0, setV0] = useState(28);
  const [angle, setAngle] = useState(45);
  const [h0, setH0] = useState(0);
  const [env, setEnv] = useState('Earth');
  const [speed, setSpeed] = useState(1);
  const [showVectors, setShowVectors] = useState(true);
  const [showGhosts, setShowGhosts] = useState(true);
  const [showGraphs, setShowGraphs] = useState(false);
  const [challenge, setChallenge] = useState(false);

  const [playing, setPlaying] = useState(false);   // is a launched projectile animating?
  const [flying, setFlying] = useState(false);
  const [tele, setTele] = useState(null);
  const [results, setResults] = useState(null);
  const [graph, setGraph] = useState([]);
  const [mission, setMission] = useState({ attempts: 0, status: '', win: false });

  const g = GRAVITY[env];

  // keep a params snapshot on the ref for the render loop
  const paramsRef = useRef({ v0, angle, h0, g });
  paramsRef.current = { v0, angle, h0, g };

  const newTargetDist = () => 12 + Math.random() * 30; // metres

  const makeState = () => ({
    t: 0, flying: false, samples: [], ghosts: [], landed: null,
    targetDist: newTargetDist(),
    scale: 4, originX: 60, originY: 0,   // world->px, filled at fit time
  });

  // Fit the world so the whole predicted arc + target are visible.
  const fitView = (s, env) => {
    const { v0, angle, h0, g } = paramsRef.current;
    const r = solve(v0, angle, g, h0);
    const worldW = Math.max(r.range, s.targetDist) * 1.15 + 4;
    const worldH = Math.max(r.apex, h0, 2) * 1.25 + 2;
    const W = env.W, H = env.H;
    const padL = 54, padR = 20, padTop = 20, padBottom = 40;
    const sx = (W - padL - padR) / worldW;
    const sy = (H - padTop - padBottom) / worldH;
    s.scale = Math.max(1.2, Math.min(sx, sy));
    s.originX = padL;
    s.originY = H - padBottom;
  };

  const onInit = (cEnv) => {
    const s = makeState();
    fitView(s, cEnv);
    lab.current = s;
    return s;
  };

  // reset React-side UI whenever the dispatcher bumps resetKey
  useEffect(() => {
    setPlaying(false); setFlying(false); setTele(null); setResults(null); setGraph([]);
    setMission({ attempts: 0, status: '', win: false });
  }, [resetKey]);

  const launch = useCallback(() => {
    const s = lab.current; if (!s) return;
    fitView(s, { W: s._W || 700, H: s._H || 360 });
    if (showGhosts && s.landed && s.samples.length > 1) {
      s.ghosts.push(s.samples.map((p) => ({ x: p.x, y: p.y })));
      if (s.ghosts.length > 4) s.ghosts.shift();
    }
    s.t = 0; s.flying = true; s.landed = null; s.samples = [];
    setFlying(true); setPlaying(true); setResults(null); setGraph([]);
    setMission((m) => ({ ...m, status: '', win: false }));
  }, [showGhosts]);

  const replay = () => launch();
  const togglePlay = () => setPlaying((p) => !p);

  const resetLab = () => {
    const s = lab.current; if (!s) return;
    s.t = 0; s.flying = false; s.landed = null; s.samples = []; s.ghosts = [];
    fitView(s, { W: s._W || 700, H: s._H || 360 });
    setPlaying(false); setFlying(false); setTele(null); setResults(null); setGraph([]);
  };

  const newTarget = () => {
    const s = lab.current; if (!s) return;
    s.targetDist = newTargetDist();
    setMission({ attempts: 0, status: '', win: false });
    fitView(s, { W: s._W || 700, H: s._H || 360 });
  };

  const teleThrottle = useRef(0);

  const onFrame = (s, cEnv) => {
    s._W = cEnv.W; s._H = cEnv.H;
    if (!s.flying || !playing) return;
    const { v0, angle, h0, g } = paramsRef.current;
    const T = flightTime(v0, angle, g, h0);
    s.t += cEnv.dt * speed;
    let landed = false;
    if (s.t >= T) { s.t = T; landed = true; }

    const st = stateAt(s.t, v0, angle, g, h0);
    s.samples.push({ t: s.t, x: st.x, y: Math.max(0, st.y), vx: st.vx, vy: st.vy, v: st.v });
    if (s.samples.length > 2000) s.samples.shift();

    // throttle React updates to ~25 fps
    teleThrottle.current += cEnv.dt;
    if (teleThrottle.current > 0.04 || landed) {
      teleThrottle.current = 0;
      setTele({ t: s.t, ...st });
      setGraph(s.samples.filter((_, i) => i % 2 === 0));
    }

    if (landed) {
      s.flying = false;
      const r = solve(v0, angle, g, h0);
      setFlying(false); setPlaying(false);
      setResults({ apex: r.apex, tApex: r.tApex, T: r.T, range: r.range, vImpact: r.vImpact });
      s.landed = { x: st.x };
      if (challenge) {
        const err = Math.abs(st.x - s.targetDist);
        const win = err < 1.3;
        setMission((m) => {
          const attempts = m.attempts + 1;
          return {
            attempts,
            win,
            status: win
              ? `Direct hit in ${attempts} attempt${attempts > 1 ? 's' : ''}!`
              : `${fmt(err)} m ${st.x > s.targetDist ? 'long' : 'short'} — adjust and fire again.`,
          };
        });
      }
    }
  };

  const drawArrow = (ctx, x, y, dx, dy, color, w = 2.4) => {
    if (Math.hypot(dx, dy) < 3) return;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    const a = Math.atan2(dy, dx), hl = 7;
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - hl * Math.cos(a - 0.4), y + dy - hl * Math.sin(a - 0.4));
    ctx.lineTo(x + dx - hl * Math.cos(a + 0.4), y + dy - hl * Math.sin(a + 0.4));
    ctx.closePath(); ctx.fill();
  };

  const onDraw = (ctx, s, cEnv) => {
    const { W, H } = cEnv;
    const { v0, angle, h0, g } = paramsRef.current;
    const wx = (x) => s.originX + x * s.scale;
    const wy = (y) => s.originY - y * s.scale;

    // sky + ground
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0b1220'); sky.addColorStop(1, '#0e1a2f');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0f2a1a'; ctx.fillRect(0, s.originY, W, H - s.originY);
    ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, s.originY); ctx.lineTo(W, s.originY); ctx.stroke();

    // axes + distance ticks
    ctx.strokeStyle = 'rgba(148,163,184,0.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(s.originX, 12); ctx.lineTo(s.originX, s.originY); ctx.stroke();
    ctx.fillStyle = 'rgba(148,163,184,0.7)'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
    const stepX = s.scale > 8 ? 5 : s.scale > 4 ? 10 : 20;
    for (let m = stepX; wx(m) < W - 4; m += stepX) {
      ctx.strokeStyle = 'rgba(148,163,184,0.12)';
      ctx.beginPath(); ctx.moveTo(wx(m), 12); ctx.lineTo(wx(m), s.originY); ctx.stroke();
      ctx.fillText(`${m}`, wx(m), s.originY + 16);
    }
    ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(148,163,184,0.7)';
    const stepY = 5;
    for (let m = stepY; wy(m) > 12; m += stepY) {
      ctx.strokeStyle = 'rgba(148,163,184,0.10)';
      ctx.beginPath(); ctx.moveTo(s.originX, wy(m)); ctx.lineTo(W, wy(m)); ctx.stroke();
      ctx.fillText(`${m}m`, s.originX - 6, wy(m) + 3);
    }

    // predicted trajectory (dashed) while idle
    if (!s.flying) {
      const r = solve(v0, angle, g, h0);
      ctx.strokeStyle = 'rgba(96,165,250,0.65)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let t = 0; t <= r.T + 0.001; t += r.T / 90) {
        const st = stateAt(t, v0, angle, g, h0);
        const p = [wx(st.x), wy(Math.max(0, st.y))];
        t === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke(); ctx.setLineDash([]);
    }

    // ghost trajectories
    if (showGhosts) {
      s.ghosts.forEach((gpath, i) => {
        ctx.strokeStyle = `rgba(148,163,184,${0.18 + i * 0.06})`; ctx.lineWidth = 1.6;
        ctx.beginPath();
        gpath.forEach((p, k) => { const P = [wx(p.x), wy(p.y)]; k ? ctx.lineTo(P[0], P[1]) : ctx.moveTo(P[0], P[1]); });
        ctx.stroke();
      });
    }

    // active trajectory trail
    if (s.samples.length > 1) {
      ctx.strokeStyle = 'rgba(245,158,11,0.95)'; ctx.lineWidth = 2.6; ctx.beginPath();
      s.samples.forEach((p, i) => { const P = [wx(p.x), wy(p.y)]; i ? ctx.lineTo(P[0], P[1]) : ctx.moveTo(P[0], P[1]); });
      ctx.stroke();
    }

    // target (challenge)
    if (challenge) {
      const tx = wx(s.targetDist);
      ctx.save(); ctx.translate(tx, s.originY);
      const hit = mission.win;
      ctx.fillStyle = hit ? 'rgba(34,197,94,0.9)' : 'rgba(220,38,38,0.9)';
      for (let ri = 16; ri > 0; ri -= 6) {
        ctx.beginPath(); ctx.arc(0, -8, ri, 0, Math.PI * 2);
        ctx.fillStyle = (ri / 6) % 2 ? '#fff' : (hit ? '#22c55e' : '#dc2626'); ctx.fill();
      }
      ctx.fillStyle = 'rgba(226,232,240,0.9)'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`${fmt(s.targetDist)} m`, 0, 20);
      ctx.restore();
    }

    // launch pad + cannon
    const rad = (angle * Math.PI) / 180;
    const bx = wx(0), by = wy(h0);
    if (h0 > 0) { ctx.fillStyle = '#334155'; ctx.fillRect(bx - 10, by, 20, s.originY - by); }
    ctx.save(); ctx.translate(bx, by);
    ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.arc(0, 0, 12, Math.PI, 0); ctx.fill();
    ctx.rotate(-rad);
    ctx.fillStyle = '#64748b'; ctx.fillRect(0, -5, 30, 10);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(26, -5, 6, 10);
    ctx.restore();

    // projectile + vectors
    let px, py, cur;
    if (s.samples.length) {
      const last = s.samples[s.samples.length - 1];
      cur = last; px = wx(last.x); py = wy(last.y);
    } else {
      cur = stateAt(0, v0, angle, g, h0); px = bx; py = by;
    }
    if (showVectors && cur) {
      const k = Math.min(4.2, 90 / (v0 || 1));   // px per (m/s), clamped
      drawArrow(ctx, px, py, cur.vx * k, 0, '#38bdf8');          // vx
      drawArrow(ctx, px, py, 0, -cur.vy * k, '#f472b6');         // vy
      drawArrow(ctx, px, py, cur.vx * k, -cur.vy * k, '#fbbf24', 2.8); // v total
      drawArrow(ctx, px, py + 0, 0, 26, '#ef4444', 2);          // g (down)
      ctx.fillStyle = 'rgba(226,232,240,0.85)'; ctx.font = '9px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('v', px + cur.vx * k + 3, py - cur.vy * k);
      ctx.fillText('g', px + 3, py + 26);
    }
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.stroke();
  };

  // drag from the cannon to aim (bonus direct-manipulation)
  const onPointer = (type, pt, s) => {
    if (s.flying) return false;
    if (type === 'down' || (type === 'move' && s.aiming)) {
      s.aiming = type === 'down' ? true : s.aiming;
      const bx = s.originX, by = s.originY - paramsRef.current.h0 * s.scale;
      const dx = pt.x - bx, dy = by - pt.y;
      let ang = (Math.atan2(dy, dx) * 180) / Math.PI;
      ang = Math.max(5, Math.min(85, ang));
      const sp = Math.max(5, Math.min(45, Math.hypot(dx, dy) / (s.scale * 1.2)));
      setAngle(Math.round(ang)); setV0(Math.round(sp));
      return true;
    }
    if (type === 'up') { s.aiming = false; return false; }
    return false;
  };

  /* --------------------------- UI ---------------------------------- */
  const Slider = ({ label, val, set, min, max, step = 1, unit }) => (
    <div style={{ background: 'var(--bg-primary)', padding: '8px 11px', borderRadius: 11, border: '1px solid var(--card-border)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: 4 }}>
        <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{label}</span>
        <span style={{ color: 'var(--accent-blue)', fontWeight: 800 }}>{val}{unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={val} disabled={flying}
        onChange={(e) => set(Number(e.target.value))} className="custom-slider" style={{ width: '100%' }} />
    </div>
  );
  const chip = (active) => ({
    padding: '6px 11px', borderRadius: 9, fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer',
    fontFamily: 'inherit', border: `1px solid ${active ? 'var(--accent-blue)' : 'var(--card-border)'}`,
    background: active ? 'rgba(37,99,235,0.16)' : 'var(--bg-primary)',
    color: active ? 'var(--accent-blue)' : 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 5,
  });
  const Cell = ({ k, v, c }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: '0.72rem' }}>
      <span style={{ color: 'var(--text-muted)' }}>{k}</span>
      <b style={{ color: c || 'var(--text-primary)' }}>{v}</b>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ position: 'relative' }}>
        <InteractiveCanvas onInit={onInit} onFrame={onFrame} onDraw={onDraw} onPointer={onPointer}
          running={running} resetKey={resetKey} height={height} cursor="crosshair" />

        {/* live telemetry overlay */}
        <div style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(2,6,23,0.66)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: 12, padding: '9px 12px', color: '#e2e8f0', backdropFilter: 'blur(6px)', minWidth: 150 }}>
          <div style={{ fontSize: '0.64rem', color: '#93c5fd', fontWeight: 800, letterSpacing: '0.04em', marginBottom: 4 }}>LIVE TELEMETRY</div>
          <Cell k="t" v={`${fmt(tele?.t, 2)} s`} />
          <Cell k="x" v={`${fmt(tele?.x)} m`} />
          <Cell k="y" v={`${fmt(tele?.y)} m`} />
          <Cell k="vₓ" v={`${fmt(tele?.vx)} m/s`} c="#38bdf8" />
          <Cell k="v_y" v={`${fmt(tele?.vy)} m/s`} c="#f472b6" />
          <Cell k="|v|" v={`${fmt(tele?.v)} m/s`} c="#fbbf24" />
          <Cell k="dir" v={`${fmt(tele?.dir)}°`} />
        </div>

        {/* challenge banner */}
        {challenge && (
          <div style={{ position: 'absolute', top: 10, right: 10, background: mission.win ? 'rgba(34,197,94,0.92)' : 'rgba(2,6,23,0.66)', border: `1px solid ${mission.win ? '#22c55e' : 'rgba(148,163,184,0.25)'}`, borderRadius: 10, padding: '7px 11px', color: '#fff', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, maxWidth: '58%', backdropFilter: 'blur(6px)' }}>
            <Trophy size={13} /> {mission.status || `Hit the target ${fmt(lab.current?.targetDist)} m away`}
          </div>
        )}

        {/* environment pills */}
        <div style={{ position: 'absolute', bottom: 10, left: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {Object.keys(GRAVITY).map((e) => (
            <button key={e} onClick={() => setEnv(e)} style={chip(env === e)} disabled={flying}>{e}</button>
          ))}
          <span style={{ ...chip(false), cursor: 'default', color: 'var(--text-muted)' }}>g = {g} m/s²</span>
        </div>
        <div style={{ position: 'absolute', bottom: 10, right: 12, color: 'rgba(226,232,240,0.72)', fontSize: '0.66rem', pointerEvents: 'none' }}>
          Drag from the launcher to aim · sliders below
        </div>
      </div>

      {/* controls */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
        <Slider label="Initial velocity" val={v0} set={setV0} min={5} max={45} unit=" m/s" />
        <Slider label="Launch angle" val={angle} set={setAngle} min={5} max={85} unit="°" />
        <Slider label="Launch height" val={h0} set={setH0} min={0} max={20} unit=" m" />
        <Slider label="Sim speed" val={speed} set={setSpeed} min={0.25} max={2} step={0.25} unit="×" />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <button onClick={launch} className="btn-primary" style={{ padding: '8px 15px', fontSize: '0.8rem' }} disabled={flying}>
          <Rocket size={14} /> Launch
        </button>
        <button onClick={togglePlay} className="btn-outline" style={{ padding: '8px 13px', fontSize: '0.8rem' }} disabled={!flying}>
          {playing ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Resume</>}
        </button>
        <button onClick={replay} className="btn-outline" style={{ padding: '8px 13px', fontSize: '0.8rem' }}>
          <Repeat size={14} /> Replay
        </button>
        <button onClick={resetLab} className="btn-outline" style={{ padding: '8px 13px', fontSize: '0.8rem' }}>
          <RotateCcw size={14} /> Reset
        </button>
        <div style={{ flex: 1 }} />
        <button onClick={() => setShowVectors((v) => !v)} style={chip(showVectors)}><Move3d size={13} /> Vectors</button>
        <button onClick={() => setShowGhosts((v) => !v)} style={chip(showGhosts)}>Ghosts</button>
        <button onClick={() => setShowGraphs((v) => !v)} style={chip(showGraphs)}><LineChart size={13} /> Graphs</button>
        <button onClick={() => { setChallenge((c) => !c); if (!challenge) newTarget(); }} style={chip(challenge)}><Target size={13} /> Challenge</button>
        {challenge && <button onClick={newTarget} style={chip(false)}>New target</button>}
      </div>

      {/* results */}
      {results && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8, background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 14, padding: 12 }}>
          <div style={{ gridColumn: '1 / -1', fontSize: '0.68rem', color: 'var(--accent-blue)', fontWeight: 800, letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: 6 }}><Gauge size={13} /> FLIGHT RESULTS</div>
          <Cell k="Max height" v={`${fmt(results.apex)} m`} />
          <Cell k="Time to apex" v={`${fmt(results.tApex, 2)} s`} />
          <Cell k="Flight time" v={`${fmt(results.T, 2)} s`} />
          <Cell k="Range" v={`${fmt(results.range)} m`} />
          <Cell k="Impact speed" v={`${fmt(results.vImpact)} m/s`} />
        </div>
      )}

      {/* graphs */}
      {showGraphs && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 14, padding: 10 }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 700, marginBottom: 6 }}>Position vs time</div>
            <MiniGraph data={graph} xKey="t" xlabel="t (s)" series={[{ key: 'x', color: '#38bdf8', label: 'x (m)' }, { key: 'y', color: '#f59e0b', label: 'y (m)' }]} />
          </div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 14, padding: 10 }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 700, marginBottom: 6 }}>Velocity vs time</div>
            <MiniGraph data={graph} xKey="t" xlabel="t (s)" series={[{ key: 'vy', color: '#f472b6', label: 'v_y' }, { key: 'v', color: '#fbbf24', label: '|v|' }]} />
          </div>
        </div>
      )}
    </div>
  );
};

export default Projectile;
