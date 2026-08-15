import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Reusable Three.js scene wrapper.
 * `setup({ THREE, scene, camera, renderer })` runs once to build the scene.
 * `onFrame({ THREE, scene, camera, renderer }, t)` runs every animation
 * frame while `running` is true. Fully tears down on unmount/resetKey change.
 *
 * OPTIONAL ORBIT CONTROLS (additive, off by default):
 *   orbit={true}                 -> user can drag to orbit, wheel/pinch to zoom.
 *   cameraStart={{ radius, theta, phi }}  -> initial spherical camera pose
 *                                            (theta = azimuth rad, phi = polar rad).
 *   minRadius / maxRadius        -> zoom clamps.
 * When orbit is false the camera is left entirely to `setup`, so every
 * existing simulation keeps its exact previous behaviour.
 */
const ThreeEngine = ({
  setup, onFrame, running = true, resetKey = 0, height = 340, background = '#0b1220',
  orbit = false, cameraStart = null, minRadius = 3, maxRadius = 22,
}) => {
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

    // ---- optional orbit controls -------------------------------------------
    const sph = {
      radius: cameraStart?.radius ?? 6,
      theta: cameraStart?.theta ?? 0.6,   // azimuth
      phi: cameraStart?.phi ?? 1.1,       // polar (from +Y)
      tRadius: cameraStart?.radius ?? 6,
      tTheta: cameraStart?.theta ?? 0.6,
      tPhi: cameraStart?.phi ?? 1.1,
    };
    const pointers = new Map();
    let pinchStart = 0;
    let cleanupOrbit = () => {};

    const applyCamera = () => {
      const { radius, theta, phi } = sph;
      camera.position.set(
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.cos(theta),
      );
      camera.lookAt(0, 0, 0);
    };

    if (orbit) {
      const el = renderer.domElement;
      el.style.touchAction = 'none';
      el.style.cursor = 'grab';

      const onDown = (e) => {
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        el.style.cursor = 'grabbing';
        try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      };
      const onMove = (e) => {
        if (!pointers.has(e.pointerId)) return;
        const prev = pointers.get(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (pointers.size === 1) {
          const dx = e.clientX - prev.x;
          const dy = e.clientY - prev.y;
          sph.tTheta -= dx * 0.008;
          sph.tPhi -= dy * 0.008;
          sph.tPhi = Math.max(0.15, Math.min(Math.PI - 0.15, sph.tPhi));
        } else if (pointers.size === 2) {
          const pts = [...pointers.values()];
          const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (pinchStart) sph.tRadius *= pinchStart / d;
          sph.tRadius = Math.max(minRadius, Math.min(maxRadius, sph.tRadius));
          pinchStart = d;
        }
      };
      const onUp = (e) => {
        pointers.delete(e.pointerId);
        if (pointers.size < 2) pinchStart = 0;
        if (pointers.size === 0) el.style.cursor = 'grab';
      };
      const onWheel = (e) => {
        e.preventDefault();
        sph.tRadius *= 1 + Math.sign(e.deltaY) * 0.08;
        sph.tRadius = Math.max(minRadius, Math.min(maxRadius, sph.tRadius));
      };

      el.addEventListener('pointerdown', onDown);
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerup', onUp);
      el.addEventListener('pointercancel', onUp);
      el.addEventListener('wheel', onWheel, { passive: false });

      cleanupOrbit = () => {
        el.removeEventListener('pointerdown', onDown);
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerup', onUp);
        el.removeEventListener('pointercancel', onUp);
        el.removeEventListener('wheel', onWheel);
      };
      applyCamera();
    }

    const ctx = { THREE, scene, camera, renderer };
    if (typeof setup === 'function') setup(ctx);

    let raf;
    let t = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (orbit) {
        sph.radius += (sph.tRadius - sph.radius) * 0.15;
        sph.theta += (sph.tTheta - sph.theta) * 0.18;
        sph.phi += (sph.tPhi - sph.phi) * 0.18;
        applyCamera();
      }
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
      cleanupOrbit();
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, [resetKey, height, background, orbit]);

  return <div ref={mountRef} className="sim-canvas" style={{ height, borderRadius: '12px', overflow: 'hidden' }} />;
};

export default ThreeEngine;
