import React, { useRef, useState } from 'react';
import InteractiveCanvas from '../engines/InteractiveCanvas';
import { Plus, Minus, Trash2, Zap, Crosshair } from 'lucide-react';

export const controls = [];

/* ---------------------------------------------------------------------- */
/*  Physics (real SI units internally, converted to px only for drawing)  */
/* ---------------------------------------------------------------------- */

const K_CONST = 8.9875517923e9;      // N·m²/C², Coulomb's constant
const PX_TO_M = 0.008;               // 1 px = 0.8 cm — keeps on-screen fields in a readable range
const MIN_R = 0.006;                 // 6 mm epsilon floor, prevents division blow-up near a charge
const UNIT_MULT = { C: 1, mC: 1e-3, uC: 1e-6, nC: 1e-9 };
const UNIT_KEYS = ['C', 'mC', 'uC', 'nC'];
const UNIT_LABEL = { C: 'C', mC: 'mC', uC: 'μC', nC: 'nC' };

const qToCoulombs = (c) => c.q * UNIT_MULT[c.unit];

// E field (Ex, Ey) in N/C at point (x,y) in px. `onlyId` isolates one charge's contribution.
function fieldAt(charges, x, y, onlyId = null) {
  let Ex = 0, Ey = 0;
  for (const c of charges) {
    if (onlyId != null && c.id !== onlyId) continue;
    const dx = (x - c.x) * PX_TO_M, dy = (y - c.y) * PX_TO_M;
    let r = Math.hypot(dx, dy);
    if (r < MIN_R) r = MIN_R;
    const E = (K_CONST * qToCoulombs(c)) / (r * r);
    Ex += (E * dx) / r;
    Ey += (E * dy) / r;
  }
  return [Ex, Ey];
}

// Electric potential (V) at point (x,y) in px.
function potentialAt(charges, x, y, onlyId = null) {
  let V = 0;
  for (const c of charges) {
    if (onlyId != null && c.id !== onlyId) continue;
    const dx = (x - c.x) * PX_TO_M, dy = (y - c.y) * PX_TO_M;
    let r = Math.hypot(dx, dy);
    if (r < MIN_R) r = MIN_R;
    V += (K_CONST * qToCoulombs(c)) / r;
  }
  return V;
}

function fmtSci(x, digits = 3) {
  if (!isFinite(x)) return '—';
  if (x === 0) return '0';
  const sign = x < 0 ? '-' : '';
  const ax = Math.abs(x);
  const exp = Math.floor(Math.log10(ax));
  const mant = ax / Math.pow(10, exp);
  const supMap = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const sup = String(exp).split('').map((ch) => supMap[ch] ?? ch).join('');
  return `${sign}${mant.toFixed(digits - 1)}×10${sup}`;
}

/* ---------------------------------------------------------------------- */
/*  Presets                                                                */
/* ---------------------------------------------------------------------- */

let uid = 1;
const nextId = () => uid++;

const PRESETS = {
  dipole: (W, H) => [
    { id: nextId(), x: W * 0.35, y: H * 0.5, q: 5, unit: 'uC' },
    { id: nextId(), x: W * 0.65, y: H * 0.5, q: -5, unit: 'uC' },
  ],
  singlePos: (W, H) => [{ id: nextId(), x: W * 0.5, y: H * 0.5, q: 5, unit: 'uC' }],
  singleNeg: (W, H) => [{ id: nextId(), x: W * 0.5, y: H * 0.5, q: -5, unit: 'uC' }],
  twoPos: (W, H) => [
    { id: nextId(), x: W * 0.35, y: H * 0.5, q: 5, unit: 'uC' },
    { id: nextId(), x: W * 0.65, y: H * 0.5, q: 5, unit: 'uC' },
  ],
  twoNeg: (W, H) => [
    { id: nextId(), x: W * 0.35, y: H * 0.5, q: -5, unit: 'uC' },
    { id: nextId(), x: W * 0.65, y: H * 0.5, q: -5, unit: 'uC' },
  ],
  plates: (W, H) => {
    const rows = 6, top = H * 0.15, bot = H * 0.85;
    const arr = [];
    for (let i = 0; i < rows; i++) {
      const y = top + ((bot - top) * i) / (rows - 1);
      arr.push({ id: nextId(), x: W * 0.28, y, q: 2, unit: 'uC' });
      arr.push({ id: nextId(), x: W * 0.72, y, q: -2, unit: 'uC' });
    }
    return arr;
  },
};

const PRESET_LABELS = [
  ['dipole', 'Dipole'],
  ['singlePos', 'Single +'],
  ['singleNeg', 'Single −'],
  ['twoPos', 'Two +'],
  ['twoNeg', 'Two −'],
  ['plates', 'Parallel plates'],
];

/* ---------------------------------------------------------------------- */
/*  Component                                                              */
/* ---------------------------------------------------------------------- */

const GRID_STEP = 34;

const ElectricField = ({ running, resetKey, height = 420 }) => {
  const sim = useRef(null);
  const [ui, setUi] = useState({
    selected: null, preset: 'dipole', isolate: false,
    view: { vectors: true, lines: true, equipotential: false, grid: true },
    testOn: false, testUnit: 'nC', testQ: 1,
  });
  const [editor, setEditor] = useState({ q: 5, unit: 'uC' });

  const applyPreset = (name, s, W, H) => {
    s.charges = PRESETS[name](W, H);
    s.selectedId = null;
    setUi((u) => ({ ...u, preset: name, selected: null }));
  };

  const onInit = (env) => {
    const s = { charges: [], selectedId: null, drag: -1, probe: { x: env.W * 0.82, y: env.H * 0.28 }, probeDrag: false, W: env.W, H: env.H };
    applyPreset('dipole', s, env.W, env.H);
    sim.current = s;
    return s;
  };

  const onFrame = (s, env) => { s.W = env.W; s.H = env.H; };

  /* ------------------------------- drawing ------------------------------- */

  const onDraw = (ctx, s, env) => {
    const { W, H } = env;
    const view = ui.view;
    const fieldFn = (x, y) => fieldAt(s.charges, x, y, ui.isolate ? s.selectedId : null);
    const potFn = (x, y) => potentialAt(s.charges, x, y, ui.isolate ? s.selectedId : null);

    if (view.grid) {
      ctx.strokeStyle = 'rgba(148,163,184,0.10)'; ctx.lineWidth = 1;
      for (let x = 0; x < W; x += GRID_STEP) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += GRID_STEP) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    }

    if (view.equipotential) drawEquipotential(ctx, s, W, H, potFn);
    if (view.lines) drawFieldLines(ctx, s, W, H, (x, y) => fieldAt(s.charges, x, y, ui.isolate ? s.selectedId : null));
    if (view.vectors) drawVectorGrid(ctx, W, H, fieldFn);

    drawCharges(ctx, s);
    drawProbe(ctx, s, fieldFn, potFn);
  };

  const drawVectorGrid = (ctx, W, H, fieldFn) => {
    for (let x = GRID_STEP / 2; x < W; x += GRID_STEP) {
      for (let y = GRID_STEP / 2; y < H; y += GRID_STEP) {
        const [ex, ey] = fieldFn(x, y);
        const mag = Math.hypot(ex, ey);
        if (mag < 1) continue;
        const ang = Math.atan2(ey, ex);
        const t = Math.max(0, Math.min(1, Math.log10(mag + 10) / 9));
        const len = 6 + t * 15;
        ctx.strokeStyle = `rgba(${Math.round(96 + 130 * t)},${Math.round(165 - 110 * t)},${Math.round(250 - 190 * t)},0.8)`;
        ctx.lineWidth = 1.4;
        const x1 = x - (Math.cos(ang) * len) / 2, y1 = y - (Math.sin(ang) * len) / 2;
        const x2 = x + (Math.cos(ang) * len) / 2, y2 = y + (Math.sin(ang) * len) / 2;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - Math.cos(ang - 0.5) * 4, y2 - Math.sin(ang - 0.5) * 4);
        ctx.lineTo(x2 - Math.cos(ang + 0.5) * 4, y2 - Math.sin(ang + 0.5) * 4);
        ctx.closePath(); ctx.fillStyle = ctx.strokeStyle; ctx.fill();
      }
    }
  };

  // Physically-traced field lines: seeded at positive charges (stepping forward
  // along E) when any exist, otherwise seeded at negative charges (stepping
  // backward along E). Works for arbitrary charge sets, not hardcoded per-preset.
  const drawFieldLines = (ctx, s, W, H, fieldFn) => {
    const hasPos = s.charges.some((c) => c.q > 0);
    const seeds = s.charges.filter((c) => (hasPos ? c.q > 0 : c.q < 0));
    ctx.lineWidth = 1.3;
    for (const c of seeds) {
      const nLines = Math.max(6, Math.min(16, Math.round(6 + Math.abs(c.q) * 1.5)));
      for (let i = 0; i < nLines; i++) {
        const a0 = (i / nLines) * Math.PI * 2;
        let x = c.x + Math.cos(a0) * 12, y = c.y + Math.sin(a0) * 12;
        const dir = c.q > 0 ? 1 : -1;
        ctx.strokeStyle = 'rgba(226,232,240,0.35)';
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let step = 0; step < 500; step++) {
          const [ex, ey] = fieldFn(x, y);
          const mag = Math.hypot(ex, ey);
          if (mag < 1e-6) break;
          x += (ex / mag) * 4 * dir;
          y += (ey / mag) * 4 * dir;
          ctx.lineTo(x, y);
          if (x < -10 || x > W + 10 || y < -10 || y > H + 10) break;
          const hitOther = s.charges.some((o) => o.id !== c.id && Math.hypot(x - o.x, y - o.y) < 13);
          if (hitOther) break;
        }
        ctx.stroke();
      }
    }
  };

  // Approximate equipotential contours via a coarse marching-squares pass.
  const drawEquipotential = (ctx, s, W, H, potFn) => {
    if (s.charges.length === 0) return;
    const NX = 56, NY = Math.round((NX * H) / W);
    const dx = W / NX, dy = H / NY;
    const grid = new Float64Array((NX + 1) * (NY + 1));
    const at = (i, j) => grid[j * (NX + 1) + i];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) grid[j * (NX + 1) + i] = potFn(i * dx, j * dy);

    let sampleMax = 0;
    for (let k = 0; k < grid.length; k++) sampleMax = Math.max(sampleMax, Math.abs(grid[k]));
    if (!isFinite(sampleMax) || sampleMax === 0) return;
    const base = sampleMax / 40;
    const levels = [1, 2, 4, 8, 16].flatMap((m) => [base * m, -base * m]);

    for (const level of levels) {
      ctx.strokeStyle = level > 0 ? 'rgba(248,113,113,0.45)' : 'rgba(96,165,250,0.45)';
      ctx.lineWidth = 1;
      for (let j = 0; j < NY; j++) {
        for (let i = 0; i < NX; i++) {
          const v00 = at(i, j), v10 = at(i + 1, j), v11 = at(i + 1, j + 1), v01 = at(i, j + 1);
          const pts = [];
          const edge = (va, vb, xa, ya, xb, yb) => {
            if ((va - level) * (vb - level) < 0) {
              const t = (level - va) / (vb - va);
              pts.push([xa + (xb - xa) * t, ya + (yb - ya) * t]);
            }
          };
          const x0 = i * dx, x1 = (i + 1) * dx, y0 = j * dy, y1 = (j + 1) * dy;
          edge(v00, v10, x0, y0, x1, y0);
          edge(v10, v11, x1, y0, x1, y1);
          edge(v11, v01, x1, y1, x0, y1);
          edge(v01, v00, x0, y1, x0, y0);
          if (pts.length === 2) {
            ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); ctx.stroke();
          }
        }
      }
    }
  };

  const drawCharges = (ctx, s) => {
    for (const c of s.charges) {
      const isSel = c.id === s.selectedId;
      const grad = ctx.createRadialGradient(c.x - 4, c.y - 4, 2, c.x, c.y, 16);
      if (c.q > 0) { grad.addColorStop(0, '#f87171'); grad.addColorStop(1, '#dc2626'); }
      else { grad.addColorStop(0, '#60a5fa'); grad.addColorStop(1, '#2563eb'); }
      if (isSel) {
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(c.x, c.y, 19, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(c.x, c.y, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(c.q > 0 ? '+' : '−', c.x, c.y + 1);
      ctx.font = '600 11px sans-serif'; ctx.fillStyle = '#e2e8f0';
      ctx.fillText(`${c.q > 0 ? '+' : ''}${c.q}${UNIT_LABEL[c.unit]}`, c.x, c.y + 30);
    }
    ctx.textBaseline = 'alphabetic';
  };

  const drawProbe = (ctx, s, fieldFn, potFn) => {
    const p = s.probe;
    const [ex, ey] = fieldFn(p.x, p.y);
    const mag = Math.hypot(ex, ey);
    ctx.strokeStyle = '#34d399'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#34d399';
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill();

    if (mag > 1) {
      const a = Math.atan2(ey, ex);
      const len = 26;
      const x2 = p.x + Math.cos(a) * len, y2 = p.y + Math.sin(a) * len;
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - Math.cos(a - 0.5) * 7, y2 - Math.sin(a - 0.5) * 7);
      ctx.lineTo(x2 - Math.cos(a + 0.5) * 7, y2 - Math.sin(a + 0.5) * 7);
      ctx.closePath(); ctx.fillStyle = '#facc15'; ctx.fill();

      if (s.testOn) {
        const qSI = s.testQ * UNIT_MULT[s.testUnit];
        const fx = qSI * ex, fy = qSI * ey;
        const fmag = Math.hypot(fx, fy);
        if (fmag > 1e-9) {
          const fa = Math.atan2(fy, fx);
          const flen = 26;
          const fx2 = p.x + Math.cos(fa) * flen, fy2 = p.y + Math.sin(fa) * flen;
          ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(fx2, fy2); ctx.stroke();
        }
      }
    }
    void potFn;
  };

  /* ------------------------------- pointer ------------------------------- */

  const onPointer = (type, pt, s) => {
    if (type === 'down') {
      for (let i = 0; i < s.charges.length; i++) {
        if (Math.hypot(pt.x - s.charges[i].x, pt.y - s.charges[i].y) < 18) {
          s.drag = i; s.selectedId = s.charges[i].id;
          setUi((u) => ({ ...u, selected: s.charges[i].id }));
          setEditor({ q: s.charges[i].q, unit: s.charges[i].unit });
          return true;
        }
      }
      s.probeDrag = true; s.probe.x = pt.x; s.probe.y = pt.y;
      s.selectedId = null; s.drag = -1;
      setUi((u) => ({ ...u, selected: null }));
      return true;
    }
    if (type === 'move') {
      if (s.drag >= 0) { s.charges[s.drag].x = pt.x; s.charges[s.drag].y = pt.y; return false; }
      if (s.probeDrag) { s.probe.x = pt.x; s.probe.y = pt.y; return false; }
    }
    if (type === 'up') { s.drag = -1; s.probeDrag = false; }
    return false;
  };

  /* ------------------------------- controls ------------------------------- */

  const addCharge = (sign) => {
    const s = sim.current; if (!s) return;
    const c = { id: nextId(), x: s.W * (0.4 + Math.random() * 0.2), y: s.H * (0.4 + Math.random() * 0.2), q: sign * 5, unit: 'uC' };
    s.charges.push(c); s.selectedId = c.id;
    setUi((u) => ({ ...u, selected: c.id }));
    setEditor({ q: c.q, unit: c.unit });
  };

  const deleteSelected = () => {
    const s = sim.current; if (!s || s.selectedId == null) return;
    s.charges = s.charges.filter((c) => c.id !== s.selectedId);
    s.selectedId = null;
    setUi((u) => ({ ...u, selected: null }));
  };

  const clearAll = () => {
    const s = sim.current; if (!s) return;
    s.charges = []; s.selectedId = null;
    setUi((u) => ({ ...u, selected: null }));
  };

  const updateSelected = (patch) => {
    const s = sim.current; if (!s || s.selectedId == null) return;
    const c = s.charges.find((c) => c.id === s.selectedId);
    if (!c) return;
    Object.assign(c, patch);
    setEditor({ q: c.q, unit: c.unit });
  };

  const toggleView = (key) => setUi((u) => ({ ...u, view: { ...u.view, [key]: !u.view[key] } }));

  const runPreset = (name) => {
    const s = sim.current; if (!s) return;
    applyPreset(name, s, s.W, s.H);
  };

  // ---- live readouts (recomputed each render from current sim ref) ----
  const s = sim.current;
  let probeText = null;
  if (s) {
    const [ex, ey] = fieldAt(s.charges, s.probe.x, s.probe.y, ui.isolate ? s.selectedId : null);
    const mag = Math.hypot(ex, ey);
    const thetaMath = (Math.atan2(-ey, ex) * 180) / Math.PI;
    const V = potentialAt(s.charges, s.probe.x, s.probe.y, ui.isolate ? s.selectedId : null);
    probeText = { mag, thetaMath, ex, ey, V };
  }

  const chip = (active) => ({
    padding: '4px 9px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 700, cursor: 'pointer',
    border: `1px solid ${active ? '#60a5fa' : 'var(--card-border)'}`,
    background: active ? 'rgba(96,165,250,0.18)' : 'var(--bg-primary)',
    color: active ? '#93c5fd' : 'var(--text-secondary)',
  });
  const btn = (color) => ({
    padding: '5px 10px', borderRadius: '8px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer',
    fontFamily: 'inherit', border: '1px solid var(--card-border)', background: 'var(--bg-primary)', color,
    display: 'inline-flex', alignItems: 'center', gap: '4px',
  });

  return (
    <div style={{ position: 'relative' }}>
      <InteractiveCanvas onInit={onInit} onFrame={onFrame} onDraw={onDraw} onPointer={onPointer}
        running={running} resetKey={resetKey} height={height} cursor="grab" />

      {/* view toggles — right edge pinned via `right` so it can never encroach on the probe box's reserved 176px */}
      <div style={{
        position: 'absolute', top: 10, left: 10, right: 186, zIndex: 2,
        display: 'flex', gap: '6px', flexWrap: 'wrap', alignContent: 'flex-start',
      }}>
        {['vectors', 'lines', 'equipotential', 'grid'].map((k) => (
          <button key={k} onClick={() => toggleView(k)} style={chip(ui.view[k])}>
            {k === 'vectors' ? 'Vectors' : k === 'lines' ? 'Lines' : k === 'equipotential' ? 'Equipotential' : 'Grid'}
          </button>
        ))}
        <button
          onClick={() => setUi((u) => ({ ...u, isolate: !u.isolate }))}
          disabled={ui.selected == null}
          style={{ ...chip(ui.isolate), opacity: ui.selected == null ? 0.4 : 1 }}
          title="Show only the selected charge's field"
        >
          Isolate
        </button>
      </div>

      {/* probe readout — fixed width, always pinned to the right edge, never overlapped by the toggles */}
      {probeText && (
        <div style={{
          position: 'absolute', top: 10, right: 10, width: 168, zIndex: 2, boxSizing: 'border-box',
          background: 'rgba(2,6,23,0.78)',
          border: '1px solid rgba(148,163,184,0.25)', borderRadius: '10px', padding: '8px 11px',
          color: '#e2e8f0', fontSize: '0.68rem', backdropFilter: 'blur(6px)', lineHeight: 1.5,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 700, color: '#34d399', marginBottom: 2 }}>
            <Crosshair size={11} /> Probe
          </div>
          <div>E = {fmtSci(probeText.mag)} N/C</div>
          <div>θ = {probeText.thetaMath.toFixed(1)}°</div>
          <div>Eₓ = {fmtSci(probeText.ex)}, Eᵧ = {fmtSci(probeText.ey)}</div>
          <div>V = {fmtSci(probeText.V)} V</div>
          {ui.testOn && (
            <div style={{ marginTop: 3, color: '#c084fc' }}>
              F = qE ({ui.testQ}{UNIT_LABEL[ui.testUnit]} test charge)
            </div>
          )}
        </div>
      )}

      {/* primary charge / test controls — solid backing bar, two explicit groups so wrapped rows stack, never overlap */}
      <div style={{
        position: 'absolute', bottom: 10, left: 10, right: 10, zIndex: 2,
        background: 'rgba(2,6,23,0.6)', border: '1px solid rgba(148,163,184,0.18)', borderRadius: '10px',
        padding: '7px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '6px 10px',
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          <button onClick={() => addCharge(1)} style={btn('#f87171')}><Plus size={11} /> Charge</button>
          <button onClick={() => addCharge(-1)} style={btn('#60a5fa')}><Minus size={11} /> Charge</button>
          <button onClick={deleteSelected} disabled={ui.selected == null} style={{ ...btn('var(--text-secondary)'), opacity: ui.selected == null ? 0.4 : 1 }}>
            <Trash2 size={11} /> Delete
          </button>
          <button onClick={clearAll} style={btn('var(--text-secondary)')}><Trash2 size={11} /> Clear all</button>
        </div>
        <button
          onClick={() => setUi((u) => ({ ...u, testOn: !u.testOn }))}
          className={ui.testOn ? 'btn-primary' : ''}
          style={ui.testOn ? { padding: '6px 12px', fontSize: '0.76rem' } : btn('#c084fc')}
        >
          <Zap size={12} /> Test charge {ui.testOn ? 'on' : 'off'}
        </button>
      </div>

      {/* below-canvas strip: presets row, then editors on their own row so nothing competes for horizontal space */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '10px 4px 0', borderTop: '1px solid var(--card-border)', marginTop: 8 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Presets:</span>
          {PRESET_LABELS.map(([key, label]) => (
            <button key={key} onClick={() => runPreset(key)} style={chip(ui.preset === key)}>{label}</button>
          ))}
        </div>

        {(ui.selected != null || ui.testOn) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
            {ui.selected != null && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                <span>Selected charge:</span>
                <input
                  type="number" step="0.5" value={editor.q}
                  onChange={(e) => updateSelected({ q: parseFloat(e.target.value) || 0 })}
                  style={{ width: 64, padding: '3px 6px', borderRadius: 6, border: '1px solid var(--card-border)', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.72rem' }}
                />
                <select
                  value={editor.unit}
                  onChange={(e) => updateSelected({ unit: e.target.value })}
                  style={{ padding: '3px 6px', borderRadius: 6, border: '1px solid var(--card-border)', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.72rem' }}
                >
                  {UNIT_KEYS.map((u) => <option key={u} value={u}>{UNIT_LABEL[u]}</option>)}
                </select>
              </div>
            )}

            {ui.testOn && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                <span>Test q:</span>
                <input
                  type="number" step="0.5" value={ui.testQ}
                  onChange={(e) => setUi((u) => ({ ...u, testQ: parseFloat(e.target.value) || 0 }))}
                  style={{ width: 56, padding: '3px 6px', borderRadius: 6, border: '1px solid var(--card-border)', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.72rem' }}
                />
                <select
                  value={ui.testUnit}
                  onChange={(e) => setUi((u) => ({ ...u, testUnit: e.target.value }))}
                  style={{ padding: '3px 6px', borderRadius: 6, border: '1px solid var(--card-border)', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.72rem' }}
                >
                  {UNIT_KEYS.map((u) => <option key={u} value={u}>{UNIT_LABEL[u]}</option>)}
                </select>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ElectricField;