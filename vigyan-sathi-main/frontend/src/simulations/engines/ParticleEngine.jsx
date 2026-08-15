import React, { useEffect, useRef } from 'react';

/**
 * Reusable 2D particle-system engine on a plain canvas.
 * `init(params)` -> particle array (runs on mount and on resetKey change).
 * `step(particles, dt, params, { W, H })` mutates particles each tick.
 * `draw(ctx, particles, W, H, params)` renders each tick.
 */
const ParticleEngine = ({ init, step, draw, running = true, resetKey = 0, params = {}, height = 340 }) => {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const paramsRef = useRef(params);
  paramsRef.current = params;
  const runningRef = useRef(running);
  runningRef.current = running;

  useEffect(() => {
    particlesRef.current = typeof init === 'function' ? init(paramsRef.current) : [];
  }, [resetKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let raf;
    let last = performance.now();

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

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

      if (runningRef.current && typeof step === 'function') {
        step(particlesRef.current, dt, paramsRef.current, { W, H });
      }
      if (typeof draw === 'function') {
        draw(ctx, particlesRef.current, W, H, paramsRef.current);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [step, draw]);

  return <canvas ref={canvasRef} className="sim-canvas" style={{ height }} />;
};

export default ParticleEngine;
