import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const ThreeEngine = ({ setup, onFrame, running = true, resetKey = 0, height = 340, background = '#0b1220' }) => {
  const mountRef = useRef(null);
  const runningRef = useRef(running);
  runningRef.current = running;

  useEffect(() => {
    const mount = mountRef.current;
    const width = mount.clientWidth || 600;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(background);
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 2, 6);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x222233, 1.2));
    const dir = new THREE.DirectionalLight(0xffffff, 0.8);
    dir.position.set(4, 6, 4);
    scene.add(dir);

    const ctx = { THREE, scene, camera, renderer };
    if (typeof setup === 'function') setup(ctx);

    let raf;
    let t = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (runningRef.current) {
        t += 0.016;
        if (typeof onFrame === 'function') onFrame(ctx, t);
      }
      renderer.render(scene, camera);
    };
    loop();

    const onResize = () => {
      const w = mount.clientWidth || 600;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, [resetKey, height, background]);

  return <div ref={mountRef} className="sim-canvas" style={{ height, borderRadius: '12px', overflow: 'hidden' }} />;
};

export default ThreeEngine;
