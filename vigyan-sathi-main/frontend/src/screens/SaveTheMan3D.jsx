import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  LifeBuoy,
  Target,
  HelpCircle,
  Maximize2,
  Minimize2,
  Send,
  CheckCircle2,
  XCircle,
  Hourglass,
  FlaskConical,
} from 'lucide-react';

const BASE_MAN_Y = 3.4;   // man's starting height (feet level), just above the acid rim
const SAVE_Y = 9.6;       // save point height — man is fully saved here
const RISE = SAVE_Y - BASE_MAN_Y;
const PULLEY_Y = 11.3;    // rope anchor under the pulley wheel
const VAT_RIM_Y = 2.15;   // acid vat rim
const MAN_X = 0;
const MAN_Z = 0;
const CAM_BASE = { x: 10, y: 6.5, z: 12.5 };

const SaveTheMan3D = ({
  question = 'Answer the question before the timer runs out!',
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
  fallSeconds = 20,
}) => {
  const containerRef = useRef(null);
  const mountRef = useRef(null);
  const worldRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [guess, setGuess] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(fallSeconds);
  const [heightPct, setHeightPct] = useState(0);

  const stateRef = useRef(state);
  const onAnswerRef = useRef(onAnswer);
  const onReadyRef = useRef(onReady);
  const onTimeoutRef = useRef(onTimeout);
  const answerRef = useRef(answer);
  const questionRef = useRef(question);
  const optionsRef = useRef(options);
  const qIdxRef = useRef(questionIndex);
  const qTotalRef = useRef(totalQuestions);
  const savedRef = useRef(savedCount);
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
    savedRef.current = savedCount;
    fallSecondsRef.current = fallSeconds;
  }, [state, onAnswer, onReady, onTimeout, answer, question, options, questionIndex, totalQuestions, savedCount, fallSeconds]);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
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

  // Snap the man to his current height whenever a fresh question / restart begins
  useEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    const target = BASE_MAN_Y + (savedRef.current / Math.max(1, qTotalRef.current)) * RISE;
    world.manY = target;
    world.timeLeft = fallSecondsRef.current;
    world.timeouted = false;
    world.anim.mode = 'idle';
    world.anim.t = 0;
    world.anim.boomed = false;
    world.anim.readySent = false;
    setSecondsLeft(fallSecondsRef.current);
    setGuess('');
  }, [resetKey]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || 680;
    const height = mount.clientHeight || 360;

    // Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8ecae6);
    scene.fog = new THREE.Fog(0x8ecae6, 34, 64);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(CAM_BASE.x, CAM_BASE.y, CAM_BASE.z);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const makeSignTexture = (text, bg = '#3f4650', fg = '#ffffff') => {
      const cv = document.createElement('canvas');
      cv.width = 256;
      cv.height = 128;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = '#2b313b';
      ctx.fillRect(4, 4, 248, 120);
      ctx.fillStyle = bg;
      ctx.fillRect(10, 10, 236, 108);
      ctx.fillStyle = fg;
      ctx.font = 'bold 64px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 128, 70);
      const tex = new THREE.CanvasTexture(cv);
      tex.anisotropy = 4;
      return tex;
    };

    // Lights
    const hemi = new THREE.HemisphereLight(0xffffff, 0x4a6741, 0.9);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff6e0, 1.2);
    sun.position.set(14, 18, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 14;
    sun.shadow.camera.bottom = -2;
    scene.add(sun);

    // Ground
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 32),
      new THREE.MeshStandardMaterial({ color: 0x86a15c, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Bright sun with a soft glow
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.7, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4 })
    );
    sunMesh.position.set(-26, 23, -30);
    scene.add(sunMesh);
    const sunGlow = new THREE.Mesh(
      new THREE.SphereGeometry(3.4, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    sunGlow.position.copy(sunMesh.position);
    scene.add(sunGlow);

    // Distant hills
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x5b8a4f, roughness: 1, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(6 + Math.random() * 5, 4 + Math.random() * 3, 9), hillMat);
      hill.position.set(-20 + i * 8, 0.4, -17);
      scene.add(hill);
    }

    // Trees
    const makeTree = (x, z, s) => {
      const t = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 2.4 * s, 7), new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 1 }));
      trunk.position.y = 1.2 * s;
      trunk.castShadow = true;
      t.add(trunk);
      for (let i = 0; i < 3; i++) {
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(1.1 * s * (1 - i * 0.16), 8, 8),
          new THREE.MeshStandardMaterial({ color: 0x3e7d32, roughness: 0.95, flatShading: true })
        );
        ball.position.y = 2.7 * s + i * 0.85 * s;
        ball.castShadow = true;
        t.add(ball);
      }
      t.position.set(x, 0, z);
      return t;
    };
    const trees = [
      makeTree(-9, 5.5, 1.4), makeTree(8.5, 7, 1.1), makeTree(11, 3.5, 1.6),
      makeTree(-12, -4, 1.2), makeTree(6, -8, 1.0), makeTree(-6, -9, 1.3),
    ];
    trees.forEach((t) => scene.add(t));

    // Bushes
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x4c7a33, roughness: 0.95, flatShading: true });
    for (let i = 0; i < 8; i++) {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.5 + Math.random() * 0.5, 8, 8), bushMat);
      bush.position.set((Math.random() - 0.5) * 24, 0.4, 4 - Math.random() * 10);
      bush.scale.y = 0.7;
      bush.castShadow = true;
      scene.add(bush);
    }

    // Grass tufts + flowers
    const tuftMat = new THREE.MeshStandardMaterial({ color: 0x6f9e4a, roughness: 1 });
    for (let i = 0; i < 50; i++) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 5), tuftMat);
      tuft.position.set((Math.random() - 0.5) * 34, 0.25, 2 + Math.random() * 12);
      scene.add(tuft);
    }
    const flowerColors = [0xff6b6b, 0xffd166, 0xf472b6, 0xc084fc];
    for (let i = 0; i < 22; i++) {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 6, 6),
        new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length], roughness: 0.8 })
      );
      fl.position.set((Math.random() - 0.5) * 30, 0.09, 1 + Math.random() * 11);
      scene.add(fl);
    }

    // Wooden fence
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.95 });
    for (let i = 0; i < 9; i++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.14), fenceMat);
      post.position.set(-8 + i * 2.2, 0.5, 6.6);
      post.castShadow = true;
      scene.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.08, 0.1), fenceMat);
    rail.position.set(1.6, 0.72, 6.6);
    scene.add(rail);
    const rail2 = rail.clone();
    rail2.position.y = 1.02;
    scene.add(rail2);

    // Flying birds
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x2d3748, side: THREE.DoubleSide });
    const birds = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Group();
      const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.07, 3), birdMat);
      wingL.rotation.z = 1.15;
      wingL.position.x = -0.16;
      const wingR = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.07, 3), birdMat);
      wingR.rotation.z = -1.15;
      wingR.position.x = 0.16;
      b.add(wingL, wingR);
      b.userData = { baseY: 15 + Math.random() * 4, speed: 0.6 + Math.random() * 0.6, t: Math.random() * 10 };
      b.position.set((Math.random() - 0.5) * 26, 15 + Math.random() * 4, -9 - Math.random() * 5);
      birds.add(b);
    }
    scene.add(birds);

    // Clouds (drifting)
    const clouds = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, flatShading: true });
    for (let c = 0; c < 6; c++) {
      const puff = new THREE.Group();
      const n = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.8 + Math.random() * 0.9, 8, 8), cloudMat);
        s.position.set((Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 1.2);
        puff.add(s);
      }
      puff.position.set((Math.random() - 0.5) * 30, 16 + Math.random() * 4, -14 - Math.random() * 6);
      clouds.add(puff);
    }
    scene.add(clouds);

    // Metal pulley rig: two posts + crossbar
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x9aa5b1, roughness: 0.55, metalness: 0.4 });
    const postGeo = new THREE.BoxGeometry(0.5, 12, 0.5);
    const postL = new THREE.Mesh(postGeo, metalMat);
    postL.position.set(-4.8, 6, 0);
    postL.castShadow = true;
    scene.add(postL);
    const postR = postL.clone();
    postR.position.x = 4.8;
    scene.add(postR);
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.55, 0.6), metalMat);
    crossbar.position.set(0, 12, 0);
    crossbar.castShadow = true;
    scene.add(crossbar);

    // Pulley wheel + axle
    const pulley = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.16, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0x3b4350, roughness: 0.5, metalness: 0.6 })
    );
    pulley.position.set(MAN_X, PULLEY_Y, MAN_Z);
    scene.add(pulley);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.7, 10), metalMat);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(MAN_X, PULLEY_Y, MAN_Z);
    scene.add(axle);

    // Winch drum + crank on the right post (spins while winching)
    const winch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.28, 16),
      new THREE.MeshStandardMaterial({ color: 0x6b5b3e, roughness: 0.7, metalness: 0.3 })
    );
    winch.rotation.z = Math.PI / 2;
    winch.position.set(4.8, 6.2, 0);
    scene.add(winch);
    const crankArm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), metalMat);
    crankArm.rotation.z = Math.PI / 2;
    crankArm.position.set(5.16, 6.2, 0);
    scene.add(crankArm);
    const crankHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 10), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6, metalness: 0.3 }));
    crankHandle.rotation.z = Math.PI / 2;
    crankHandle.position.set(5.42, 6.2, 0);
    scene.add(crankHandle);

    // Pull-side rope: from the pulley wheel down to the ground man's hand
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0x8a6f4d, roughness: 0.9 });
    const pullRope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), ropeMat);
    scene.add(pullRope);

    // Rope (cylinder scaled to length each frame)
    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 1, 8),
      new THREE.MeshStandardMaterial({ color: 0x8a6f4d, roughness: 0.9 })
    );
    scene.add(rope);

    // Acid vat
    const vatWalls = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.05, 2.0, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x5b6470, roughness: 0.6, metalness: 0.5, side: THREE.DoubleSide })
    );
    vatWalls.position.set(MAN_X, 1.1, MAN_Z);
    vatWalls.castShadow = true;
    scene.add(vatWalls);
    const vatBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.05, 2.3, 0.35, 24),
      new THREE.MeshStandardMaterial({ color: 0x3f4650, roughness: 0.7, metalness: 0.4 })
    );
    vatBase.position.set(MAN_X, 0.18, MAN_Z);
    scene.add(vatBase);
    // Wooden platform under the vat
    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(2.7, 2.85, 0.28, 16),
      new THREE.MeshStandardMaterial({ color: 0x9a6a34, roughness: 0.95 })
    );
    platform.position.set(MAN_X, 0.14, MAN_Z);
    scene.add(platform);
    const vatRim = new THREE.Mesh(
      new THREE.TorusGeometry(2.3, 0.16, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0x3b4350, roughness: 0.5, metalness: 0.6 })
    );
    vatRim.rotation.x = Math.PI / 2;
    vatRim.position.set(MAN_X, VAT_RIM_Y, MAN_Z);
    scene.add(vatRim);

    // Glowing HCl acid
    const acid = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 1.9, 0.42, 24),
      new THREE.MeshStandardMaterial({ color: 0x27b64f, emissive: 0x3fce5b, emissiveIntensity: 0.55, transparent: true, opacity: 0.9 })
    );
    acid.position.set(MAN_X, VAT_RIM_Y - 0.22, MAN_Z);
    scene.add(acid);
    const acidSurface = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 24),
      new THREE.MeshBasicMaterial({ color: 0x6dff8e, transparent: true, opacity: 0.8 })
    );
    acidSurface.rotation.x = -Math.PI / 2;
    acidSurface.position.set(MAN_X, VAT_RIM_Y + 0.03, MAN_Z);
    scene.add(acidSurface);

    // Save point: glowing green ring + flag
    const saveRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.13, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x22c55e, emissiveIntensity: 1.4 })
    );
    saveRing.position.set(MAN_X, SAVE_Y + 0.25, MAN_Z);
    scene.add(saveRing);
    const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 8), metalMat);
    flagPole.position.set(MAN_X + 0.9, SAVE_Y + 0.55, MAN_Z);
    scene.add(flagPole);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.55, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x22c55e, emissiveIntensity: 0.6, side: THREE.DoubleSide })
    );
    flag.position.set(MAN_X + 1.12, SAVE_Y + 0.85, MAN_Z);
    scene.add(flag);

    // "SAVE POINT" sign on the flag pole
    const saveSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 0.55),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('SAVE POINT', '#14532d', '#4ade80'), roughness: 0.8, side: THREE.DoubleSide })
    );
    saveSign.position.set(MAN_X + 1.6, SAVE_Y + 1.35, MAN_Z);
    saveSign.rotation.y = -0.6;
    scene.add(saveSign);
    const saveSignPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), metalMat);
    saveSignPole.position.set(MAN_X + 1.6, SAVE_Y + 0.7, MAN_Z);
    scene.add(saveSignPole);

    // "HCl ACID" warning sign near the vat
    const hclSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.6),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('HCl ACID', '#7f1d1d', '#fca5a5'), roughness: 0.8, side: THREE.DoubleSide })
    );
    hclSign.position.set(MAN_X + 2.9, 2.4, MAN_Z - 0.4);
    hclSign.rotation.y = -Math.PI / 2;
    scene.add(hclSign);
    const hclSignPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), metalMat);
    hclSignPole.position.set(MAN_X + 2.9, 1.1, MAN_Z - 0.4);
    scene.add(hclSignPole);
    const hclSignPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 0.14), fenceMat);
    hclSignPost.position.set(MAN_X + 2.9, 1.15, MAN_Z - 0.4);
    scene.add(hclSignPost);

    // Hanging man (climbs the rope) — feet at group origin
    const makeMan = (shirt, pants, skin = 0xf0c8a0) => {
      const g = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.34), new THREE.MeshStandardMaterial({ color: shirt }));
      torso.position.y = 0.86;
      torso.castShadow = true;
      g.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), new THREE.MeshStandardMaterial({ color: skin }));
      head.position.y = 1.4;
      head.castShadow = true;
      g.add(head);
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.13), new THREE.MeshStandardMaterial({ color: shirt }));
      armL.position.set(-0.34, 0.86, 0);
      armL.castShadow = true;
      g.add(armL);
      const armR = armL.clone();
      armR.position.x = 0.34;
      g.add(armR);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.5, 0.15), new THREE.MeshStandardMaterial({ color: pants }));
      legL.position.set(-0.12, 0.28, 0);
      legL.castShadow = true;
      g.add(legL);
      const legR = legL.clone();
      legR.position.x = 0.12;
      g.add(legR);
      g.armL = armL;
      g.armR = armR;
      g.legL = legL;
      g.legR = legR;
      return g;
    };

    const hangingMan = makeMan(0xf97316, 0x1d4ed8);
    hangingMan.position.set(MAN_X, BASE_MAN_Y, MAN_Z);
    scene.add(hangingMan);
    const harness = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.3, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.9 })
    );
    harness.position.y = 1.18;
    hangingMan.add(harness);
    const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8), new THREE.MeshStandardMaterial({ color: 0x44403c, metalness: 0.6, roughness: 0.4 }));
    hook.position.y = 1.38;
    hangingMan.add(hook);

    // Ground man — the quiz master pulling the rope
    const groundMan = makeMan(0x2563eb, 0x374151);
    groundMan.position.set(MAN_X - 4.4, 0, MAN_Z + 1.2);
    groundMan.rotation.y = Math.PI / 2;
    groundMan.armR.rotation.z = -2.5;          // right arm raised to hold the rope
    groundMan.armR.position.set(0.42, 1.1, 0);
    groundMan.armL.rotation.z = 0.3;
    scene.add(groundMan);

    // Pull-side rope from the pulley wheel down into the ground man's raised hand
    const pullA = new THREE.Vector3(MAN_X - 0.45, PULLEY_Y - 0.45, MAN_Z);
    const pullB = new THREE.Vector3(groundMan.position.x + 0.42, 1.6, groundMan.position.z);
    const pullDir = pullB.clone().sub(pullA);
    const pullLen = pullDir.length();
    pullRope.position.copy(pullA.clone().add(pullB).multiplyScalar(0.5));
    pullRope.scale.y = pullLen;
    pullRope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pullDir.clone().normalize());
    const pullRopeTarget = pullB.clone();

    // Crates near the ground man
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xb0793f, roughness: 0.95 });
    for (let i = 0; i < 3; i++) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), crateMat);
      crate.position.set(MAN_X - 5.9, 0.3, MAN_Z - 0.6 + i * 0.55);
      crate.rotation.y = i * 0.6;
      crate.castShadow = true;
      scene.add(crate);
    }

    const bubble = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.94 })
    );
    bubble.position.set(MAN_X - 3.5, 2.5, MAN_Z + 1.2);
    bubble.scale.set(1, 0.9, 0.85);
    scene.add(bubble);
    const bubbleTail = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.32, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.94 })
    );
    bubbleTail.rotation.z = Math.PI;
    bubbleTail.position.set(MAN_X - 3.8, 2.05, MAN_Z + 1.2);
    scene.add(bubbleTail);

    // Decorative rocks
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x9b8c7a, roughness: 1, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4 + Math.random() * 0.5, 0), rockMat);
      rock.position.set((Math.random() - 0.5) * 16, 0.2, -4 - Math.random() * 3);
      rock.scale.y = 0.55;
      rock.castShadow = true;
      scene.add(rock);
    }

    // Particles
    const pGeo = new THREE.SphereGeometry(0.12, 6, 6);
    const particles = [];
    const effects = [];
    let shake = 0;
    let bubbleTimer = 0;

    const spawnBubble = () => {
      const mat = new THREE.MeshBasicMaterial({ color: 0x6dff8e, transparent: true });
      const p = new THREE.Mesh(pGeo, mat);
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 1.7;
      p.position.set(MAN_X + Math.cos(a) * r, VAT_RIM_Y + 0.05, MAN_Z + Math.sin(a) * r);
      p.userData = {
        v: new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.5 + Math.random() * 0.8, (Math.random() - 0.5) * 0.25),
        g: -0.12,
        life: 1,
        decay: 0.55 + Math.random() * 0.4,
        shrink: true,
      };
      scene.add(p);
      particles.push(p);
    };

    const spawnBurst = (pos, color, count, speed, gravity) => {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true });
        const p = new THREE.Mesh(pGeo, mat);
        p.position.copy(pos);
        p.userData = {
          v: new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2).normalize().multiplyScalar(speed * (0.5 + Math.random() * 0.8)),
          g: gravity,
          life: 1,
          decay: 1.2 + Math.random() * 1.0,
        };
        scene.add(p);
        particles.push(p);
      }
    };

    const spawnFlash = (pos, color, count) => {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
        const p = new THREE.Mesh(pGeo, mat);
        p.position.copy(pos);
        p.userData = {
          v: new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 2, (Math.random() - 0.5) * 2),
          g: -1,
          life: 1,
          decay: 2.6 + Math.random() * 1.2,
        };
        scene.add(p);
        particles.push(p);
      }
    };

    const spawnSplash = (pos) => {
      spawnFlash(pos, 0xffffff, 10);               // white-hot flash
      spawnBurst(pos, 0x6dff8e, 42, 11, 9);        // main green droplets
      spawnBurst(pos, 0x3fce5b, 24, 8, 7);         // deeper green
      spawnBurst(pos, 0xecfdf5, 14, 6, 5);         // acid foam
      spawnBurst(pos, 0x2dd4bf, 16, 5, 2.2);       // acid mist rising
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.35, 0.85, 32),
          new THREE.MeshBasicMaterial({ color: 0x6dff8e, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(pos.x, VAT_RIM_Y + 0.06, pos.z);
        scene.add(ring);
        effects.push({ mesh: ring, life: 0.9 - i * 0.2, grow: 5 + i * 1.5 });
      }
      shake = 1.6;
    };

    const spawnSparkle = (pos) => {
      spawnBurst(pos, 0xffd166, 20, 7, 4);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.4, 0.7, 32),
        new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(saveRing.position.x, SAVE_Y + 0.25, saveRing.position.z);
      scene.add(ring);
      effects.push({ mesh: ring, life: 0.8, grow: 4 });
    };

    const anim = { mode: 'idle', t: 0, boomed: false, readySent: false };
    let timeLeft = fallSecondsRef.current;
    let manY = BASE_MAN_Y;

    worldRef.current = { manY, timeLeft, timeouted: false, anim, particles, effects, scene, camera, renderer, saveRing, hangingMan, groundMan, flag, clouds, pulley };

    let rafId;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;
      const world = worldRef.current;

      timeLeft = world.timeLeft;
      manY = world.manY;

      // --- game logic ---
      if (st === 'playing') {
        timeLeft -= delta;
        world.timeLeft = timeLeft;
        setSecondsLeft(Math.max(0, Math.ceil(timeLeft)));
        if (timeLeft <= 0 && !world.timeouted) {
          timeLeft = 0;
          world.timeLeft = 0;
          world.timeouted = true;
          if (typeof onTimeoutRef.current === 'function') onTimeoutRef.current();
        }
      } else if (st === 'correct') {
        if (anim.mode !== 'rise') {
          anim.mode = 'rise';
          anim.t = 0;
          anim.startY = manY;
          anim.readySent = false;
          anim.sparkTimer = 0;
          spawnSparkle(new THREE.Vector3(MAN_X, manY + 1, MAN_Z));
        }
        anim.t += delta;
        const target = BASE_MAN_Y + (savedRef.current / Math.max(1, qTotalRef.current)) * RISE;
        const dur = 1.4;
        const p = Math.min(1, anim.t / dur);
        const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic — smooth professional winch pull
        world.manY = anim.startY + (target - anim.startY) * eased + Math.sin(anim.t * 14) * 0.04 * (1 - p);
        if (world.manY >= target - 0.03 && !anim.readySent) {
          anim.readySent = true;
          if (typeof onReadyRef.current === 'function') onReadyRef.current();
        }
      } else if (st === 'gameover') {
        if (anim.mode !== 'fall') {
          anim.mode = 'fall';
          anim.t = 0;
          anim.boomed = false;
          anim.readySent = false;
        }
        anim.t += delta;
        world.manY -= delta * (7 + anim.t * 11);
        if (world.manY <= 1.6 && !anim.boomed) {
          anim.boomed = true;
          spawnSplash(new THREE.Vector3(MAN_X, VAT_RIM_Y, MAN_Z));
          hangingMan.visible = false;
        }
        if (anim.t > 1.5 && !anim.readySent) {
          anim.readySent = true;
          if (typeof onReadyRef.current === 'function') onReadyRef.current();
        }
      } else if (st === 'idle') {
        world.manY = BASE_MAN_Y + Math.sin(elapsed * 1.2) * 0.05;
      }

      manY = world.manY;

      // Man body position + rope
      hangingMan.position.y = manY;
      if (st !== 'gameover') hangingMan.visible = true;
      hangingMan.rotation.z = Math.sin(elapsed * 1.6) * 0.05;
      const manTop = manY + 1.38;
      const ropeLen = Math.max(0.2, PULLEY_Y - manTop);
      rope.position.set(MAN_X, PULLEY_Y - ropeLen / 2, MAN_Z);
      rope.scale.y = ropeLen;

      // Ground man idle + speech bubble
      groundMan.rotation.y = Math.PI / 2 + Math.sin(elapsed * 1.4) * 0.08;
      groundMan.position.y = Math.abs(Math.sin(elapsed * 2)) * 0.06;
      bubble.position.y = 2.5 + Math.sin(elapsed * 2) * 0.08;

      // Save ring pulse + flag wave
      saveRing.material.emissiveIntensity = 1.2 + Math.sin(elapsed * 4) * 0.6;
      saveRing.rotation.z += delta * 0.8;
      flag.rotation.y = Math.sin(elapsed * 3) * 0.25;
      flag.scale.x = 1 + Math.sin(elapsed * 3) * 0.08;

      // Pulley, winch and crank reel as the rope moves — with ratchet sparks
      if (anim.mode === 'rise') {
        const spin = delta * 9;
        pulley.rotation.z += spin;
        winch.rotation.z -= spin * 1.4;
        crankArm.rotation.z += spin * 1.4;
        crankHandle.rotation.z += spin * 1.4;
        anim.sparkTimer += delta;
        if (anim.sparkTimer > 0.09) {
          anim.sparkTimer = 0;
          spawnBurst(new THREE.Vector3(MAN_X - 0.35, PULLEY_Y - 0.4, MAN_Z), 0xffd166, 2, 3, 2);
        }
        groundMan.armR.rotation.z = -2.5 + Math.sin(anim.t * 18) * 0.35;
      } else {
        groundMan.armR.rotation.z = -2.5 + Math.sin(elapsed * 1.5) * 0.06;
      }
      if (anim.mode === 'fall') pulley.rotation.z -= delta * 10;
      winch.rotation.z -= delta * 0.15;

      // Pull rope sways as the ground man pulls
      pullRope.scale.x = 1 + Math.sin(elapsed * 6) * 0.02;
      pullRope.position.z = pullA.z + Math.sin(elapsed * 6) * 0.02;

      // Acid bubbles
      bubbleTimer += delta;
      if (bubbleTimer > 0.14) {
        bubbleTimer = 0;
        if (Math.random() < 0.8) spawnBubble();
      }

      // Height progress
      setHeightPct(Math.max(0, Math.min(100, ((manY - BASE_MAN_Y) / RISE) * 100)));

      // --- particles ---
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.position.x += p.userData.v.x * delta;
        p.position.y += p.userData.v.y * delta;
        p.position.z += p.userData.v.z * delta;
        p.userData.v.y += p.userData.g * delta;
        p.userData.life -= p.userData.decay * delta;
        p.material.opacity = Math.max(0, p.userData.life);
        if (p.userData.shrink) {
          const s = Math.max(0.001, p.userData.life);
          p.scale.setScalar(s);
        }
        if (p.userData.life <= 0 || p.position.y > 15) {
          scene.remove(p);
          particles.splice(i, 1);
        }
      }

      // --- effects ---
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

      // --- clouds + birds ---
      clouds.children.forEach((c) => {
        c.position.x += delta * 0.5;
        if (c.position.x > 20) c.position.x = -20;
      });
      birds.children.forEach((b) => {
        b.userData.t += delta * 8;
        const flap = Math.sin(b.userData.t) * 0.55;
        b.children[0].rotation.z = 1.15 + flap;
        b.children[1].rotation.z = -1.15 - flap;
        b.position.x += delta * b.userData.speed * 2;
        b.position.y = b.userData.baseY + Math.sin(b.userData.t * 0.5) * 0.6;
        if (b.position.x > 18) b.position.x = -18;
      });

      // --- camera shake / idle sway ---
      if (shake > 0) {
        camera.position.set(
          CAM_BASE.x + (Math.random() - 0.5) * shake * 0.5,
          CAM_BASE.y + (Math.random() - 0.5) * shake * 0.5,
          CAM_BASE.z
        );
        shake -= delta * 1.5;
      } else {
        camera.position.set(
          CAM_BASE.x + Math.sin(elapsed * 0.5) * 0.15,
          CAM_BASE.y + Math.sin(elapsed * 0.7) * 0.1,
          CAM_BASE.z
        );
      }
      camera.lookAt(MAN_X, 5.2, 0);

      renderer.render(scene, camera);
    };

    const clock = new THREE.Clock();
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
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      particles.forEach((p) => scene.remove(p));
      effects.forEach((e) => scene.remove(e.mesh));
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, []);

  const wordBank = Array.isArray(options) && options.length > 0 ? options : [];

  const handleKey = (e) => {
    if (e.key === 'Enter' && state === 'playing') {
      e.preventDefault();
      submitGuess();
    }
  };

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        borderRadius: isFullscreen ? '0' : '20px',
        overflow: 'hidden',
        border: isFullscreen ? 'none' : '1px solid var(--glass-border)',
        boxShadow: 'var(--glass-shadow)',
        background: '#8ecae6',
        userSelect: 'none',
        width: '100%',
        height: isFullscreen ? '100vh' : '420px',
      }}
    >
      {/* 3D WebGL Canvas Mount */}
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* Cinematic vignette */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 80, pointerEvents: 'none', background: 'radial-gradient(ellipse at center, transparent 52%, rgba(2, 6, 23, 0.38) 100%)' }} />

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

      {/* TOP LEFT HUD: TITLE + SAVED + TIME */}
      <div style={{ position: 'absolute', top: '12px', left: '12px', zIndex: 100, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ background: 'rgba(15, 23, 42, 0.88)', border: '1px solid rgba(34, 197, 94, 0.5)', borderRadius: '12px', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
          <LifeBuoy size={18} color="#22c55e" />
          <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#22c55e', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Save the Man</span>
        </div>
        <div style={{ background: 'rgba(15, 23, 42, 0.88)', border: '1px solid rgba(34, 197, 94, 0.5)', borderRadius: '12px', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
          <LifeBuoy size={18} color="#22c55e" />
          <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#22c55e' }}>{savedCount} saved</span>
        </div>
        <div style={{ background: 'rgba(15, 23, 42, 0.88)', border: '1px solid rgba(249, 115, 22, 0.4)', borderRadius: '12px', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
          <Hourglass size={18} color="#f97316" />
          <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#f97316' }}>{secondsLeft}s</span>
        </div>
      </div>

      {/* HEIGHT METER (left edge) */}
      <div style={{ position: 'absolute', top: '50%', left: '12px', transform: 'translateY(-50%)', zIndex: 90, width: '26px', height: '250px', borderRadius: '18px', background: 'rgba(15, 23, 42, 0.72)', border: '1px solid var(--glass-border)', overflow: 'hidden', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }}>
        <div style={{ position: 'absolute', bottom: 0, left: 4, right: 4, height: `${heightPct}%`, borderRadius: '12px', background: 'linear-gradient(180deg, #22c55e, #f97316)', transition: 'height 0.15s linear', boxShadow: '0 0 12px rgba(34,197,94,0.5)' }} />
        <div style={{ position: 'absolute', top: '2%', left: 0, right: 0, textAlign: 'center', display: 'flex', justifyContent: 'center' }}>
          <LifeBuoy size={12} color="#22c55e" />
        </div>
        <div style={{ position: 'absolute', bottom: '2%', left: 0, right: 0, textAlign: 'center', display: 'flex', justifyContent: 'center' }}>
          <FlaskConical size={11} color="#f97316" />
        </div>
      </div>

      {/* TOP CENTER HUD: QUESTION CARD */}
      <div style={{ position: 'absolute', top: '12px', left: '50%', transform: 'translateX(-50%)', zIndex: 90, width: 'calc(100% - 300px)', maxWidth: '480px', background: 'rgba(15, 23, 42, 0.92)', border: '1px solid var(--glass-border)', borderRadius: '14px', padding: '8px 14px', textAlign: 'center', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', boxShadow: '0 6px 24px rgba(0, 0, 0, 0.4)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '2px' }}>
          <HelpCircle size={13} color="#22c55e" />
          <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#22c55e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Question {questionIndex} / {totalQuestions}
          </span>
        </div>
        <p style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff', margin: 0, lineHeight: 1.35 }}>{question}</p>
      </div>

      {/* TOP RIGHT HUD: HEIGHT % */}
      <div style={{ position: 'absolute', top: '12px', right: isFullscreen ? '160px' : '150px', zIndex: 100, background: 'rgba(15, 23, 42, 0.88)', border: '1px solid rgba(34, 197, 94, 0.45)', borderRadius: '12px', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
        <Target size={18} color="#22c55e" />
        <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#22c55e' }}>
          {heightPct.toFixed(0)}% to save point
        </span>
      </div>

      {/* BOTTOM CENTER: INPUT + OPTIONS */}
      <div style={{ position: 'absolute', bottom: '14px', left: '50%', transform: 'translateX(-50%)', zIndex: 100, width: 'calc(100% - 24px)', maxWidth: '520px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
                  padding: '6px 14px',
                  fontSize: '0.75rem',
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
              border: state === 'playing' ? '2px solid rgba(34, 197, 94, 0.6)' : '1px solid var(--glass-border)',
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
            onClick={() => submitGuess()}
            disabled={state !== 'playing' || !guess.trim()}
            className="btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '0 18px', borderRadius: '12px', fontWeight: 800 }}
          >
            <Send size={15} /> Save
          </button>
        </div>
      </div>

      {/* FEEDBACK BANNERS */}
      {state === 'correct' && (
        <div style={{ position: 'absolute', bottom: '96px', left: '50%', transform: 'translateX(-50%)', zIndex: 110, padding: '10px 20px', borderRadius: '14px', background: 'rgba(34, 197, 94, 0.92)', color: '#ffffff', fontSize: '0.85rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 8px 24px rgba(0,0,0,0.4)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
          <CheckCircle2 size={18} /> Correct! The man rises higher.
        </div>
      )}
      {state === 'gameover' && (
        <div style={{ position: 'absolute', bottom: '96px', left: '50%', transform: 'translateX(-50%)', zIndex: 110, padding: '10px 20px', borderRadius: '14px', background: 'rgba(239, 68, 68, 0.92)', color: '#ffffff', fontSize: '0.85rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 8px 24px rgba(0,0,0,0.4)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
          <XCircle size={18} /> Wrong answer — the man fell into the acid!
        </div>
      )}
    </div>
  );
};

export default SaveTheMan3D;