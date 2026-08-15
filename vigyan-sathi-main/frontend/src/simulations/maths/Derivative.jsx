import React, { useRef, useState, useEffect, useMemo } from 'react';
import InteractiveCanvas from '../engines/InteractiveCanvas';
import { Hand, RotateCcw, TrendingUp, Target, ZoomIn } from 'lucide-react';

export const controls = [];

/* ============================================================= *
 *  Tiny, safe expression evaluator (NOT a CAS).
 *  Supports + - * / ^, parentheses, unary minus, implicit
 *  multiplication (3x, 2sin(x)), constants pi/e and functions
 *  sin cos tan asin acos atan sinh cosh tanh exp ln log sqrt abs.
 *  Differentiation is numerical (central difference).
 * ============================================================= */
const FUNCS = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, exp: Math.exp, sqrt: Math.sqrt,
  abs: Math.abs, ln: Math.log, log: (v) => Math.log10(v), log10: (v) => Math.log10(v), sign: Math.sign,
};
const CONSTS = { pi: Math.PI, e: Math.E };

function tokenize(str) {
  const t = [];
  const s = str.replace(/\s+/g, '');
  let i = 0;
  const isDigit = (c) => c >= '0' && c <= '9';
  const isAlpha = (c) => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
  while (i < s.length) {
    const c = s[i];
    if (isDigit(c) || c === '.') {
      let num = '';
      while (i < s.length && (isDigit(s[i]) || s[i] === '.')) num += s[i++];
      t.push({ type: 'num', value: parseFloat(num) });
    } else if (isAlpha(c)) {
      let id = '';
      while (i < s.length && isAlpha(s[i])) id += s[i++];
      const low = id.toLowerCase();
      if (FUNCS[low]) t.push({ type: 'func', value: low });
      else if (low === 'x') t.push({ type: 'var' });
      else if (CONSTS[low] != null) t.push({ type: 'num', value: CONSTS[low] });
      else throw new Error(`Unknown "${id}"`);
    } else if ('+-*/^()'.includes(c)) {
      t.push({ type: 'op', value: c }); i++;
    } else throw new Error(`Bad character "${c}"`);
  }
  // insert implicit multiplication
  const out = [];
  for (let k = 0; k < t.length; k++) {
    out.push(t[k]);
    const a = t[k], b = t[k + 1];
    if (!b) continue;
    const aEnd = a.type === 'num' || a.type === 'var' || (a.type === 'op' && a.value === ')');
    const bStart = b.type === 'num' || b.type === 'var' || b.type === 'func' || (b.type === 'op' && b.value === '(');
    if (aEnd && bStart) out.push({ type: 'op', value: '*' });
  }
  return out;
}

function toRPN(tokens) {
  const out = [], ops = [];
  const prec = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 4, 'neg': 3 };
  const rightAssoc = { '^': true, 'neg': true };
  let prev = null;
  for (const tk of tokens) {
    if (tk.type === 'num' || tk.type === 'var') { out.push(tk); }
    else if (tk.type === 'func') { ops.push(tk); }
    else if (tk.type === 'op') {
      if (tk.value === '(') ops.push(tk);
      else if (tk.value === ')') {
        while (ops.length && !(ops[ops.length - 1].type === 'op' && ops[ops.length - 1].value === '(')) out.push(ops.pop());
        if (!ops.length) throw new Error('Mismatched )');
        ops.pop();
        if (ops.length && ops[ops.length - 1].type === 'func') out.push(ops.pop());
      } else {
        // unary minus?
        const unary = tk.value === '-' && (!prev || (prev.type === 'op' && prev.value !== ')'));
        const o = unary ? { type: 'op', value: 'neg' } : tk;
        while (ops.length) {
          const top = ops[ops.length - 1];
          if (top.type === 'func') { out.push(ops.pop()); continue; }
          if (top.type === 'op' && top.value !== '(') {
            const pT = prec[top.value], pO = prec[o.value];
            if (pT > pO || (pT === pO && !rightAssoc[o.value])) { out.push(ops.pop()); continue; }
          }
          break;
        }
        ops.push(o);
      }
    }
    prev = tk;
  }
  while (ops.length) {
    const o = ops.pop();
    if (o.type === 'op' && (o.value === '(' || o.value === ')')) throw new Error('Mismatched ()');
    out.push(o);
  }
  return out;
}

function compile(expr) {
  try {
    const rpn = toRPN(tokenize(expr));
    const fn = (x) => {
      const st = [];
      for (const tk of rpn) {
        if (tk.type === 'num') st.push(tk.value);
        else if (tk.type === 'var') st.push(x);
        else if (tk.type === 'func') st.push(FUNCS[tk.value](st.pop()));
        else if (tk.type === 'op') {
          if (tk.value === 'neg') { st.push(-st.pop()); continue; }
          const b = st.pop(), a = st.pop();
          st.push(tk.value === '+' ? a + b : tk.value === '-' ? a - b : tk.value === '*' ? a * b : tk.value === '/' ? a / b : Math.pow(a, b));
        }
      }
      return st.pop();
    };
    fn(0.5); // smoke test
    return { fn, error: null };
  } catch (err) { return { fn: null, error: err.message }; }
}

const deriv = (fn, x) => {
  const h = 1e-4 * Math.max(1, Math.abs(x));
  return (fn(x + h) - fn(x - h)) / (2 * h);
};
const fmt = (n, d = 2) => (Number.isFinite(n) ? n.toFixed(d) : '—');

const PRESETS = [
  { label: 'Linear', expr: 'x' },
  { label: 'Quadratic', expr: 'x^2' },
  { label: 'Cubic', expr: 'x^3 - 2x' },
  { label: 'Sine', expr: 'sin(x)' },
  { label: 'Cosine', expr: 'cos(x)' },
  { label: 'Exponential', expr: 'e^x' },
  { label: 'Logarithmic', expr: 'ln(x)' },
];
const CHALLENGES = [
  { text: 'Move the point where the slope is zero', ok: (fn, x) => Math.abs(deriv(fn, x)) < 0.06 },
  { text: 'Find a point where the slope equals 3', ok: (fn, x) => Math.abs(deriv(fn, x) - 3) < 0.1 },
  { text: 'Find a local maximum', ok: (fn, x) => Math.abs(deriv(fn, x)) < 0.08 && deriv(fn, x + 0.15) < deriv(fn, x - 0.15) },
];

const Derivative = ({ running, resetKey, height }) => {
  const lab = useRef(null);
  const [expr, setExpr] = useState('x^3 - 2x');
  const [input, setInput] = useState('x^3 - 2x');
  const [showDeriv, setShowDeriv] = useState(true);
  const [showSecant, setShowSecant] = useState(true);
  const [h, setH] = useState(1.5);
  const [challengeOn, setChallengeOn] = useState(false);
  const [chIndex, setChIndex] = useState(0);
  const [read, setRead] = useState({ x0: 1, y0: 0, slope: 0, secant: 0 });

  const compiled = useMemo(() => compile(expr), [expr]);
  const fnRef = useRef(compiled.fn);
  fnRef.current = compiled.fn;
  const hRef = useRef(h); hRef.current = h;
  const showRef = useRef({ showDeriv, showSecant }); showRef.current = { showDeriv, showSecant };

  const onInit = (env) => {
    const ppu = Math.min(env.W, env.H) / 9;
    const s = { cx: 0, cy: 0, ppu, x0: 1, drag: null };
    lab.current = s;
    updateRead(s);
    return s;
  };

  useEffect(() => { setExpr(input); }, []); // eslint-disable-line
  useEffect(() => { if (lab.current) updateRead(lab.current); }, [expr, h]); // eslint-disable-line
  useEffect(() => { setChIndex(Math.floor(Math.random() * CHALLENGES.length)); }, [resetKey]);

  const updateRead = (s) => {
    const fn = fnRef.current; if (!fn) return;
    const x0 = s.x0, y0 = fn(x0), m = deriv(fn, x0);
    const x1 = x0 + hRef.current, y1 = fn(x1);
    const secant = (y1 - y0) / (x1 - x0);
    setRead({ x0, y0, slope: m, secant });
  };

  const W2X = (s, px, W) => s.cx + (px - W / 2) / s.ppu;
  const X2W = (s, x, W) => W / 2 + (x - s.cx) * s.ppu;
  const Y2W = (s, y, H) => H / 2 - (y - s.cy) * s.ppu;

  const onDraw = (ctx, s, env) => {
    const { W, H } = env;
    const fn = fnRef.current;
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);

    // adaptive grid
    const rawStep = 60 / s.ppu;
    const pow = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const step = [1, 2, 5, 10].map((m) => m * pow).find((v) => v >= rawStep) || pow;
    const xL = W2X(s, 0, W), xR = W2X(s, W, W);
    const yT = s.cy + (H / 2) / s.ppu, yB = s.cy - (H / 2) / s.ppu;
    ctx.strokeStyle = 'rgba(148,163,184,0.10)'; ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(148,163,184,0.6)'; ctx.font = '10px sans-serif';
    for (let gx = Math.ceil(xL / step) * step; gx <= xR; gx += step) {
      const px = X2W(s, gx, W);
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
      if (Math.abs(gx) > 1e-9) { ctx.textAlign = 'center'; ctx.fillText(`${+gx.toFixed(2)}`, px, Y2W(s, 0, H) + 12); }
    }
    for (let gy = Math.ceil(yB / step) * step; gy <= yT; gy += step) {
      const py = Y2W(s, gy, H);
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke();
      if (Math.abs(gy) > 1e-9) { ctx.textAlign = 'right'; ctx.fillText(`${+gy.toFixed(2)}`, X2W(s, 0, W) - 4, py + 3); }
    }
    // axes
    ctx.strokeStyle = 'rgba(226,232,240,0.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, Y2W(s, 0, H)); ctx.lineTo(W, Y2W(s, 0, H)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X2W(s, 0, W), 0); ctx.lineTo(X2W(s, 0, W), H); ctx.stroke();

    if (!fn) {
      ctx.fillStyle = '#f87171'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`⚠ ${compiled.error || 'Invalid function'}`, 14, 24);
      return;
    }

    // plot helper with discontinuity breaks
    const plot = (g, color, width) => {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
      let pen = false;
      for (let px = 0; px <= W; px += 1.5) {
        const x = W2X(s, px, W); const y = g(x); const py = Y2W(s, y, H);
        if (!Number.isFinite(y) || Math.abs(py) > 1e5) { pen = false; continue; }
        pen ? ctx.lineTo(px, py) : ctx.moveTo(px, py); pen = true;
      }
      ctx.stroke();
    };
    if (showRef.current.showDeriv) plot((x) => deriv(fn, x), 'rgba(56,189,248,0.75)', 1.8);
    plot(fn, '#34d399', 2.6);

    const x0 = s.x0, y0 = fn(x0), m = deriv(fn, x0);

    // secant → tangent
    if (showRef.current.showSecant) {
      const x1 = x0 + hRef.current, y1 = fn(x1);
      if (Number.isFinite(y1)) {
        const sm = (y1 - y0) / (x1 - x0);
        ctx.strokeStyle = 'rgba(244,114,182,0.9)'; ctx.lineWidth = 1.8; ctx.setLineDash([6, 4]);
        const sy = (x) => y0 + sm * (x - x0);
        ctx.beginPath(); ctx.moveTo(0, Y2W(s, sy(W2X(s, 0, W)), H)); ctx.lineTo(W, Y2W(s, sy(W2X(s, W, W)), H)); ctx.stroke();
        ctx.setLineDash([]);
        // second point
        const [sx, syp] = [X2W(s, x1, W), Y2W(s, y1, H)];
        ctx.fillStyle = '#f472b6'; ctx.beginPath(); ctx.arc(sx, syp, 6, 0, Math.PI * 2); ctx.fill();
      }
    }

    // tangent
    const tan = (x) => y0 + m * (x - x0);
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, Y2W(s, tan(W2X(s, 0, W)), H)); ctx.lineTo(W, Y2W(s, tan(W2X(s, W, W)), H)); ctx.stroke();

    // interactive point on f
    const [px, py] = [X2W(s, x0, W), Y2W(s, y0, H)];
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();

    // linked dot on derivative curve
    if (showRef.current.showDeriv) {
      const [dpx, dpy] = [px, Y2W(s, m, H)];
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(dpx, dpy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(56,189,248,0.5)'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(dpx, dpy); ctx.stroke(); ctx.setLineDash([]);
    }

    // legend
    ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#34d399'; ctx.fillText('f(x)', 12, 18);
    if (showRef.current.showDeriv) { ctx.fillStyle = '#38bdf8'; ctx.fillText("f '(x)", 48, 18); }
    ctx.fillStyle = '#f59e0b'; ctx.fillText('tangent', 92, 18);
  };

  const onPointer = (type, pt, s, env) => {
    const fn = fnRef.current;
    if (type === 'down') {
      if (fn) {
        const [px, py] = [X2W(s, s.x0, env.W), Y2W(s, fn(s.x0), env.H)];
        if (Math.hypot(pt.x - px, pt.y - py) < 18) { s.drag = 'point'; return true; }
      }
      s.drag = 'pan'; s.panStart = { x: pt.x, y: pt.y, cx: s.cx, cy: s.cy }; return true;
    }
    if (type === 'move' && s.drag) {
      if (s.drag === 'point') { s.x0 = W2X(s, pt.x, env.W); updateRead(s); }
      else if (s.drag === 'pan') {
        s.cx = s.panStart.cx - (pt.x - s.panStart.x) / s.ppu;
        s.cy = s.panStart.cy + (pt.y - s.panStart.y) / s.ppu;
      }
      return true;
    }
    if (type === 'up') { s.drag = null; return false; }
    return false;
  };

  // wheel zoom via native listener isn't wired through InteractiveCanvas, so
  // expose zoom buttons instead (keeps the engine contract untouched).
  const zoom = (factor) => { const s = lab.current; if (s) { s.ppu = Math.max(8, Math.min(200, s.ppu * factor)); } };
  const resetView = () => { const s = lab.current; if (s) { s.cx = 0; s.cy = 0; s.ppu = 60; } };

  const applyExpr = () => setExpr(input);

  const challenge = CHALLENGES[chIndex];
  const challengeWin = challengeOn && compiled.fn && challenge.ok(compiled.fn, read.x0);
  const gap = Math.abs(read.secant - read.slope);

  const chip = (active) => ({
    padding: '6px 11px', borderRadius: 9, fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer',
    fontFamily: 'inherit', border: `1px solid ${active ? 'var(--accent-blue)' : 'var(--card-border)'}`,
    background: active ? 'rgba(37,99,235,0.16)' : 'var(--bg-primary)',
    color: active ? 'var(--accent-blue)' : 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 5,
  });
  const Cell = ({ k, v, c }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: '0.74rem' }}>
      <span style={{ color: 'var(--text-muted)' }}>{k}</span><b style={{ color: c || 'var(--text-primary)' }}>{v}</b>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ position: 'relative' }}>
        <InteractiveCanvas onInit={onInit} onDraw={onDraw} onPointer={onPointer}
          running={running} resetKey={resetKey} height={height} cursor="crosshair" />

        <div style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(2,6,23,0.66)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: 12, padding: '9px 12px', color: '#e2e8f0', backdropFilter: 'blur(6px)', minWidth: 150 }}>
          <div style={{ fontSize: '0.64rem', color: '#93c5fd', fontWeight: 800, letterSpacing: '0.04em', marginBottom: 4 }}>AT THE POINT</div>
          <Cell k="x" v={fmt(read.x0)} />
          <Cell k="f(x)" v={fmt(read.y0)} c="#34d399" />
          <Cell k="f ′(x)" v={fmt(read.slope)} c="#f59e0b" />
          <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid rgba(148,163,184,0.2)' }}>
            <Cell k="secant slope" v={fmt(read.secant)} c="#f472b6" />
            <Cell k="→ tangent gap" v={fmt(gap, 3)} c={gap < 0.05 ? '#34d399' : '#94a3b8'} />
          </div>
          <div style={{ marginTop: 6, fontSize: '0.66rem', color: '#fbbf24' }}>
            y = {fmt(read.slope)}(x − {fmt(read.x0)}) + {fmt(read.y0)}
          </div>
        </div>

        {challengeOn && (
          <div style={{ position: 'absolute', top: 10, left: 10, background: challengeWin ? 'rgba(34,197,94,0.92)' : 'rgba(2,6,23,0.66)', border: `1px solid ${challengeWin ? '#22c55e' : 'rgba(148,163,184,0.25)'}`, borderRadius: 10, padding: '7px 11px', color: '#fff', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, maxWidth: '56%', backdropFilter: 'blur(6px)' }}>
            <Target size={13} /> {challengeWin ? 'Solved!' : challenge.text}
          </div>
        )}

        <div style={{ position: 'absolute', bottom: 10, left: 12, color: 'rgba(226,232,240,0.72)', fontSize: '0.66rem', display: 'flex', alignItems: 'center', gap: 5, pointerEvents: 'none' }}>
          <Hand size={11} /> Drag the orange point along f(x) · drag background to pan
        </div>
        <div style={{ position: 'absolute', bottom: 8, right: 8, display: 'flex', gap: 6 }}>
          <button onClick={() => zoom(1.2)} className="btn-icon" title="Zoom in"><ZoomIn size={16} /></button>
          <button onClick={() => zoom(1 / 1.2)} className="btn-icon" title="Zoom out"><ZoomIn size={16} style={{ transform: 'rotate(45deg)' }} /></button>
          <button onClick={resetView} className="btn-icon" title="Reset view"><RotateCcw size={16} /></button>
        </div>
      </div>

      {/* function input + presets */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: '1 1 220px', background: 'var(--bg-primary)', border: `1px solid ${compiled.error ? '#ef4444' : 'var(--card-border)'}`, borderRadius: 10, padding: '4px 4px 4px 10px' }}>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 700 }}>f(x) =</span>
          <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && applyExpr()}
            spellCheck={false}
            style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontFamily: 'monospace', fontSize: '0.85rem' }} />
          <button onClick={applyExpr} className="btn-primary" style={{ padding: '6px 12px', fontSize: '0.78rem' }}>Plot</button>
        </div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {PRESETS.map((p) => (
          <button key={p.label} onClick={() => { setInput(p.expr); setExpr(p.expr); }} style={chip(expr === p.expr)}>{p.label}</button>
        ))}
      </div>

      {/* secant slider + toggles */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <div style={{ flex: '1 1 240px', background: 'var(--bg-primary)', padding: '8px 12px', borderRadius: 11, border: '1px solid var(--card-border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: 4 }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Secant → tangent (h = distance of 2nd point)</span>
            <span style={{ color: '#f472b6', fontWeight: 800 }}>h = {fmt(h, 2)}</span>
          </div>
          <input type="range" min={0.05} max={3} step={0.05} value={h} onChange={(e) => setH(Number(e.target.value))} className="custom-slider" style={{ width: '100%' }} />
          <div style={{ fontSize: '0.66rem', color: gap < 0.05 ? '#34d399' : 'var(--text-muted)', marginTop: 3 }}>
            As h → 0 the secant slope {fmt(read.secant)} approaches the tangent slope {fmt(read.slope)}.
          </div>
        </div>
        <button onClick={() => setShowDeriv((v) => !v)} style={chip(showDeriv)}><TrendingUp size={13} /> f ′(x) curve</button>
        <button onClick={() => setShowSecant((v) => !v)} style={chip(showSecant)}>Secant line</button>
        <button onClick={() => { setChallengeOn((c) => !c); if (!challengeOn) setChIndex(Math.floor(Math.random() * CHALLENGES.length)); }} style={chip(challengeOn)}><Target size={13} /> Challenge</button>
        {challengeOn && <button onClick={() => setChIndex((i) => (i + 1) % CHALLENGES.length)} className="btn-outline" style={{ padding: '6px 10px', fontSize: '0.72rem' }}>Next</button>}
      </div>
    </div>
  );
};

export default Derivative;
