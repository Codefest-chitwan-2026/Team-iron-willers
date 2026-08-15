import React, { useRef, useState, useEffect, useCallback } from 'react';
import InteractiveCanvas from '../engines/InteractiveCanvas';
import {
  Play, Pause, RotateCcw, Timer, Move3d, LineChart, Trophy, Hand,
} from 'lucide-react';

export const controls = [];

const GRAVITY = { Earth: 9.8, Moon: 1.62, Mars: 3.72, Jupiter: 24.79 };
const L_MAX = 3;                    // metres (for pixel fitting)
const TARGET_PERIOD = 2.0;          // challenge

const fmt = (n, d = 2) => (Number.isFinite(n) ? n.toFixed(d) : '—');

const MiniGraph = ({ data, series, width = 250, height = 92, zero = true }) => {
  if (!data || data.length < 2) {
    return <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.7rem', border: '1px dashed var(--card-border)', borderRadius: 10 }}>Release to record data</div>;
  }
  const xs = data.map((d) => d.t);
  const xMin = Math.min(...xs), xMax = Math.max(...xs) || 1;
  const allY = series.flatMap((s) => data.map((d) => d[s.key]));
  const yMin = Math.min(zero ? 0 : Infinity, ...allY), yMax = Math.max(...allY) || 1;
  const pad = 6;
  const px = (x) => pad + ((x - xMin) / (xMax - xMin || 1)) * (width - 2 * pad);
  const py = (y) => height - pad - ((y - yMin) / (yMax - yMin || 1)) * (height - 2 * pad);
  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ display: 'block' }}>
      <rect width={width} height={height} fill="#0b1220" rx="10" />
      <line x1={pad} y1={py(0)} x2={width - pad} y2={py(0)} stroke="rgba(148,163,184,0.35)" />
      {series.map((s) => (
        <polyline key={s.key} fill="none" stroke={s.color} strokeWidth="1.8"
          points={data.map((d) => `${px(d.t)},${py(d[s.key])}`).join(' ')} />
      ))}
      {series.map((s, i) => <text key={s.key} x={pad + 2} y={12 + i * 11} fill={s.color} fontSize="9" fontWeight="700">{s.label}</text>)}
    </svg>
  );
};

const Pendulum = ({ running, resetKey, height }) => {
  const lab = useRef(null);

  const [L, setL] = useState(1.5);
  const [mass, setMass] = useState(2);
  const [angle0, setAngle0] = useState(35);
  const [env, setEnv] = useState('Earth');
  const [damping, setDamping] = useState(0.05);
  const [speed, setSpeed] = useState(1);

  const [showVec, setShowVec] = useState(true);
  const [showGraphs, setShowGraphs] = useState(false);
  const [challenge, setChallenge] = useState(false);

  const [released, setReleased] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [tele, setTele] = useState(null);
  const [results, setResults] = useState({ period: 0, freq: 0, vMax: 0, angMax: 0, hMax: 0 });
  const [graph, setGraph] = useState([]);

  const g = GRAVITY[env];
  const paramsRef = useRef({ L, mass, angle0, g, damping });
  paramsRef.current = { L, mass, angle0, g, damping };

  const smallAngleT = (L, g) => 2 * Math.PI * Math.sqrt(L / g);

  const makeState = (cEnv) => {
    const pivot = { x: cEnv.W / 2, y: 34 };
    const usable = cEnv.H - 90;
    const scale = usable / L_MAX;
    const theta0 = (paramsRef.current.angle0 * Math.PI) / 180;
    return {
      pivot, scale, theta: theta0, omega: 0, t: 0,
      released: false, dragging: false,
      trail: [], samples: [],
      lastCross: null, measuredT: 0, vMax: 0, angMax: Math.abs(paramsRef.current.angle0), hMax: 0,
      bob: { x: 0, y: 0 },
    };
  };

  const onInit = (cEnv) => { const s = makeState(cEnv); lab.current = s; return s; };

  useEffect(() => {
    setReleased(false); setPlaying(false); setTele(null); setGraph([]);
    setResults({ period: +smallAngleT(L, g).toFixed(2), freq: +(1 / smallAngleT(L, g)).toFixed(3), vMax: 0, angMax: angle0, hMax: 0 });
  }, [resetKey]); // eslint-disable-line

  // when idle params change, restage the pendulum at the new release angle/length
  useEffect(() => {
    const s = lab.current; if (!s || s.released) return;
    s.theta = (angle0 * Math.PI) / 180; s.omega = 0; s.trail = [];
    setResults((r) => ({ ...r, period: +smallAngleT(L, g).toFixed(2), freq: +(1 / smallAngleT(L, g)).toFixed(3), angMax: angle0 }));
  }, [L, angle0, g]); // eslint-disable-line

  const bobPos = (s) => {
    const Lp = paramsRef.current.L * s.scale;
    return { x: s.pivot.x + Lp * Math.sin(s.theta), y: s.pivot.y + Lp * Math.cos(s.theta) };
  };

  const release = useCallback(() => {
    const s = lab.current; if (!s) return;
    s.theta = (paramsRef.current.angle0 * Math.PI) / 180; s.omega = 0; s.t = 0;
    s.trail = []; s.samples = []; s.lastCross = null; s.measuredT = 0;
    s.vMax = 0; s.angMax = Math.abs(paramsRef.current.angle0); s.hMax = 0;
    s.released = true;
    setReleased(true); setPlaying(true); setGraph([]);
  }, []);

  const togglePlay = () => setPlaying((p) => !p);

  const resetLab = () => {
    const s = lab.current; if (!s) return;
    s.released = false; s.omega = 0; s.t = 0; s.trail = []; s.samples = [];
    s.theta = (paramsRef.current.angle0 * Math.PI) / 180;
    setReleased(false); setPlaying(false); setTele(null); setGraph([]);
    setResults((r) => ({ ...r, vMax: 0, hMax: 0, angMax: angle0 }));
  };

  const teleThrottle = useRef(0);

  const onFrame = (s, cEnv) => {
    const { L, mass, g, damping } = paramsRef.current;
    if (!s.released || !playing || s.dragging) return;

    // symplectic Euler substeps (stable, energy-preserving for b=0)
    const N = 8;
    const dt = (cEnv.dt * speed) / N;
    for (let i = 0; i < N; i++) {
      const alpha = -(g / L) * Math.sin(s.theta) - damping * s.omega;
      s.omega += alpha * dt;
      const prevTheta = s.theta;
      s.theta += s.omega * dt;
      s.t += dt;
      // period detection: upward zero crossing (negative -> positive)
      if (prevTheta < 0 && s.theta >= 0) {
        if (s.lastCross != null) s.measuredT = s.t - s.lastCross;
        s.lastCross = s.t;
      }
    }

    const b = bobPos(s); s.bob = b;
    s.trail.push({ x: b.x, y: b.y });
    if (s.trail.length > 90) s.trail.shift();

    const v = Math.abs(L * s.omega);
    s.vMax = Math.max(s.vMax, v);
    s.angMax = Math.max(s.angMax, Math.abs((s.theta * 180) / Math.PI));
    const h = L * (1 - Math.cos(s.theta));
    s.hMax = Math.max(s.hMax, L * (1 - Math.cos((s.angMax * Math.PI) / 180)));

    teleThrottle.current += cEnv.dt;
    if (teleThrottle.current > 0.04) {
      teleThrottle.current = 0;
      const ke = 0.5 * mass * v * v;
      const pe = mass * g * h;
      setTele({
        t: s.t, angle: (s.theta * 180) / Math.PI, omega: s.omega, v,
        x: L * Math.sin(s.theta), y: -L * Math.cos(s.theta), ke, pe, E: ke + pe,
      });
      setResults((r) => ({
        ...r,
        period: s.measuredT ? +s.measuredT.toFixed(3) : +smallAngleT(L, g).toFixed(2),
        freq: s.measuredT ? +(1 / s.measuredT).toFixed(3) : +(1 / smallAngleT(L, g)).toFixed(3),
        vMax: +s.vMax.toFixed(2), angMax: +s.angMax.toFixed(1), hMax: +s.hMax.toFixed(3),
      }));
      s.samples.push({ t: s.t, ang: (s.theta * 180) / Math.PI, omega: s.omega, ke, pe, E: ke + pe });
      if (s.samples.length > 240) s.samples.shift();
      setGraph(s.samples.slice());
    }
  };

  const onDraw = (ctx, s, cEnv) => {
    const { W, H } = cEnv;
    const { L, mass, g } = paramsRef.current;
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);
    const b = bobPos(s); s.bob = b;

    // ceiling + pivot
    ctx.fillStyle = '#1e293b'; ctx.fillRect(s.pivot.x - 44, 24, 88, 8);
    // equilibrium + angle arc
    const Lp = L * s.scale;
    ctx.strokeStyle = 'rgba(148,163,184,0.25)'; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(s.pivot.x, s.pivot.y); ctx.lineTo(s.pivot.x, s.pivot.y + Lp + 16); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(96,165,250,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(s.pivot.x, s.pivot.y, 30, Math.PI / 2, Math.PI / 2 + s.theta, s.theta < 0); ctx.stroke();
    ctx.fillStyle = 'rgba(148,163,184,0.85)'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`${fmt((s.theta * 180) / Math.PI, 1)}°`, s.pivot.x + 12, s.pivot.y + 44);

    // trail
    if (s.trail.length > 1) {
      ctx.lineWidth = 2;
      s.trail.forEach((p, i) => {
        if (!i) return;
        ctx.strokeStyle = `rgba(56,189,248,${(i / s.trail.length) * 0.5})`;
        ctx.beginPath(); ctx.moveTo(s.trail[i - 1].x, s.trail[i - 1].y); ctx.lineTo(p.x, p.y); ctx.stroke();
      });
    }

    // rod + bob
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(s.pivot.x, s.pivot.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.arc(s.pivot.x, s.pivot.y, 5, 0, Math.PI * 2); ctx.fill();
    const bobR = 12 + mass * 2.2;
    const grad = ctx.createRadialGradient(b.x - bobR / 3, b.y - bobR / 3, 2, b.x, b.y, bobR);
    grad.addColorStop(0, '#93c5fd'); grad.addColorStop(1, '#2563eb');
    ctx.fillStyle = s.dragging ? '#f59e0b' : grad;
    ctx.beginPath(); ctx.arc(b.x, b.y, bobR, 0, Math.PI * 2); ctx.fill();

    // velocity vector (tangential)
    if (showVec && s.released) {
      const v = L * s.omega;
      const tang = { x: Math.cos(s.theta), y: -Math.sin(s.theta) }; // tangent dir
      const k = 10;
      const dx = tang.x * v * k, dy = tang.y * v * k;
      if (Math.hypot(dx, dy) > 3) {
        ctx.strokeStyle = '#fbbf24'; ctx.fillStyle = '#fbbf24'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + dx, b.y + dy); ctx.stroke();
        const a = Math.atan2(dy, dx);
        ctx.beginPath(); ctx.moveTo(b.x + dx, b.y + dy);
        ctx.lineTo(b.x + dx - 7 * Math.cos(a - 0.4), b.y + dy - 7 * Math.sin(a - 0.4));
        ctx.lineTo(b.x + dx - 7 * Math.cos(a + 0.4), b.y + dy - 7 * Math.sin(a + 0.4));
        ctx.closePath(); ctx.fill();
      }
    }

    // energy bars (from the ACTUAL state)
    const v = Math.abs(L * s.omega);
    const ke = 0.5 * mass * v * v;
    const h = L * (1 - Math.cos(s.theta));
    const pe = mass * g * h;
    const maxE = Math.max(mass * g * L * (1 - Math.cos((s.angMax * Math.PI) / 180)) || 0.001, ke + pe, 0.001);
    const barH = Math.min(150, H - 96), barY = 46, bx = W - 78;
    const bar = (x, frac, color, label, val) => {
      ctx.fillStyle = 'rgba(148,163,184,0.15)'; ctx.fillRect(x, barY, 16, barH);
      const hh = barH * Math.max(0, Math.min(1, frac));
      ctx.fillStyle = color; ctx.fillRect(x, barY + barH - hh, 16, hh);
      ctx.fillStyle = '#cbd5e1'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(label, x + 8, barY + barH + 12);
    };
    bar(bx, ke / maxE, '#38bdf8', 'KE');
    bar(bx + 26, pe / maxE, '#f59e0b', 'PE');
    bar(bx + 52, (ke + pe) / maxE, '#34d399', 'E');
    ctx.fillStyle = 'rgba(226,232,240,0.75)'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('Energy', W - 24, 40);
  };

  const onPointer = (type, pt, s) => {
    const b = s.bob;
    if (type === 'down') {
      if (Math.hypot(pt.x - b.x, pt.y - b.y) < 30 + mass * 2) {
        s.dragging = true; s.released = false; setReleased(false); setPlaying(false);
        return true;
      }
      return false;
    }
    if (type === 'move' && s.dragging) {
      const dx = pt.x - s.pivot.x, dy = pt.y - s.pivot.y;
      s.theta = Math.atan2(dx, dy); s.omega = 0;
      const newAng = Math.round(Math.abs((s.theta * 180) / Math.PI));
      const newL = Math.max(0.2, Math.min(L_MAX, Math.hypot(dx, dy) / s.scale));
      setAngle0(Math.max(5, Math.min(90, newAng)));
      setL(+newL.toFixed(2));
      return true;
    }
    if (type === 'up') { s.dragging = false; return false; }
    return false;
  };

  /* --------- challenge feedback --------- */
  const periodErr = Math.abs(results.period - TARGET_PERIOD);
  const challengeWin = challenge && released && periodErr < 0.04;

  const Slider = ({ label, val, set, min, max, step = 1, unit }) => (
    <div style={{ background: 'var(--bg-primary)', padding: '8px 11px', borderRadius: 11, border: '1px solid var(--card-border)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: 4 }}>
        <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{label}</span>
        <span style={{ color: 'var(--accent-blue)', fontWeight: 800 }}>{val}{unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={val}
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
      <span style={{ color: 'var(--text-muted)' }}>{k}</span><b style={{ color: c || 'var(--text-primary)' }}>{v}</b>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ position: 'relative' }}>
        <InteractiveCanvas onInit={onInit} onFrame={onFrame} onDraw={onDraw} onPointer={onPointer}
          running={running} resetKey={resetKey} height={height} cursor="grab" />

        <div style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(2,6,23,0.66)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: 12, padding: '9px 12px', color: '#e2e8f0', backdropFilter: 'blur(6px)', minWidth: 150 }}>
          <div style={{ fontSize: '0.64rem', color: '#93c5fd', fontWeight: 800, letterSpacing: '0.04em', marginBottom: 4 }}>LIVE DATA</div>
          <Cell k="t" v={`${fmt(tele?.t)} s`} />
          <Cell k="θ" v={`${fmt(tele?.angle, 1)}°`} />
          <Cell k="ω" v={`${fmt(tele?.omega)} rad/s`} />
          <Cell k="v" v={`${fmt(tele?.v)} m/s`} c="#fbbf24" />
          <Cell k="KE" v={`${fmt(tele?.ke)} J`} c="#38bdf8" />
          <Cell k="PE" v={`${fmt(tele?.pe)} J`} c="#f59e0b" />
          <Cell k="E" v={`${fmt(tele?.E)} J`} c="#34d399" />
        </div>

        {challenge && (
          <div style={{ position: 'absolute', top: 10, right: 10, background: challengeWin ? 'rgba(34,197,94,0.92)' : 'rgba(2,6,23,0.66)', border: `1px solid ${challengeWin ? '#22c55e' : 'rgba(148,163,184,0.25)'}`, borderRadius: 10, padding: '7px 11px', color: '#fff', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, maxWidth: '58%', backdropFilter: 'blur(6px)' }}>
            <Trophy size={13} /> {challengeWin ? `Period = ${TARGET_PERIOD}s. Solved!` : `Tune length for T = ${TARGET_PERIOD}s (now ${fmt(results.period)}s)`}
          </div>
        )}

        <div style={{ position: 'absolute', bottom: 10, left: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {Object.keys(GRAVITY).map((e) => <button key={e} onClick={() => setEnv(e)} style={chip(env === e)}>{e}</button>)}
          <span style={{ ...chip(false), cursor: 'default', color: 'var(--text-muted)' }}>g = {g} m/s²</span>
        </div>
        <div style={{ position: 'absolute', bottom: 10, right: 12, color: 'rgba(226,232,240,0.72)', fontSize: '0.66rem', pointerEvents: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
          <Hand size={11} /> Drag the bob to set angle & length
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
        <Slider label="Length" val={L} set={setL} min={0.2} max={3} step={0.1} unit=" m" />
        <Slider label="Bob mass" val={mass} set={setMass} min={0.5} max={10} step={0.5} unit=" kg" />
        <Slider label="Release angle" val={angle0} set={setAngle0} min={5} max={90} unit="°" />
        <Slider label="Damping" val={damping} set={setDamping} min={0} max={0.5} step={0.01} unit="" />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <button onClick={release} className="btn-primary" style={{ padding: '8px 15px', fontSize: '0.8rem' }}>
          <Play size={14} /> Release
        </button>
        <button onClick={togglePlay} className="btn-outline" style={{ padding: '8px 13px', fontSize: '0.8rem' }} disabled={!released}>
          {playing ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Resume</>}
        </button>
        <button onClick={resetLab} className="btn-outline" style={{ padding: '8px 13px', fontSize: '0.8rem' }}>
          <RotateCcw size={14} /> Reset
        </button>
        <Slider label="Sim speed" val={speed} set={setSpeed} min={0.25} max={2} step={0.25} unit="×" />
        <div style={{ flex: 1 }} />
        <button onClick={() => setShowVec((v) => !v)} style={chip(showVec)}><Move3d size={13} /> Velocity</button>
        <button onClick={() => setShowGraphs((v) => !v)} style={chip(showGraphs)}><LineChart size={13} /> Graphs</button>
        <button onClick={() => setChallenge((c) => !c)} style={chip(challenge)}><Trophy size={13} /> Challenge</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8, background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 14, padding: 12 }}>
        <div style={{ gridColumn: '1 / -1', fontSize: '0.68rem', color: 'var(--accent-blue)', fontWeight: 800, letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: 6 }}><Timer size={13} /> MEASURED RESULTS</div>
        <Cell k="Period T" v={`${fmt(results.period)} s`} />
        <Cell k="Frequency" v={`${fmt(results.freq, 3)} Hz`} />
        <Cell k="Max speed" v={`${fmt(results.vMax)} m/s`} />
        <Cell k="Max angle" v={`${fmt(results.angMax, 1)}°`} />
        <Cell k="Max height" v={`${fmt(results.hMax, 3)} m`} />
      </div>

      {showGraphs && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 14, padding: 10 }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 700, marginBottom: 6 }}>Angle & angular velocity vs time</div>
            <MiniGraph data={graph} zero={false} series={[{ key: 'ang', color: '#60a5fa', label: 'θ (°)' }, { key: 'omega', color: '#f472b6', label: 'ω' }]} />
          </div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 14, padding: 10 }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 700, marginBottom: 6 }}>Energy vs time</div>
            <MiniGraph data={graph} series={[{ key: 'ke', color: '#38bdf8', label: 'KE' }, { key: 'pe', color: '#f59e0b', label: 'PE' }, { key: 'E', color: '#34d399', label: 'Total' }]} />
          </div>
        </div>
      )}
    </div>
  );
};

export default Pendulum;
