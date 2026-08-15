import React, { useRef, useState } from 'react';
import InteractiveCanvas from '../engines/InteractiveCanvas';
import { Hand } from 'lucide-react';

export const controls = [];

const TWO_PI = Math.PI * 2;

const UnitCircle = ({ running, resetKey, height }) => {
  const sim = useRef(null);
  const [ui, setUi] = useState({ deg: 45, sin: 0.71, cos: 0.71, tan: 1 });

  const onInit = () => {
    const s = { theta: Math.PI / 4, dragging: false };
    sim.current = s;
    return s;
  };

  const pushUi = (theta) => {
    const a = ((theta % TWO_PI) + TWO_PI) % TWO_PI;
    setUi({ deg: Math.round((a * 180) / Math.PI), sin: +Math.sin(a).toFixed(2), cos: +Math.cos(a).toFixed(2), tan: +Math.tan(a).toFixed(2) });
  };

  const onFrame = (s) => {
    if (!s.dragging) { s.theta += 0.012; if ((s._acc = (s._acc || 0) + 1) > 5) { pushUi(s.theta); s._acc = 0; } }
  };

  const onDraw = (ctx, s, env) => {
    const { W, H } = env;
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);
    const cx = W * 0.24, cy = H / 2, R = Math.min(H * 0.36, 95);

    // axes for circle
    ctx.strokeStyle = 'rgba(148,163,184,0.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - R - 12, cy); ctx.lineTo(cx + R + 12, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - R - 12); ctx.lineTo(cx, cy + R + 12); ctx.stroke();
    // circle
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TWO_PI); ctx.stroke();

    const px = cx + R * Math.cos(s.theta), py = cy - R * Math.sin(s.theta);
    // projections
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#f87171'; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, cy); ctx.stroke();  // sin (vertical)
    ctx.strokeStyle = '#38bdf8'; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(cx, py); ctx.stroke();  // cos (horizontal)
    ctx.setLineDash([]);
    // radius
    ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
    // point
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(px, py, 7, 0, TWO_PI); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();

    // sine wave unrolling to the right
    const x0 = cx + R + 34, x1 = W - 16;
    const span = TWO_PI;
    const a0 = s.theta - span;
    ctx.strokeStyle = 'rgba(148,163,184,0.25)'; ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x1, cy); ctx.stroke();
    ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2.5; ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const a = a0 + (span * i) / 120;
      const x = x0 + ((x1 - x0) * i) / 120;
      const y = cy - Math.sin(a) * R;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    // tie line from circle point to wave start (current value at right end)
    const yNow = cy - Math.sin(s.theta) * R;
    ctx.strokeStyle = 'rgba(245,158,11,0.5)'; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x1, yNow); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(x1, yNow, 4, 0, TWO_PI); ctx.fill();
    ctx.fillStyle = 'rgba(148,163,184,0.7)'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('sin θ', x0, cy - R - 6);
  };

  const onPointer = (type, pt, s, env) => {
    const cx = env.W * 0.24, cy = env.H / 2, R = Math.min(env.H * 0.36, 95);
    const px = cx + R * Math.cos(s.theta), py = cy - R * Math.sin(s.theta);
    if (type === 'down') {
      if (Math.hypot(pt.x - px, pt.y - py) < 26 || Math.hypot(pt.x - cx, pt.y - cy) < R + 16) { s.dragging = true; s.theta = Math.atan2(cy - pt.y, pt.x - cx); pushUi(s.theta); return true; }
      return false;
    }
    if (type === 'move' && s.dragging) { s.theta = Math.atan2(cy - pt.y, pt.x - cx); pushUi(s.theta); return false; }
    if (type === 'up') { s.dragging = false; return false; }
    return false;
  };

  return (
    <div style={{ position: 'relative' }}>
      <InteractiveCanvas onInit={onInit} onFrame={onFrame} onDraw={onDraw} onPointer={onPointer}
        running={running} resetKey={resetKey} height={height} cursor="grab" />
      <div style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(2,6,23,0.62)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: '12px', padding: '10px 12px', color: '#e2e8f0', fontSize: '0.74rem', backdropFilter: 'blur(6px)', minWidth: '110px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '14px' }}><span>θ</span><b>{ui.deg}°</b></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '14px', color: '#f87171' }}><span>sin</span><b>{ui.sin}</b></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '14px', color: '#38bdf8' }}><span>cos</span><b>{ui.cos}</b></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '14px' }}><span>tan</span><b>{Math.abs(ui.tan) > 40 ? '∞' : ui.tan}</b></div>
      </div>
      <div style={{ position: 'absolute', bottom: 10, left: 12, color: 'rgba(226,232,240,0.75)', fontSize: '0.68rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
        <Hand size={12} /> Drag the point around the circle, watch the sine wave draw itself.
      </div>
    </div>
  );
};

export default UnitCircle;
