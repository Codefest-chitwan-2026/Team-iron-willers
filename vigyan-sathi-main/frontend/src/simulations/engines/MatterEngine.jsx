import React, { useEffect, useRef } from 'react';
import Matter from 'matter-js';

/**
 * Reusable Matter.js rigid-body engine wrapper.
 * Consumers pass a `setup(Matter, world, engine, { width, height })` callback
 * that builds bodies/constraints once. The engine owns the render/run loop
 * and fully tears itself down on unmount or when `resetKey` changes.
 */
const MatterEngine = ({ setup, running = true, resetKey = 0, height = 340, background = '#0b1220' }) => {
  const sceneRef = useRef(null);
  const runnerRef = useRef(null);

  useEffect(() => {
    const { Engine, Render, Runner, World } = Matter;
    const engine = Engine.create();
    const width = sceneRef.current.clientWidth || 600;

    const render = Render.create({
      element: sceneRef.current,
      engine,
      options: { width, height, wireframes: false, background },
    });

    const runner = Runner.create();
    runnerRef.current = runner;

    if (typeof setup === 'function') setup(Matter, engine.world, engine, { width, height });

    Render.run(render);
    Runner.run(runner, engine);

    const onResize = () => {
      const w = sceneRef.current ? sceneRef.current.clientWidth : width;
      render.canvas.width = w;
      render.options.width = w;
      Matter.Render.lookAt(render, Matter.Composite.allBodies(engine.world), { x: 40, y: 40 });
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      Runner.stop(runner);
      Render.stop(render);
      World.clear(engine.world, false);
      Engine.clear(engine);
      if (render.canvas) render.canvas.remove();
      render.textures = {};
    };
  }, [resetKey, height, background]);

  useEffect(() => {
    if (runnerRef.current) runnerRef.current.enabled = running;
  }, [running]);

  return <div ref={sceneRef} className="sim-canvas" style={{ height, overflow: 'hidden', borderRadius: '12px' }} />;
};

export default MatterEngine;
