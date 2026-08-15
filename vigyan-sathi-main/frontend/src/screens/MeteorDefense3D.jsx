import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  Orbit,
  Target,
  HelpCircle,
  Maximize2,
  Minimize2,
  Send,
  CheckCircle2,
  XCircle,
  Hourglass,
} from 'lucide-react';

const METEOR_START_Y = 15;
const METEOR_X = -3.5;
const METEOR_Z = -2;

const MeteorDefense3D = ({
  question = 'Type the one-word answer before the meteor strikes!',
  answer = '',
  options = [],
  questionIndex = 1,
  totalQuestions = 5,
  savedCount = 0,
  state = 'playing', // playing | correct | gameover | idle
  resetKey = 0,
  onAnswer,
  onReady,
  onTimeout,
  fallSeconds = 12,
}) => {
  const containerRef = useRef(null);
  const mountRef = useRef(null);
  const worldRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [guess, setGuess] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(fallSeconds);
  const [altitudePct, setAltitudePct] = useState(100);

  const stateRef = useRef(state);
  const onAnswerRef = useRef(onAnswer);
  const onReadyRef = useRef(onReady);
  const onTimeoutRef = useRef(onTimeout);
  const answerRef = useRef(answer);
  const questionRef = useRef(question);
  const optionsRef = useRef(options);
  const qIdxRef = useRef(questionIndex);
  const qTotalRef = useRef(totalQuestions);
  const fallSecondsRef = useRef(fallSeconds);

  useEffect(() => {
    stateRef.current = state;
    onAnswerRef.current = onAnswer;
    onReadyRef.current = onReady;
    onTimeoutRef.current = onTimeout;
    answerRef.current = answer;
    questionRef.current = question;
    optionsRef.current = options;
    qIdxRef.current = questionIndex;
    qTotalRef.current = totalQuestions;
    fallSecondsRef.current = fallSeconds;
  }, [state, onAnswer, onReady, onTimeout, answer, question, options, questionIndex, totalQuestions, fallSeconds]);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => { });
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => { });
    }
  }, []);

  useEffect(() => {
    const handleFS = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFS);
    return () => document.removeEventListener('fullscreenchange', handleFS);
  }, []);

  const submitGuess = useCallback((val) => {
    if (stateRef.current !== 'playing') return;
    if (typeof onAnswerRef.current === 'function') onAnswerRef.current(val !== undefined ? val : guess);
  }, [guess]);

  // Reset the meteor to the top for a fresh question
  useEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    const { meteor, flame, core, mlight } = world;
    meteor.position.set(METEOR_X, METEOR_START_Y, METEOR_Z);
    meteor.rotation.set(0, 0, 0);
    meteor.scale.set(1, 1, 1);
    meteor.visible = true;
    flame.visible = true;
    flame.scale.set(1, 1, 1);
    core.visible = true;
    core.scale.set(1, 1, 1);
    mlight.visible = true;
    world.timeLeft = fallSecondsRef.current;
    world.anim.mode = 'falling';
    world.anim.t = 0;
    world.anim.boomed = false;
    world.anim.readySent = false;
    setSecondsLeft(fallSecondsRef.current);
    setAltitudePct(100);
    setGuess('');
  }, [resetKey]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || 680;
    const height = mount.clientHeight || 360;

    // Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220); // deep space near earth horizon
    scene.fog = new THREE.FogExp2(0x0b1220, 0.012);

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 1000);
    const camBase = { x: 7, y: 9.2, z: 13.5 };
    camera.position.set(camBase.x, camBase.y, camBase.z);
    camera.lookAt(METEOR_X, 4.5, -6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    // Lights
    const hemiLight = new THREE.HemisphereLight(0xbfdbfe, 0x22c55e, 1.2);
    scene.add(hemiLight);
    const dirLight = new THREE.DirectionalLight(0xfff3c4, 1.8);
    dirLight.position.set(12, 20, 10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);
    const ambLight = new THREE.AmbientLight(0x334155, 0.6);
    scene.add(ambLight);

    // Sun
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    sun.position.set(28, 24, -60);
    scene.add(sun);

    // Grass ground of Earth
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.9 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 200), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -70);
    ground.receiveShadow = true;
    scene.add(ground);

    // Scattered grass tufts near the impact zone
    const tuftGeo = new THREE.ConeGeometry(0.22, 0.8, 6);
    const tuftMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 });
    const tufts = new THREE.Group();
    for (let i = 0; i < 60; i++) {
      const t = new THREE.Mesh(tuftGeo, tuftMat);
      const tx = (Math.random() - 0.5) * 40;
      const tz = -Math.random() * 40;
      t.position.set(tx, 0.25, tz);
      t.scale.set(0.6 + Math.random() * 1.4, 0.7 + Math.random() * 1.3, 0.6 + Math.random() * 1.4);
      t.castShadow = true;
      tufts.add(t);
    }
    scene.add(tufts);

    // Distant hills / mountains
    const hills = new THREE.Group();
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85, flatShading: true });
    for (let i = 0; i < 8; i++) {
      const h = new THREE.Mesh(new THREE.DodecahedronGeometry(9 + Math.random() * 7, 1), hillMat);
      h.position.set((i - 3.5) * 14, 2, -55 - Math.random() * 8);
      hills.add(h);
    }
    scene.add(hills);

    // Trees
    const trees = new THREE.Group();
    const trunkGeo = new THREE.CylinderGeometry(0.25, 0.4, 3.4, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const canopyGeo = new THREE.DodecahedronGeometry(1.9, 1);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
    for (let i = 0; i < 10; i++) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 1.7;
      tree.add(trunk);
      const canopy = new THREE.Mesh(canopyGeo, canopyMat);
      canopy.position.y = 4;
      tree.add(canopy);
      const tx = (i < 5 ? -1 : 1) * (9 + Math.random() * 6);
      const tz = -10 - Math.random() * 40;
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(0.7 + Math.random() * 0.7);
      trees.add(tree);
    }
    scene.add(trees);

    // Landing target marker
    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(2.4, 2.9, 40),
      new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.position.set(METEOR_X, 0.03, METEOR_Z);
    scene.add(targetRing);
    const targetCircle = new THREE.Mesh(
      new THREE.CircleGeometry(3.0, 40),
      new THREE.MeshBasicMaterial({ color: 0x7f1d1d, transparent: true, opacity: 0.35 })
    );
    targetCircle.rotation.x = -Math.PI / 2;
    targetCircle.position.set(METEOR_X, 0.02, METEOR_Z);
    scene.add(targetCircle);

    // Clouds drifting
    const clouds = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(2 + Math.random() * 2.5, 8, 8), cloudMat);
      c.position.set((Math.random() - 0.5) * 60, 10 + Math.random() * 7, -15 - Math.random() * 35);
      c.scale.set(2.2, 0.5, 1);
      clouds.add(c);
    }
    scene.add(clouds);

    // Meteor group — big irregular brownish stone with visible cracks
    const meteor = new THREE.Group();
    const rockGeo = new THREE.BoxGeometry(3.8, 3.2, 3.2, 4, 3, 3);
    const rockPos = rockGeo.attributes.position;
    for (let i = 0; i < rockPos.count; i++) {
      const x = rockPos.getX(i), y = rockPos.getY(i), z = rockPos.getZ(i);
      const bump = 0.9 + Math.random() * 0.16;
      const curl = 0.2 * Math.sin(x * 3.1) * Math.sin(y * 2.7) * Math.sin(z * 2.9);
      rockPos.setXYZ(i, x * bump + curl * Math.sign(x), y * bump + curl * Math.sign(y), z * bump);
    }
    rockGeo.computeVertexNormals();
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.95, flatShading: true });
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.castShadow = true;
    meteor.add(rock);
    const craterMat = new THREE.MeshStandardMaterial({ color: 0x5b3a1e, roughness: 1, flatShading: true });
    const patchMat = new THREE.MeshStandardMaterial({ color: 0xa8793f, roughness: 0.9, flatShading: true });
    for (let i = 0; i < 10; i++) {
      const isPatch = i % 3 === 0;
      const crater = new THREE.Mesh(
        new THREE.SphereGeometry(0.28 + Math.random() * 0.24, 8, 8),
        isPatch ? patchMat : craterMat
      );
      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      const m = Math.max(Math.abs(dir.x), Math.abs(dir.y), Math.abs(dir.z));
      crater.position.set((dir.x / m) * 1.72, (dir.y / m) * 1.52, (dir.z / m) * 1.52);
      crater.scale.setScalar(0.7);
      meteor.add(crater);
    }

    // Jagged stone cracks running across the box surface
    const crackMat = new THREE.MeshBasicMaterial({ color: 0x2a1a0a });
    const crackSegGeo = new THREE.BoxGeometry(0.08, 0.08, 1);
    const projToBox = (v) => {
      const mm = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) || 1;
      return new THREE.Vector3((v.x / mm) * 1.74, (v.y / mm) * 1.54, (v.z / mm) * 1.54);
    };
    for (let c = 0; c < 8; c++) {
      let dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      let prev = projToBox(dir);
      const steps = 3 + Math.floor(Math.random() * 4);
      for (let s = 0; s < steps; s++) {
        dir.x += (Math.random() - 0.5) * 0.55;
        dir.y += (Math.random() - 0.5) * 0.55;
        dir.z += (Math.random() - 0.5) * 0.55;
        const next = projToBox(dir);
        const mid = prev.clone().add(next).multiplyScalar(0.5);
        const segDir = next.clone().sub(prev).normalize();
        const len = Math.max(0.05, prev.distanceTo(next));
        const seg = new THREE.Mesh(crackSegGeo, crackMat);
        seg.scale.z = len;
        seg.position.copy(mid);
        seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), segDir);
        meteor.add(seg);
        prev = next;
      }
    }

    // Fiery glow enveloping the whole meteorite
    const glowOuter = new THREE.Mesh(
      new THREE.SphereGeometry(3.0, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff6a00, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const glowInner = new THREE.Mesh(
      rockGeo.clone(),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    glowInner.scale.set(1.14, 1.14, 1.14);
    meteor.add(glowOuter, glowInner);

    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.0, 24), flameMat);
    flame.position.set(0, 1.5, 0); // base latched to meteor centre, tip pointing up
    meteor.add(flame);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    const core = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.2, 18), coreMat);
    core.position.set(0, 1.1, 0);
    meteor.add(core);
    const mlight = new THREE.PointLight(0xff7a1a, 2.2, 24);
    mlight.position.set(0, 0, 0);
    meteor.add(mlight);
    meteor.position.set(METEOR_X, METEOR_START_Y, METEOR_Z);
    scene.add(meteor);

    // Trail / particle pool
    const pGeo = new THREE.SphereGeometry(0.14, 6, 6);
    const chunkGeo = new THREE.IcosahedronGeometry(0.5, 0);
    const smokeGeo = new THREE.SphereGeometry(0.8, 8, 8);
    const flashGeo = new THREE.SphereGeometry(0.5, 10, 10);
    const particles = [];
    const effects = [];
    let shake = 0;

    const spawnTrail = (pos, ratio) => {
      const mat = new THREE.MeshBasicMaterial({ color: ratio < 0.4 ? 0xf87171 : 0xffa94d, transparent: true });
      const p = new THREE.Mesh(pGeo, mat);
      p.position.set(
        pos.x + (Math.random() - 0.5) * 0.7,
        pos.y - 0.5 - Math.random() * 1.4,
        pos.z + (Math.random() - 0.5) * 0.7
      );
      p.userData = {
        v: new THREE.Vector3((Math.random() - 0.5) * 1.4, -(Math.random() * 1.6 + 0.6), (Math.random() - 0.5) * 1.4),
        g: 0.4,
        life: 1,
        decay: 1.5 + Math.random() * 1.0,
      };
      scene.add(p);
      particles.push(p);
    };

    const spawnSurfaceFire = (pos, ratio) => {
      const mat = new THREE.MeshBasicMaterial({ color: ratio < 0.4 ? 0xf87171 : 0xffa94d, transparent: true });
      const p = new THREE.Mesh(pGeo, mat);
      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      p.position.copy(pos).add(dir.clone().multiplyScalar(2.0 + Math.random() * 0.5));
      p.userData = {
        v: dir.clone().multiplyScalar(1.3).add(new THREE.Vector3(0, -0.6, 0)),
        g: 0.5,
        life: 1,
        decay: 1.0 + Math.random() * 0.8,
      };
      scene.add(p);
      particles.push(p);
    };

    const spawnBurst = (pos, color, count, speed, gravity) => {
      for (let i = 0; i < count; i++) {
        const p = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color, transparent: true }));
        p.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 0.6, Math.random() * 0.7, (Math.random() - 0.5) * 0.6));
        p.userData = {
          v: new THREE.Vector3((Math.random() - 0.5) * speed, Math.random() * speed * 1.3, (Math.random() - 0.5) * speed),
          g: gravity,
          life: 1,
          decay: 0.7 + Math.random() * 0.6,
        };
        scene.add(p);
        particles.push(p);
      }
    };

    const spawnRockDebris = (pos, color, count, speed) => {
      for (let i = 0; i < count; i++) {
        const size = 0.25 + Math.random() * 0.55;
        const chunk = new THREE.Mesh(chunkGeo, new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }));
        chunk.scale.setScalar(size);
        chunk.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 0.9, Math.random() * 0.9, (Math.random() - 0.5) * 0.9));
        chunk.userData = {
          v: new THREE.Vector3((Math.random() - 0.5) * speed, Math.random() * speed * 1.2 + 1.5, (Math.random() - 0.5) * speed),
          g: 10,
          spin: new THREE.Vector3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6),
          life: 1,
          decay: 0.5 + Math.random() * 0.3,
        };
        scene.add(chunk);
        particles.push(chunk);
      }
    };

    const spawnSmoke = (pos, count) => {
      for (let i = 0; i < count; i++) {
        const s = new THREE.Mesh(smokeGeo, new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.45 }));
        s.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 1.6, Math.random() * 1.6, (Math.random() - 0.5) * 1.6));
        s.userData = {
          v: new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 2.5 + 1, (Math.random() - 0.5) * 2),
          g: -0.5,
          grow: 1.4,
          life: 1,
          decay: 0.4 + Math.random() * 0.2,
        };
        scene.add(s);
        particles.push(s);
      }
    };

    const spawnFlash = (pos, color, grow) => {
      const flash = new THREE.Mesh(flashGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
      flash.position.copy(pos);
      scene.add(flash);
      effects.push({ mesh: flash, life: 0.32, grow });
    };

    const spawnFireball = (pos, color, grow, life) => {
      const fb = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 12), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
      fb.position.copy(pos);
      scene.add(fb);
      effects.push({ mesh: fb, life, grow });
    };

    const spawnShockwave = (pos, color, grow, life) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.3, 0.7, 40),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(pos.x, 0.05, pos.z);
      scene.add(ring);
      effects.push({ mesh: ring, life, grow });
    };

    const impactBoom = (pos) => {
      const center = new THREE.Vector3(pos.x, 0.5, pos.z);
      spawnFlash(center, 0xfff3c4, 20);          // white-hot flash
      spawnFlash(center, 0xff7a1a, 12);          // orange inner flash
      spawnFireball(center, 0xff6a00, 9, 0.7);   // rising fireball
      spawnFireball(center, 0xffd166, 6, 0.9);   // golden fireball core
      spawnRockDebris(center, 0x8a5a2b, 30, 12); // brown stone chunks
      spawnRockDebris(center, 0x5b3a1e, 16, 8);  // darker chunks
      spawnBurst(center, 0xef4444, 36, 10, 9);   // fire
      spawnBurst(center, 0xffd166, 22, 13, 7);   // sparks
      spawnSmoke(center, 14);                    // smoke cloud
      spawnShockwave(center, 0xffdd66, 7, 0.8);  // ground shockwave
      shake = 1.4;
    };

    const deflectBoom = (pos) => {
      const center = pos.clone();
      spawnFlash(center, 0xfff3c4, 16);          // flash
      spawnFlash(center, 0x34d399, 10);          // green shield flash
      spawnFireball(center, 0xff6a00, 8, 0.6);
      spawnRockDebris(center, 0x8a5a2b, 24, 11); // meteor blown to pieces
      spawnRockDebris(center, 0x5b3a1e, 12, 8);
      spawnBurst(center, 0xffa94d, 28, 9, 7);
      spawnBurst(center, 0xffd166, 18, 11, 6);
      spawnBurst(center, 0x34d399, 18, 8, -2.5); // green shield sparks
      spawnSmoke(center, 8);
      spawnShockwave(center, 0x34d399, 6, 0.9);
      shake = 1.1;
    };

    // Main render loop
    let animationFrameId;
    const clock = new THREE.Clock();
    const anim = { mode: 'falling', t: 0, boomed: false, readySent: false };
    let timeLeft = fallSecondsRef.current;

    // Keeps the fire dome glued to the meteor's leading (world-down) face
    const tmpV = new THREE.Vector3();
    const tmpQ = new THREE.Quaternion();
    const syncFlame = () => {
      tmpQ.copy(meteor.quaternion).invert();
      flame.quaternion.copy(tmpQ);
      core.quaternion.copy(tmpQ);
      flame.position.copy(tmpV.set(0, 1.5, 0).applyQuaternion(tmpQ));
      core.position.copy(tmpV.set(0, 1.1, 0).applyQuaternion(tmpQ));
      mlight.position.copy(tmpV.set(0, 0, 0).applyQuaternion(tmpQ));
    };

    worldRef.current = { meteor, flame, core, mlight, targetRing, clouds, hills, particles, effects, anim, timeLeft, scene, camera, renderer, camBase };

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;

      const currentW = mount.clientWidth || 680;
      const currentH = mount.clientHeight || 360;

      const world = worldRef.current;
      timeLeft = world.timeLeft;

      // --- game logic ---
      if (st === 'playing') {
        if (anim.mode !== 'falling') {
          anim.mode = 'falling';
          anim.t = 0;
          anim.boomed = false;
          anim.readySent = false;
        }
        timeLeft -= delta;
        world.timeLeft = timeLeft;
        const t = Math.max(0, timeLeft);
        const ratio = t / fallSecondsRef.current;
        meteor.position.y = METEOR_START_Y * ratio;
        meteor.position.x = METEOR_X;
        meteor.position.z = METEOR_Z;
        meteor.rotation.x += delta * 0.45;
        meteor.rotation.y += delta * 0.3;
        const flameGrow = 1 + (1 - ratio) * 1.8;
        flame.visible = true;
        flame.scale.set(
          flameGrow * (0.82 + Math.sin(elapsed * 23) * 0.13),
          flameGrow,
          flameGrow * (0.82 + Math.cos(elapsed * 19) * 0.13)
        );
        core.visible = true;
        core.scale.set(1 + (1 - ratio) * 0.6, 1 + (1 - ratio) * 0.6, 1 + (1 - ratio) * 0.6);
        mlight.visible = true;
        syncFlame();
        if (ratio > 0.02) {
          if (Math.random() < 0.75) spawnSurfaceFire(meteor.position, ratio);
          if (Math.random() < 0.3) spawnTrail(meteor.position, ratio);
        }
        setSecondsLeft(Math.max(0, Math.ceil(t)));
        setAltitudePct(ratio * 100);
        if (t <= 0) {
          timeLeft = 0;
          world.timeLeft = 0;
          meteor.position.y = 0;
          meteor.visible = false;
          impactBoom(new THREE.Vector3(METEOR_X, 0.4, METEOR_Z));
          if (typeof onTimeoutRef.current === 'function') onTimeoutRef.current();
        }
      } else if (st === 'correct') {
        if (anim.mode !== 'deflect') {
          anim.mode = 'deflect';
          anim.t = 0;
          anim.boomed = false;
          anim.readySent = false;
          meteor.visible = false; // blown apart — debris does the rest
          flame.visible = false;
          core.visible = false;
          mlight.visible = false;
          deflectBoom(meteor.position.clone());
        }
        anim.t += delta;
        if (anim.t > 1.1 && !anim.readySent) {
          anim.readySent = true;
          if (typeof onReadyRef.current === 'function') onReadyRef.current();
        }
      } else if (st === 'gameover') {
        if (anim.mode !== 'crash') {
          anim.mode = 'crash';
          anim.t = 0;
          anim.boomed = false;
          anim.readySent = false;
        }
        anim.t += delta;
        meteor.position.y -= delta * (6 + anim.t * 16);
        meteor.rotation.x += delta * 3;
        meteor.rotation.z += delta * 2;
        flame.visible = true;
        core.visible = true;
        mlight.visible = true;
        syncFlame();
        flame.scale.multiplyScalar(1 + delta * 2.5);
        if (meteor.position.y <= 0.3) {
          meteor.position.y = 0.3;
          meteor.visible = false; // crushed into the ground
          if (!anim.boomed) {
            anim.boomed = true;
            impactBoom(new THREE.Vector3(METEOR_X, 0.4, METEOR_Z));
          }
          if (anim.t > 1.8 && !anim.readySent) {
            anim.readySent = true;
            if (typeof onReadyRef.current === 'function') onReadyRef.current();
          }
        }
      } else if (st === 'idle') {
        meteor.position.y = METEOR_START_Y + Math.sin(elapsed * 2) * 0.2;
        syncFlame();
      }

      // --- ambient animation ---
      const ambientRatio = st === 'playing' ? Math.max(0, world.timeLeft / fallSecondsRef.current) : 1;
      const flicker = 0.8 + Math.sin(elapsed * 16) * 0.12;
      glowOuter.material.opacity = 0.3 * flicker + (1 - ambientRatio) * 0.15;
      glowInner.material.opacity = 0.42 * flicker;
      targetRing.rotation.z += delta * 0.6;
      targetRing.material.opacity = 0.55 + Math.sin(elapsed * 3) * 0.3;
      clouds.position.x += delta * 0.4;
      clouds.children.forEach((c, i) => {
        if (c.position.x > 45) c.position.x = -45;
        c.position.y += Math.sin(elapsed + i) * 0.01;
      });
      hills.rotation.y = Math.sin(elapsed * 0.02) * 0.02;
      sun.material.opacity = 1;

      // --- particles ---
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.position.x += p.userData.v.x * delta;
        p.position.y += p.userData.v.y * delta;
        p.position.z += p.userData.v.z * delta;
        p.userData.v.y -= p.userData.g * delta;
        p.userData.life -= p.userData.decay * delta;
        if (p.userData.spin) {
          p.rotation.x += p.userData.spin.x * delta;
          p.rotation.y += p.userData.spin.y * delta;
          p.rotation.z += p.userData.spin.z * delta;
        }
        if (p.userData.grow) {
          p.scale.multiplyScalar(1 + p.userData.grow * delta);
        }
        p.material.opacity = Math.max(0, p.userData.life);
        if (p.userData.life <= 0) {
          scene.remove(p);
          particles.splice(i, 1);
        }
      }
      for (let i = effects.length - 1; i >= 0; i--) {
        const e = effects[i];
        e.life -= delta;
        e.mesh.scale.multiplyScalar(1 + e.grow * delta);
        e.mesh.material.opacity = Math.max(0, e.life);
        if (e.life <= 0) {
          scene.remove(e.mesh);
          effects.splice(i, 1);
        }
      }

      // --- camera shake ---
      if (shake > 0) {
        camera.position.set(
          camBase.x + (Math.random() - 0.5) * shake * 0.6,
          camBase.y + (Math.random() - 0.5) * shake * 0.6,
          camBase.z
        );
        shake -= delta * 1.4;
      } else {
        camera.position.set(camBase.x, camBase.y, camBase.z);
      }
      camera.lookAt(METEOR_X, 4.5, -6);

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      const w = mount.clientWidth || 680;
      const h = mount.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      particles.forEach((p) => scene.remove(p));
      effects.forEach((e) => scene.remove(e.mesh));
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      worldRef.current = null;
    };
  }, []);

  const handleKey = useCallback((e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitGuess();
    }
  }, [submitGuess]);

  const wordBank = Array.isArray(options) && options.length > 0 ? options : [];

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        borderRadius: isFullscreen ? '0' : '20px',
        overflow: 'hidden',
        border: isFullscreen ? 'none' : '1px solid var(--glass-border)',
        boxShadow: 'var(--glass-shadow)',
        background: '#0b1220',
        userSelect: 'none',
        width: '100%',
        height: isFullscreen ? '100vh' : '420px',
      }}
    >
      {/* 3D WebGL Canvas Mount */}
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* FULLSCREEN TOGGLE */}
      <button
        onClick={toggleFullscreen}
        style={{
          position: 'absolute',
          top: '12px',
          right: '12px',
          zIndex: 100,
          background: 'rgba(15, 23, 42, 0.85)',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          color: '#ffffff',
          borderRadius: '10px',
          padding: '8px 12px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '0.75rem',
          fontWeight: 700,
          fontFamily: 'inherit',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
        }}
      >
        {isFullscreen ? <><Minimize2 size={15} /> Exit Fullscreen</> : <><Maximize2 size={15} /> Fullscreen</>}
      </button>

      {/* TOP LEFT HUD: SAVED METEORS + TIME */}
      <div style={{ position: 'absolute', top: '12px', left: '12px', zIndex: 100, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ background: 'rgba(15, 23, 42, 0.88)', border: '1px solid rgba(56, 189, 248, 0.4)', borderRadius: '12px', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
          <Orbit size={18} color="#38bdf8" />
          <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#38bdf8' }}>{savedCount}</span>
        </div>
        <div style={{ background: 'rgba(15, 23, 42, 0.88)', border: '1px solid rgba(249, 115, 22, 0.4)', borderRadius: '12px', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
          <Hourglass size={18} color="#f97316" />
          <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#f97316' }}>{secondsLeft}s</span>
        </div>
      </div>

      {/* ALTITUDE METER (left edge) */}
      <div style={{ position: 'absolute', top: '50%', left: '12px', transform: 'translateY(-50%)', zIndex: 90, width: '10px', height: '220px', borderRadius: '20px', background: 'rgba(15, 23, 42, 0.7)', border: '1px solid var(--glass-border)', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: `${altitudePct}%`, background: 'linear-gradient(180deg, #38bdf8, #f97316)', transition: 'height 0.15s linear' }} />
      </div>

      {/* TOP CENTER HUD: QUESTION CARD */}
      <div style={{ position: 'absolute', top: '12px', left: '50%', transform: 'translateX(-50%)', zIndex: 90, width: 'calc(100% - 300px)', maxWidth: '480px', background: 'rgba(15, 23, 42, 0.92)', border: '1px solid var(--glass-border)', borderRadius: '14px', padding: '8px 14px', textAlign: 'center', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', boxShadow: '0 6px 24px rgba(0, 0, 0, 0.4)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '2px' }}>
          <HelpCircle size={13} color="#38bdf8" />
          <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Question {questionIndex} / {totalQuestions}
          </span>
        </div>
        <p style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff', margin: 0, lineHeight: 1.35 }}>{question}</p>
      </div>

      {/* TOP RIGHT HUD: ALTITUDE % */}
      <div style={{ position: 'absolute', top: '12px', right: isFullscreen ? '160px' : '150px', zIndex: 100, background: 'rgba(15, 23, 42, 0.88)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '12px', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
        <Target size={18} color="#ef4444" />
        <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#ef4444' }}>
          {altitudePct.toFixed(0)}% altitude
        </span>
      </div>

      {/* BOTTOM CENTER: INPUT + WORD BANK */}
      <div style={{ position: 'absolute', bottom: '14px', left: '50%', transform: 'translateX(-50%)', zIndex: 100, width: 'calc(100% - 24px)', maxWidth: '500px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {wordBank.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px' }}>
            {wordBank.map((w, i) => (
              <button
                key={i}
                onClick={() => { if (state === 'playing') submitGuess(w); }}
                disabled={state !== 'playing'}
                style={{
                  background: 'rgba(15, 23, 42, 0.85)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#ffffff',
                  borderRadius: '20px',
                  padding: '5px 12px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: state === 'playing' ? 'pointer' : 'not-allowed',
                  fontFamily: 'inherit',
                  opacity: state === 'playing' ? 1 : 0.6,
                }}
              >
                {w}
              </button>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            onKeyDown={handleKey}
            disabled={state !== 'playing'}
            placeholder="Type the answer or tap an option…"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            style={{
              flex: 1,
              padding: '13px 16px',
              fontSize: '0.95rem',
              borderRadius: '12px',
              border: state === 'playing' ? '2px solid rgba(56, 189, 248, 0.6)' : '1px solid var(--glass-border)',
              background: 'rgba(15, 23, 42, 0.92)',
              color: '#ffffff',
              fontFamily: 'inherit',
              fontWeight: 600,
              outline: 'none',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
            }}
          />
          <button
            onClick={submitGuess}
            disabled={state !== 'playing' || !guess.trim()}
            className="btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '0 18px', borderRadius: '12px', fontWeight: 800 }}
          >
            <Send size={15} /> Save
          </button>
        </div>
      </div>

      {/* FEEDBACK BANNER */}
      {state === 'correct' && (
        <div style={{ position: 'absolute', bottom: '96px', left: '50%', transform: 'translateX(-50%)', zIndex: 110, padding: '10px 20px', borderRadius: '14px', background: 'rgba(16, 185, 129, 0.92)', color: '#ffffff', fontSize: '0.85rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 8px 24px rgba(0,0,0,0.4)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
          <CheckCircle2 size={18} /> Correct! The meteor was destroyed.
        </div>
      )}
      {state === 'gameover' && (
        <div style={{ position: 'absolute', bottom: '96px', left: '50%', transform: 'translateX(-50%)', zIndex: 110, padding: '10px 20px', borderRadius: '14px', background: 'rgba(239, 68, 68, 0.92)', color: '#ffffff', fontSize: '0.85rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 8px 24px rgba(0,0,0,0.4)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
          <XCircle size={18} /> Wrong answer — the meteor struck the Earth!
        </div>
      )}
    </div>
  );
};

export default MeteorDefense3D;