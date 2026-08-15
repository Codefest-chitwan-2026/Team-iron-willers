import React, { useRef, useState, useEffect } from 'react';
import InteractiveCanvas from '../engines/InteractiveCanvas';
import { MousePointer2, Circle, Zap, Trash2, X, Info } from 'lucide-react';

// No generic slider controls — this sim owns its own drawing + property panel.
export const controls = [];

/* ------------------------------------------------------------------ *
 *  Geometry / optics helpers
 * ------------------------------------------------------------------ */

const norm = (x, y) => {
  const d = Math.hypot(x, y) || 1;
  return [x / d, y / d];
};

// Tangent (along the drawn line) + normal (perpendicular, rotated -90°)
const axes = (ax, ay, bx, by) => {
  const [tux, tuy] = norm(bx - ax, by - ay);
  const nux = tuy, nuy = -tux;
  return { tux, tuy, nux, nuy, cx: (ax + bx) / 2, cy: (ay + by) / 2 };
};

// Intersect ray O + t*D (t>0) with finite segment A-B. Returns {t, s, x, y} or null.
const rayVsSegment = (ox, oy, dx, dy, ax, ay, bx, by) => {
  const ex = bx - ax, ey = by - ay;
  const denom = dx * ey - dy * ex;
  if (Math.abs(denom) < 1e-9) return null;
  const t = ((ax - ox) * ey - (ay - oy) * ex) / denom;
  const s = ((ax - ox) * dy - (ay - oy) * dx) / denom;
  if (t > 0.6 && s >= 0 && s <= 1) return { t, s, x: ox + dx * t, y: oy + dy * t };
  return null;
};

// Where a ray exits the canvas rectangle.
const rayVsBounds = (ox, oy, dx, dy, W, H) => {
  let tmax = Infinity;
  const cands = [];
  if (dx > 1e-9) cands.push((W - ox) / dx);
  if (dx < -1e-9) cands.push((0 - ox) / dx);
  if (dy > 1e-9) cands.push((H - oy) / dy);
  if (dy < -1e-9) cands.push((0 - oy) / dy);
  for (const t of cands) if (t > 0 && t < tmax) tmax = t;
  if (!isFinite(tmax)) tmax = Math.max(W, H) * 2;
  return { x: ox + dx * tmax, y: oy + dy * tmax };
};

// Ideal thin-lens refraction (exact, not just paraxial): all rays parallel to
// the axis converge to the focal point; rays through the centre pass straight.
const refractThroughLens = (dx, dy, hitX, hitY, lens) => {
  const { tux, tuy, nux, nuy, cx, cy } = axes(lens.ax, lens.ay, lens.bx, lens.by);
  const y = (hitX - cx) * tux + (hitY - cy) * tuy; // height along the lens
  const Dn = dx * nux + dy * nuy;                  // axial component
  const Dt = dx * tux + dy * tuy;                  // transverse component
  if (Math.abs(Dn) < 1e-6) return [dx, dy];
  const f = lens.focal;
  const Tx = f * Math.sign(Dn);
  const Ty = (Dt / Dn) * Tx;
  const [oa, ot] = norm(Tx, Ty - y);
  return [oa * nux + ot * tux, oa * nuy + ot * tuy];
};

const traceRay = (startX, startY, dirX, dirY, lenses, W, H) => {
  let ox = startX, oy = startY, dx = dirX, dy = dirY;
  const pts = [{ x: ox, y: oy }];
  for (let bounce = 0; bounce < 6; bounce++) {
    let best = null;
    for (const lens of lenses) {
      const hit = rayVsSegment(ox, oy, dx, dy, lens.ax, lens.ay, lens.bx, lens.by);
      if (hit && (!best || hit.t < best.t)) best = { ...hit, lens };
    }
    if (!best) { pts.push(rayVsBounds(ox, oy, dx, dy, W, H)); break; }
    pts.push({ x: best.x, y: best.y });
    const [ndx, ndy] = refractThroughLens(dx, dy, best.x, best.y, best.lens);
    ox = best.x; oy = best.y; dx = ndx; dy = ndy;
  }
  return pts;
};

const distToSeg = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx, cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
};

const RAY_COUNT = 13;
let uid = 1;

/* ------------------------------------------------------------------ *
 *  Component
 * ------------------------------------------------------------------ */

const RayOptics = ({ running, resetKey, height }) => {
  const sim = useRef(null);
  const [ui, setUi] = useState({ tool: 'select', selectedId: null, selType: null, focal: 150, intensity: 0.5, counts: { lens: 0, beam: 0 } });

  const notifyCounts = () => {
    const s = sim.current;
    if (!s) return;
    const lens = s.objects.filter((o) => o.type === 'lens').length;
    const beam = s.objects.filter((o) => o.type === 'beam').length;
    setUi((u) => ({ ...u, counts: { lens, beam } }));
  };

  const onInit = (env) => {
    const W = env.W, H = env.H;
    const objects = [
      { id: uid++, type: 'beam', ax: W * 0.14, ay: H * 0.22, bx: W * 0.14, by: H * 0.62, intensity: 0.5 },
      { id: uid++, type: 'lens', ax: W * 0.42, ay: H * 0.18, bx: W * 0.42, by: H * 0.66, focal: 150 },
    ];
    const s = { objects, tool: 'select', drawStart: null, drawCur: null, dragId: null, dragMode: null, dragOff: null };
    sim.current = s;
    setUi((u) => ({ ...u, tool: 'select', selectedId: null, selType: null, counts: { lens: 1, beam: 1 } }));
    return s;
  };

  const onDraw = (ctx, s, env) => {
    const { W, H } = env;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);

    const lenses = s.objects.filter((o) => o.type === 'lens');
    const beams = s.objects.filter((o) => o.type === 'beam');

    // Rays first, underneath the optical elements.
    for (const beam of beams) {
      const { nux, nuy } = axes(beam.ax, beam.ay, beam.bx, beam.by);
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.25 + beam.intensity * 0.65})`;
      ctx.lineWidth = 1;
      for (let i = 0; i < RAY_COUNT; i++) {
        const t = (i + 0.5) / RAY_COUNT;
        const sx = beam.ax + (beam.bx - beam.ax) * t;
        const sy = beam.ay + (beam.by - beam.ay) * t;
        const pts = traceRay(sx, sy, nux, nuy, lenses, W, H);
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.stroke();
      }
    }

    // Lenses
    for (const lens of lenses) {
      const selected = s.selectedId === lens.id;
      const { tux, tuy, nux, nuy, cx, cy } = axes(lens.ax, lens.ay, lens.bx, lens.by);
      drawArrowLine(ctx, lens.ax, lens.ay, lens.bx, lens.by, selected ? '#67e8f9' : '#22d3ee', selected ? 3 : 2.5);

      // focal point markers along the optical axis
      const f = lens.focal;
      ctx.fillStyle = '#e879f9';
      [1, -1].forEach((sgn) => {
        const fx = cx + nux * f * sgn, fy = cy + nuy * f * sgn;
        ctx.beginPath(); ctx.arc(fx, fy, 3, 0, Math.PI * 2); ctx.fill();
      });
      ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, Math.PI * 2); ctx.fillStyle = '#f472b6'; ctx.fill();
    }

    // Beams (drawn on top of their own rays so the source reads clearly)
    for (const beam of beams) {
      const selected = s.selectedId === beam.id;
      drawArrowLine(ctx, beam.ax, beam.ay, beam.bx, beam.by, selected ? '#86efac' : '#4ade80', selected ? 3 : 2.5);
    }

    // Live preview while drawing a new element
    if (s.drawStart && s.drawCur) {
      const color = s.tool === 'lens' ? '#22d3ee' : '#4ade80';
      ctx.setLineDash([6, 4]);
      drawArrowLine(ctx, s.drawStart.x, s.drawStart.y, s.drawCur.x, s.drawCur.y, color, 2);
      ctx.setLineDash([]);
    }
  };

  const drawArrowLine = (ctx, ax, ay, bx, by, color, w) => {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    const ang = Math.atan2(by - ay, bx - ax);
    const cap = (x, y, a) => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7 * Math.cos(a - 0.5), y - 7 * Math.sin(a - 0.5));
      ctx.lineTo(x - 7 * Math.cos(a + 0.5), y - 7 * Math.sin(a + 0.5));
      ctx.closePath(); ctx.fill();
    };
    cap(bx, by, ang);
    cap(ax, ay, ang + Math.PI);
  };

  const hitTest = (s, pt) => {
    for (let i = s.objects.length - 1; i >= 0; i--) {
      const o = s.objects[i];
      if (Math.hypot(pt.x - o.ax, pt.y - o.ay) < 10) return { obj: o, mode: 'a' };
      if (Math.hypot(pt.x - o.bx, pt.y - o.by) < 10) return { obj: o, mode: 'b' };
      if (distToSeg(pt.x, pt.y, o.ax, o.ay, o.bx, o.by) < 8) return { obj: o, mode: 'move' };
    }
    return null;
  };

  const selectObject = (o) => {
    setUi((u) => ({
      ...u,
      selectedId: o.id,
      selType: o.type,
      focal: o.type === 'lens' ? o.focal : u.focal,
      intensity: o.type === 'beam' ? o.intensity : u.intensity,
    }));
  };

  const onPointer = (type, pt, s) => {
    if (type === 'down') {
      if (s.tool === 'lens' || s.tool === 'beam') {
        s.drawStart = { x: pt.x, y: pt.y };
        s.drawCur = { x: pt.x, y: pt.y };
        return true;
      }
      const hit = hitTest(s, pt);
      if (hit) {
        s.dragId = hit.obj.id; s.dragMode = hit.mode;
        s.dragOff = { x: pt.x - hit.obj.ax, y: pt.y - hit.obj.ay, x2: pt.x - hit.obj.bx, y2: pt.y - hit.obj.by };
        s.selectedId = hit.obj.id;
        selectObject(hit.obj);
        return true;
      }
      s.selectedId = null;
      setUi((u) => ({ ...u, selectedId: null, selType: null }));
      return false;
    }
    if (type === 'move') {
      if (s.drawStart) { s.drawCur = { x: pt.x, y: pt.y }; return false; }
      if (s.dragId != null) {
        const o = s.objects.find((x) => x.id === s.dragId);
        if (!o) return false;
        if (s.dragMode === 'move') {
          o.ax = pt.x - s.dragOff.x; o.ay = pt.y - s.dragOff.y;
          o.bx = pt.x - s.dragOff.x2; o.by = pt.y - s.dragOff.y2;
        } else if (s.dragMode === 'a') { o.ax = pt.x; o.ay = pt.y; }
        else if (s.dragMode === 'b') { o.bx = pt.x; o.by = pt.y; }
      }
      return false;
    }
    if (type === 'up') {
      if (s.drawStart) {
        const a = s.drawStart, b = s.drawCur;
        if (Math.hypot(b.x - a.x, b.y - a.y) > 12) {
          const obj = s.tool === 'lens'
            ? { id: uid++, type: 'lens', ax: a.x, ay: a.y, bx: b.x, by: b.y, focal: 150 }
            : { id: uid++, type: 'beam', ax: a.x, ay: a.y, bx: b.x, by: b.y, intensity: 0.5 };
          s.objects.push(obj);
          s.selectedId = obj.id;
          s.tool = 'select';
          selectObject(obj);
          setUi((u) => ({ ...u, tool: 'select' }));
          notifyCounts();
        }
        s.drawStart = null; s.drawCur = null;
      }
      s.dragId = null; s.dragMode = null;
      return false;
    }
    return false;
  };

  const setTool = (t) => {
    if (sim.current) sim.current.tool = t;
    setUi((u) => ({ ...u, tool: t, selectedId: null, selType: null }));
    if (sim.current) sim.current.selectedId = null;
  };

  const updateFocal = (val) => {
    setUi((u) => ({ ...u, focal: val }));
    const o = sim.current?.objects.find((x) => x.id === ui.selectedId);
    if (o) o.focal = val;
  };
  const updateIntensity = (val) => {
    setUi((u) => ({ ...u, intensity: val }));
    const o = sim.current?.objects.find((x) => x.id === ui.selectedId);
    if (o) o.intensity = val;
  };

  const deleteSelected = () => {
    const s = sim.current; if (!s || ui.selectedId == null) return;
    s.objects = s.objects.filter((o) => o.id !== ui.selectedId);
    s.selectedId = null;
    setUi((u) => ({ ...u, selectedId: null, selType: null }));
    notifyCounts();
  };

  const clearAll = () => {
    const s = sim.current; if (!s) return;
    s.objects = []; s.selectedId = null;
    setUi((u) => ({ ...u, selectedId: null, selType: null }));
    notifyCounts();
  };

  // Delete / Escape keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && ui.selectedId != null) { e.preventDefault(); deleteSelected(); }
      if (e.key === 'Escape') setTool('select');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui.selectedId]);

  const toolBtn = (id, label, Icon) => (
    <button
      onClick={() => setTool(id)}
      style={{
        display: 'flex', alignItems: 'center', gap: '6px', padding: '7px 12px',
        borderRadius: '8px', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer',
        fontFamily: 'inherit', border: '1px solid ' + (ui.tool === id ? '#0891b2' : 'var(--card-border)'),
        background: ui.tool === id ? '#0891b2' : 'var(--bg-primary)',
        color: ui.tool === id ? '#fff' : 'var(--text-secondary)',
      }}
    >
      <Icon size={14} /> {label}
    </button>
  );

  const cursor = ui.tool === 'select' ? 'default' : 'crosshair';

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
        {toolBtn('select', 'Select', MousePointer2)}
        {toolBtn('lens', 'Lens', Circle)}
        {toolBtn('beam', 'Beam', Zap)}
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
          {ui.counts.lens} lens · {ui.counts.beam} beam
        </span>
        <button onClick={clearAll} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 10px', borderRadius: '8px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: '1px solid var(--card-border)', background: 'var(--bg-primary)', color: 'var(--text-secondary)' }}>
          <Trash2 size={12} /> Clear
        </button>
      </div>

      {ui.tool !== 'select' && (
        <div style={{ position: 'absolute', top: 46, left: '50%', transform: 'translateX(-50%)', zIndex: 2, background: 'rgba(2,6,23,0.7)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: '8px', padding: '5px 10px', fontSize: '0.7rem', color: '#e2e8f0', backdropFilter: 'blur(6px)' }}>
          Click and drag on the canvas to draw a {ui.tool === 'lens' ? 'lens' : 'beam'}
        </div>
      )}

      <InteractiveCanvas
        onInit={onInit}
        onDraw={onDraw}
        onPointer={onPointer}
        running={running}
        resetKey={resetKey}
        height={height}
        background="#000"
        cursor={cursor}
      />

      {ui.selectedId != null && ui.selType === 'lens' && (
        <div style={panelStyle}>
          <span style={{ fontWeight: 800, color: '#67e8f9', fontSize: '0.78rem' }}>Ideal Lens</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            Focal length <Info size={11} style={{ opacity: 0.6 }} />
          </span>
          <input type="number" value={Math.round(ui.focal)} onChange={(e) => updateFocal(Number(e.target.value) || 0)}
            style={numInputStyle} />
          <input type="range" min={20} max={400} value={ui.focal}
            onChange={(e) => updateFocal(Number(e.target.value))} className="custom-slider" style={{ flex: 1, minWidth: '90px' }} />
          <button onClick={deleteSelected} style={iconBtnStyle}><Trash2 size={14} /></button>
          <button onClick={() => setTool('select')} style={iconBtnStyle}><X size={14} /></button>
        </div>
      )}

      {ui.selectedId != null && ui.selType === 'beam' && (
        <div style={panelStyle}>
          <span style={{ fontWeight: 800, color: '#86efac', fontSize: '0.78rem' }}>Beam</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            Brightness <Info size={11} style={{ opacity: 0.6 }} />
          </span>
          <input type="number" step="0.05" value={ui.intensity} onChange={(e) => updateIntensity(Number(e.target.value) || 0)}
            style={numInputStyle} />
          <input type="range" min={0.05} max={1} step={0.05} value={ui.intensity}
            onChange={(e) => updateIntensity(Number(e.target.value))} className="custom-slider" style={{ flex: 1, minWidth: '90px' }} />
          <button onClick={deleteSelected} style={iconBtnStyle}><Trash2 size={14} /></button>
          <button onClick={() => setTool('select')} style={iconBtnStyle}><X size={14} /></button>
        </div>
      )}
    </div>
  );
};

const panelStyle = {
  display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap',
  marginTop: '8px', padding: '9px 12px', borderRadius: '10px',
  background: 'rgba(15,23,42,0.85)', border: '1px solid rgba(148,163,184,0.25)',
};

const numInputStyle = {
  width: '58px', padding: '4px 6px', borderRadius: '6px', border: '1px solid var(--card-border)',
  background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.75rem', fontFamily: 'inherit',
};

const iconBtnStyle = {
  border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px',
  display: 'flex', alignItems: 'center',
};

export default RayOptics;
