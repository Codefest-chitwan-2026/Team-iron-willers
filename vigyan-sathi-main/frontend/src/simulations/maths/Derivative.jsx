import React, { useRef, useState } from 'react';
import InteractiveCanvas from '../engines/InteractiveCanvas';
import { Hand } from 'lucide-react';

export const controls = [];

const XMIN = -6, XMAX = 6, YMIN = -4.5, YMAX = 4.5;
const f = (x) => 0.14 * x * x * x - 1.1 * x;
const df = (x) => 0.42 * x * x - 1.1;

const Derivative = ({ running, resetKey, height }) => {
  const sim = useRef(null);
  const [ui, setUi] = useState({ x0: 1, slope: +df(1).toFixed(2) });

  const onInit = () => { const s = { x0: 1, dragging: false }; sim.current = s; return s; };

  const toPx = (x, y, W, H) => [((x - XMIN) / (XMAX - XMIN)) * W, H - ((y - YMIN) / (YMAX - YMIN)) * H];
  const fromPxX = (px, W) => XMIN + (px / W) * (XMAX - XMIN);

  const onDraw = (ctx, s, env) => {
    const { W, H } = env;
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);

    // grid + axes
    ctx.strokeStyle = 'rgba(148,163,184,0.12)'; ctx.lineWidth = 1;
    for (let x = Math.ceil(XMIN); x <= XMAX; x++) { const [px] = toPx(x, 0, W, H); ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke(); }
    for (let y = Math.ceil(YMIN); y <= YMAX; y++) { const [, py] = toPx(0, y, W, H); ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(226,232,240,0.4)'; ctx.lineWidth = 1.3;
    const [, oy] = toPx(0, 0, W, H); const [ox] = toPx(0, 0, W, H);
    ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(W, oy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox, H); ctx.stroke();

    const plot = (fn, color, w) => {
      ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath();
      for (let x = XMIN; x <= XMAX; x += 0.05) { const [px, py] = toPx(x, fn(x), W, H); x === XMIN ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
      ctx.stroke();
    };
    // derivative curve (faint blue) + main curve (emerald)
    plot(df, 'rgba(56,189,248,0.55)', 1.8);
    plot(f, '#059669', 2.6);

    // tangent
    const x0 = s.x0, y0 = f(x0), m = df(x0);
    const tan = (x) => y0 + m * (x - x0);
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.beginPath();
    const [tx0, ty0] = toPx(XMIN, tan(XMIN), W, H); const [tx1, ty1] = toPx(XMAX, tan(XMAX), W, H);
    ctx.moveTo(tx0, ty0); ctx.lineTo(tx1, ty1); ctx.stroke();

    // point on f
    const [px, py] = toPx(x0, y0, W, H);
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
    // moving dot on f'
    const [dpx, dpy] = toPx(x0, m, W, H);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(dpx, dpy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(56,189,248,0.5)';
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(dpx, dpy); ctx.stroke(); ctx.setLineDash([]);

    // legend
    ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#059669'; ctx.fillText('f(x)', 12, 18);
    ctx.fillStyle = '#38bdf8'; ctx.fillText("f '(x) = slope", 52, 18);
  };

  const onPointer = (type, pt, s, env) => {
    if (type === 'down' || (type === 'move' && s.dragging)) {
      if (type === 'down') s.dragging = true;
      let x0 = fromPxX(pt.x, env.W);
      x0 = Math.max(XMIN + 0.3, Math.min(XMAX - 0.3, x0));
      s.x0 = x0;
      setUi({ x0: +x0.toFixed(2), slope: +df(x0).toFixed(2) });
      return true;
    }
    if (type === 'up') { s.dragging = false; return false; }
    return false;
  };

  return (
    <div style={{ position: 'relative' }}>
      <InteractiveCanvas onInit={onInit} onDraw={onDraw} onPointer={onPointer}
        running={running} resetKey={resetKey} height={height} cursor="ew-resize" />
      <div style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(2,6,23,0.62)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: '12px', padding: '10px 12px', color: '#e2e8f0', fontSize: '0.74rem', backdropFilter: 'blur(6px)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}><span>x₀</span><b>{ui.x0}</b></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', color: '#fbbf24' }}><span>slope f′</span><b>{ui.slope}</b></div>
      </div>
      <div style={{ position: 'absolute', bottom: 10, left: 12, color: 'rgba(226,232,240,0.75)', fontSize: '0.68rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
        <Hand size={12} /> Drag the point along the curve, the tangent slope traces the derivative f′(x).
      </div>
    </div>
  );
};

export default Derivative;
