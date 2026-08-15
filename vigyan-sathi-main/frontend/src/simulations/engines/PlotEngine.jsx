import React, { useEffect, useRef } from 'react';

/**
 * Reusable 2D graph engine. Gives the consumer a `draw(ctx, helpers, params, t)`
 * callback where `helpers` exposes `toPx(x, y)` (data -> pixel space), an
 * `axes()` gridline/origin renderer, and the current pixel dimensions.
 */
const PlotEngine = ({ draw, running = true, resetKey = 0, params = {}, height = 340, xRange = [-10, 10], yRange = [-10, 10] }) => {
  const canvasRef = useRef(null);
  const paramsRef = useRef(params);
  paramsRef.current = params;
  const runningRef = useRef(running);
  runningRef.current = running;
  const tRef = useRef(0);

  useEffect(() => { tRef.current = 0; }, [resetKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let raf;
    let last = performance.now();

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (runningRef.current) tRef.current += dt;

      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = rect.width, H = rect.height;
      ctx.clearRect(0, 0, W, H);

      const [xMin, xMax] = xRange, [yMin, yMax] = yRange;
      const toPx = (x, y) => [
        ((x - xMin) / (xMax - xMin)) * W,
        H - ((y - yMin) / (yMax - yMin)) * H,
      ];

      const axes = () => {
        ctx.fillStyle = '#0b1220';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(148,163,184,0.25)';
        ctx.lineWidth = 1;
        for (let gx = Math.ceil(xMin); gx <= xMax; gx++) {
          const [px] = toPx(gx, 0);
          ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
        }
        for (let gy = Math.ceil(yMin); gy <= yMax; gy++) {
          const [, py] = toPx(0, gy);
          ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(226,232,240,0.55)';
        ctx.lineWidth = 1.5;
        const [ox, oy] = toPx(0, 0);
        ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(W, oy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox, H); ctx.stroke();
      };

      if (typeof draw === 'function') {
        draw(ctx, { toPx, axes, W, H, xRange, yRange }, paramsRef.current, tRef.current);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [draw, xRange, yRange]);

  return <canvas ref={canvasRef} className="sim-canvas" style={{ height }} />;
};

export default PlotEngine;
