import React, { useRef, useState } from 'react';
import InteractiveCanvas from '../engines/InteractiveCanvas';
import { Plus, Minus, Atom as AtomIcon, Target } from 'lucide-react';

export const controls = [];

const ELEMENTS = ['n', 'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca'];
const NAMES = ['—', 'Hydrogen', 'Helium', 'Lithium', 'Beryllium', 'Boron', 'Carbon', 'Nitrogen', 'Oxygen', 'Fluorine', 'Neon', 'Sodium', 'Magnesium', 'Aluminium', 'Silicon', 'Phosphorus', 'Sulfur', 'Chlorine', 'Argon', 'Potassium', 'Calcium'];
const SHELLS = [2, 8, 8, 2];
const MISSIONS = [2, 3, 6, 8, 10]; // He, Li, C, O, Ne

const BohrAtom = ({ running, resetKey, height }) => {
  const sim = useRef(null);
  const [ui, setUi] = useState({ p: 2, n: 2, e: 2, target: 6 });
  const [, force] = useState(0);

  const onInit = () => {
    const target = MISSIONS[Math.floor(Math.random() * MISSIONS.length)];
    const s = { p: 2, n: 2, e: 2, target, t: 0 };
    sim.current = s;
    setUi({ p: 2, n: 2, e: 2, target });
    return s;
  };

  const onFrame = (s) => { s.t += 0.016; };

  const onDraw = (ctx, s, env) => {
    const { W, H } = env;
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;

    // shells
    let placed = 0; const eCount = s.e;
    for (let sh = 0; sh < SHELLS.length; sh++) {
      const r = 46 + sh * 34;
      const inShell = Math.max(0, Math.min(SHELLS[sh], eCount - placed));
      ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < inShell; i++) {
        const a = s.t * (0.5 - sh * 0.08) + (i / SHELLS[sh]) * Math.PI * 2;
        const ex = cx + r * Math.cos(a), ey = cy + r * Math.sin(a);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(ex, ey, 5, 0, Math.PI * 2); ctx.fill();
      }
      placed += inShell;
      if (placed >= eCount) break;
    }

    // nucleus (clustered protons + neutrons)
    const total = s.p + s.n;
    for (let i = 0; i < total; i++) {
      const ang = i * 2.399, rad = 3.2 * Math.sqrt(i);
      const nx = cx + rad * Math.cos(ang), ny = cy + rad * Math.sin(ang);
      ctx.fillStyle = i < s.p ? '#dc2626' : '#94a3b8';
      ctx.beginPath(); ctx.arc(nx, ny, 7, 0, Math.PI * 2); ctx.fill();
    }
  };

  const step = (key, d) => {
    const s = sim.current; if (!s) return;
    s[key] = Math.max(0, Math.min(20, s[key] + d));
    setUi({ p: s.p, n: s.n, e: s.e, target: s.target });
    force((x) => x + 1);
  };

  const s = sim.current || ui;
  const Z = ui.p;
  const symbol = ELEMENTS[Z] || '?';
  const name = NAMES[Z] || 'Unknown';
  const charge = ui.p - ui.e;
  const mass = ui.p + ui.n;
  const neutral = charge === 0 && ui.p > 0;
  const missionDone = ui.p === ui.target && neutral;

  const Stepper = ({ label, k, color }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
      <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: color, display: 'inline-block' }} />
      <span style={{ fontSize: '0.72rem', color: '#e2e8f0', width: '62px' }}>{label}</span>
      <button onClick={() => step(k, -1)} className="btn-icon" style={{ width: '24px', height: '24px' }}><Minus size={12} /></button>
      <b style={{ color: '#fff', width: '18px', textAlign: 'center', fontSize: '0.8rem' }}>{ui[k]}</b>
      <button onClick={() => step(k, 1)} className="btn-icon" style={{ width: '24px', height: '24px' }}><Plus size={12} /></button>
    </div>
  );

  return (
    <div style={{ position: 'relative' }}>
      <InteractiveCanvas onInit={onInit} onFrame={onFrame} onDraw={onDraw}
        running={running} resetKey={resetKey} height={height} />

      {/* element identity */}
      <div style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(2,6,23,0.62)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: '12px', padding: '10px 14px', color: '#e2e8f0', backdropFilter: 'blur(6px)', textAlign: 'center' }}>
        <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#fff', lineHeight: 1 }}>{symbol}</div>
        <div style={{ fontSize: '0.72rem', marginTop: '2px' }}>{name}</div>
        <div style={{ fontSize: '0.66rem', color: '#94a3b8', marginTop: '4px' }}>Mass {mass} · Charge {charge > 0 ? `+${charge}` : charge}</div>
        <div style={{ fontSize: '0.64rem', marginTop: '2px', color: neutral ? '#34d399' : '#f59e0b' }}>{ui.p === 0 ? '' : neutral ? 'Neutral atom' : 'Ion'}</div>
      </div>

      {/* mission */}
      <div style={{ position: 'absolute', top: 10, right: 10, background: missionDone ? 'rgba(34,197,94,0.9)' : 'rgba(2,6,23,0.62)', border: `1px solid ${missionDone ? '#22c55e' : 'rgba(148,163,184,0.25)'}`, borderRadius: '10px', padding: '7px 11px', color: '#fff', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', backdropFilter: 'blur(6px)' }}>
        <Target size={13} /> {missionDone ? `Built ${NAMES[ui.target]}` : `Build a neutral ${NAMES[ui.target]}`}
      </div>

      {/* steppers */}
      <div style={{ position: 'absolute', bottom: 10, left: 10, background: 'rgba(2,6,23,0.6)', border: '1px solid rgba(148,163,184,0.22)', borderRadius: '12px', padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: '5px', backdropFilter: 'blur(6px)' }}>
        <Stepper label="Protons" k="p" color="#dc2626" />
        <Stepper label="Neutrons" k="n" color="#94a3b8" />
        <Stepper label="Electrons" k="e" color="#38bdf8" />
      </div>
    </div>
  );
};

export default BohrAtom;
