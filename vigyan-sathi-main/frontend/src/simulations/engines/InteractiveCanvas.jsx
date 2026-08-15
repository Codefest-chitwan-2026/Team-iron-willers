import React, { useEffect, useRef } from 'react';

/**
 * InteractiveCanvas, the engine behind the "premium" simulations.
 *
 * Unlike the older draw(params) engines, this one is built for *direct
 * manipulation*: it hands the simulation a mutable `state` object, a render
 * loop, and real pointer events (mouse + touch) in CSS-pixel canvas space, so
 * a sim can let the user grab a cannon, drag a charge, or throw a bob.
 *
 * Callbacks (all optional):
 *   onInit(env)                 -> returns the initial mutable state object.
 *                                  Re-run on mount and whenever resetKey changes.
 *   onFrame(state, env)         -> physics step; env.dt is seconds since last frame.
 *                                  Only called while `running`.
 *   onDraw(ctx, state, env)     -> render every frame.
 *   onPointer(type, pt, state, env) -> type is 'down' | 'move' | 'up';
 *                                  pt = { x, y } in CSS px. Return true from a
 *                                  'down' handler to capture the pointer for dragging.
 *
 * env = { W, H, dt, pointer: { x, y, down } }
 */
const InteractiveCanvas = ({
  onInit, onFrame, onDraw, onPointer,
  running = true, resetKey = 0, height = 340,
  background = '#0b1220', cursor = 'default', style = {},
}) => {
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const envRef = useRef({ W: 0, H: 0, dt: 0, pointer: { x: 0, y: 0, down: false } });

  // Keep the latest callbacks in refs so the render loop is set up once.
  const cbRef = useRef({});
  cbRef.current = { onInit, onFrame, onDraw, onPointer };
  const runningRef = useRef(running);
  runningRef.current = running;

  // (Re)initialise the simulation state on mount and on resetKey change.
  useEffect(() => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    envRef.current.W = rect.width || 600;
    envRef.current.H = height;
    stateRef.current = cbRef.current.onInit ? cbRef.current.onInit(envRef.current) : {};
  }, [resetKey, height]);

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
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const env = envRef.current;
      env.W = rect.width; env.H = rect.height; env.dt = dt;

      ctx.clearRect(0, 0, env.W, env.H);
      if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, env.W, env.H); }

      if (stateRef.current) {
        if (runningRef.current && cbRef.current.onFrame) cbRef.current.onFrame(stateRef.current, env);
        if (cbRef.current.onDraw) cbRef.current.onDraw(ctx, stateRef.current, env);
      }
    };
    raf = requestAnimationFrame(loop);

    const toLocal = (e) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const handle = (type) => (e) => {
      const pt = toLocal(e);
      const env = envRef.current;
      env.pointer.x = pt.x; env.pointer.y = pt.y;
      if (type === 'down') env.pointer.down = true;
      if (type === 'up') env.pointer.down = false;
      if (cbRef.current.onPointer && stateRef.current) {
        const captured = cbRef.current.onPointer(type, pt, stateRef.current, env);
        if (type === 'down' && captured) {
          try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        }
      }
    };
    const onDown = handle('down');
    const onMove = handle('move');
    const onUp = handle('up');
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
    };
  }, [background]);

  return (
    <canvas
      ref={canvasRef}
      className="sim-canvas"
      style={{ height, touchAction: 'none', cursor, ...style }}
    />
  );
};

export default InteractiveCanvas;
