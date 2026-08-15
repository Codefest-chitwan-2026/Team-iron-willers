import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  Rocket,
  Crosshair,
  Target,
  HelpCircle,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

const LANE_X = [-3.0, 0, 3.0];
const SHIP_Z = 1.8;
const HERO_Y = 1.3;
const GATE_SPAWN_Z = -150;
const START_AMMO = 2;

const AlienFleet3D = ({
  question = 'Pick the correct answer route!',
  options = ['Option A', 'Option B', 'Option C'],
  correct = 0,
  questionIndex = 1,
  totalQuestions = 5,
  ships = 1,
  ammo = START_AMMO,
  state = 'playing', // playing | correct | gameover | idle
  resetKey = 0,
  onPick,
  onCollect,
  onShipHit,
  onFire,
  onReady,
}) => {
  const containerRef = useRef(null);
  const mountRef = useRef(null);
  const worldRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lane, setLane] = useState(1);
  const [feedback, setFeedback] = useState(null);
  const optionCardRefs = useRef([]);

  const stateRef = useRef(state);
  const onPickRef = useRef(onPick);
  const onCollectRef = useRef(onCollect);
  const onShipHitRef = useRef(onShipHit);
  const onFireRef = useRef(onFire);
  const onReadyRef = useRef(onReady);
  const correctRef = useRef(correct);
  const optionsRef = useRef(options);
  const questionRef = useRef(question);
  const qIdxRef = useRef(questionIndex);
  const qTotalRef = useRef(totalQuestions);
  const shipsRef = useRef(ships);
  const ammoRef = useRef(ammo);
  const laneRef = useRef(lane);

  useEffect(() => {
    stateRef.current = state;
    onPickRef.current = onPick;
    onCollectRef.current = onCollect;
    onShipHitRef.current = onShipHit;
    onFireRef.current = onFire;
    onReadyRef.current = onReady;
    correctRef.current = correct;
    optionsRef.current = options;
    questionRef.current = question;
    qIdxRef.current = questionIndex;
    qTotalRef.current = totalQuestions;
    shipsRef.current = ships;
    ammoRef.current = ammo;
  }, [state, onPick, onCollect, onShipHit, onFire, onReady, correct, options, question, questionIndex, totalQuestions, ships, ammo]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  useEffect(() => {
    const handleFS = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFS);
    return () => document.removeEventListener('fullscreenchange', handleFS);
  }, []);

  const changeLane = useCallback((newLane) => {
    if (newLane < 0 || newLane > 2) return;
    setLane(newLane);
    laneRef.current = newLane;
  }, []);

  const moveLeft = useCallback(() => changeLane(laneRef.current - 1), [changeLane]);
  const moveRight = useCallback(() => changeLane(laneRef.current + 1), [changeLane]);

  const buildShip = useCallback((scale = 1) => {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.35, metalness: 0.55, flatShading: true });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.4 });
    const fuselage = new THREE.Mesh(new THREE.ConeGeometry(0.34 * scale, 2.0 * scale, 8), bodyMat);
    fuselage.rotation.x = -Math.PI / 2;
    fuselage.position.z = -0.3 * scale;
    g.add(fuselage);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.5 * scale, 0.08 * scale, 0.9 * scale), darkMat);
    wing.position.z = 0.15 * scale;
    g.add(wing);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08 * scale, 0.85 * scale, 1.3 * scale), darkMat);
    fin.position.set(0, 0.5 * scale, 0.1 * scale);
    g.add(fin);
    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.16 * scale, 10, 10), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.2, metalness: 0.8 }));
    cockpit.position.set(0, 0.24 * scale, -0.4 * scale);
    g.add(cockpit);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.22 * scale, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.position.set(0, 0, 1.15 * scale);
    g.add(glow);
    return g;
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || 680;
    const height = mount.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05070f);
    scene.fog = new THREE.FogExp2(0x05070f, 0.005);

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 400);
    camera.position.set(0, 4.6, 13);
    camera.lookAt(0, 1.4, -25);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0x8ab4ff, 0x0b1220, 1.1);
    scene.add(hemiLight);
    const dirLight = new THREE.DirectionalLight(0xfff3c4, 1.4);
    dirLight.position.set(8, 18, 6);
    scene.add(dirLight);
    const ambLight = new THREE.AmbientLight(0x1e3a8a, 0.5);
    scene.add(ambLight);

    const starGeo = new THREE.BufferGeometry();
    const starCount = 1000;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 240;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 160;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 240;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, transparent: true, opacity: 0.9 }));
    scene.add(stars);

    const bigStarGeo = new THREE.BufferGeometry();
    const bigCount = 320;
    const bigPos = new Float32Array(bigCount * 3);
    for (let i = 0; i < bigCount; i++) {
      bigPos[i * 3] = (Math.random() - 0.5) * 260;
      bigPos[i * 3 + 1] = (Math.random() - 0.5) * 170;
      bigPos[i * 3 + 2] = (Math.random() - 0.5) * 260;
    }
    bigStarGeo.setAttribute('position', new THREE.BufferAttribute(bigPos, 3));
    const bigStars = new THREE.Points(bigStarGeo, new THREE.PointsMaterial({ color: 0xfff7cc, size: 0.5, transparent: true, opacity: 0.9 }));
    scene.add(bigStars);

    const planet = new THREE.Mesh(new THREE.SphereGeometry(7, 28, 28), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.7 }));
    planet.position.set(22, 10, -95);
    scene.add(planet);
    const planetGlow = new THREE.Mesh(new THREE.SphereGeometry(7.4, 24, 24), new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
    planetGlow.position.copy(planet.position);
    scene.add(planetGlow);

    // Extra real-space background: ringed gas giant, moons, red planet, asteroids, comet
    const ringedPlanet = new THREE.Mesh(new THREE.SphereGeometry(4.5, 26, 26), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.75 }));
    ringedPlanet.position.set(-50, 12, -165);
    scene.add(ringedPlanet);
    const ringGroup = new THREE.Group();
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(7, 0.5, 8, 60), new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
    ringA.rotation.x = Math.PI / 2.3;
    ringA.rotation.z = 0.35;
    ringGroup.add(ringA);
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.35, 8, 60), new THREE.MeshBasicMaterial({ color: 0xd97706, transparent: true, opacity: 0.2, side: THREE.DoubleSide }));
    ringB.rotation.x = Math.PI / 2.3;
    ringB.rotation.z = 0.35;
    ringGroup.add(ringB);
    ringGroup.position.copy(ringedPlanet.position);
    scene.add(ringGroup);

    const redPlanet = new THREE.Mesh(new THREE.SphereGeometry(3.2, 22, 22), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.9 }));
    redPlanet.position.set(55, 20, -175);
    scene.add(redPlanet);
    const redPlanetGlow = new THREE.Mesh(new THREE.SphereGeometry(3.5, 20, 20), new THREE.MeshBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
    redPlanetGlow.position.copy(redPlanet.position);
    scene.add(redPlanetGlow);

    const moonA = new THREE.Mesh(new THREE.SphereGeometry(1.2, 14, 14), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 }));
    moonA.userData = { parent: planet, r: 11, speed: 0.35, y: 10, a: 0 };
    scene.add(moonA);
    const moonB = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 12), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 }));
    moonB.userData = { parent: redPlanet, r: 6, speed: 0.5, y: 20, a: 2 };
    scene.add(moonB);

    const asteroidMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.95, flatShading: true });
    const asteroidBelt = [];
    for (let i = 0; i < 30; i++) {
      const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + Math.random() * 0.6, 0), asteroidMat);
      const th = Math.random() * Math.PI * 2;
      const rad = 34 + Math.random() * 16;
      rock.position.set(Math.cos(th) * rad, 8 + Math.random() * 26, -95 - Math.random() * 50);
      rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      rock.userData = { speed: (Math.random() - 0.5) * 0.6 };
      scene.add(rock);
      asteroidBelt.push(rock);
    }

    const comet = new THREE.Group();
    const cometHead = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 12), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    comet.add(cometHead);
    const cometTailMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const tailSeg = new THREE.Mesh(new THREE.ConeGeometry(0.5 - i * 0.07, 3.5, 8), cometTailMat);
      tailSeg.rotation.z = Math.PI / 2;
      tailSeg.position.x = -2.2 - i * 1.6;
      comet.add(tailSeg);
    }
    comet.position.set(-35, 30, -170);
    comet.userData = { vx: 2.4, vy: -0.6, vx2: -1.4, vy2: 0.5 };
    scene.add(comet);

    const nebulaMats = [
      new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false }),
      new THREE.MeshBasicMaterial({ color: 0x0891b2, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false }),
      new THREE.MeshBasicMaterial({ color: 0xdb2777, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false }),
    ];
    const nebulaPos = [[-40, 12, -120], [45, 6, -130], [-15, 20, -140]];
    nebulaPos.forEach((np, i) => {
      const neb = new THREE.Mesh(new THREE.SphereGeometry(45 + i * 10, 20, 20), nebulaMats[i]);
      neb.position.set(np[0], np[1], np[2]);
      scene.add(neb);
    });

    const colonyMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7, metalness: 0.3 });
    const domeGlassMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.35, transparent: true, opacity: 0.85 });
    const windowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const buildColony = (sx, sy, sz, scale) => {
      const col = new THREE.Group();
      const platform = new THREE.Mesh(new THREE.CylinderGeometry(4 * scale, 4.6 * scale, 0.5 * scale, 14), colonyMat);
      platform.position.y = 0;
      col.add(platform);
      for (let i = 0; i < 3; i++) {
        const dome = new THREE.Mesh(new THREE.SphereGeometry((1.5 - i * 0.25) * scale, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), domeGlassMat);
        dome.position.set((i - 1) * 1.8 * scale, 1.3 * scale, (i === 1 ? 0 : 0.7) * scale);
        col.add(dome);
      }
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * scale, 0.09 * scale, 2.8 * scale, 6), colonyMat);
      antenna.position.set(2.5 * scale, 1.7 * scale, -0.6 * scale);
      col.add(antenna);
      const dish = new THREE.Mesh(new THREE.SphereGeometry(0.6 * scale, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), colonyMat);
      dish.position.set(2.5 * scale, 3.2 * scale, -0.6 * scale);
      col.add(dish);
      for (let i = 0; i < 8; i++) {
        const w = new THREE.Mesh(new THREE.SphereGeometry(0.05 * scale, 6, 6), windowMat);
        const angle = (i / 8) * Math.PI * 2;
        w.position.set(Math.cos(angle) * 3.4 * scale, 0.3 * scale, Math.sin(angle) * 3.4 * scale);
        col.add(w);
      }
      col.position.set(sx, sy, sz);
      return col;
    };

    scene.add(buildColony(24, 11, -135, 1));
    scene.add(buildColony(-30, 9, -150, 0.7));

    const solarSystem = new THREE.Group();
    const sun = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 20), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    solarSystem.add(sun);
    const sunGlow = new THREE.Mesh(new THREE.SphereGeometry(2.9, 20, 20), new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    solarSystem.add(sunGlow);
    const planetDefs = [
      { r: 3.6, size: 0.35, color: 0x94a3b8, speed: 0.5, y: 0 },
      { r: 5.0, size: 0.5, color: 0xfb923c, speed: 0.35, y: 0.3 },
      { r: 6.8, size: 0.75, color: 0x38bdf8, speed: 0.24, y: 0 },
      { r: 8.8, size: 0.45, color: 0xf59e0b, speed: 0.18, y: -0.3 },
      { r: 11.0, size: 0.85, color: 0x818cf8, speed: 0.12, y: 0.2 },
    ];
    const planets = planetDefs.map((pd) => {
      const orbit = new THREE.Mesh(new THREE.TorusGeometry(pd.r, 0.03, 6, 64), new THREE.MeshBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.4 }));
      orbit.rotation.x = Math.PI / 2;
      orbit.position.y = pd.y;
      solarSystem.add(orbit);
      const p = new THREE.Mesh(new THREE.SphereGeometry(pd.size, 14, 14), new THREE.MeshStandardMaterial({ color: pd.color, roughness: 0.8 }));
      p.userData = { r: pd.r, speed: pd.speed, y: pd.y, angle: Math.random() * Math.PI * 2 };
      solarSystem.add(p);
      return p;
    });
    solarSystem.position.set(-46, 18, -150);
    scene.add(solarSystem);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 260), new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.9 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -120);
    scene.add(ground);

    const grid = new THREE.GridHelper(36, 9, 0x334155, 0x1e293b);
    grid.position.set(0, 0.02, -30);
    scene.add(grid);

    const laneDividerMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.3 });
    for (const lx of [-1.5, 1.5]) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 260), laneDividerMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(lx, 0.03, -120);
      scene.add(line);
    }

    const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7, metalness: 0.5 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.4, transparent: true, opacity: 0.85 });
    const solarMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1d4ed8, emissiveIntensity: 0.3, side: THREE.DoubleSide });

    const buildSideStructure = (type) => {
      const g = new THREE.Group();
      if (type === 'habitat') {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 0.6, 12), metalMat);
        base.position.y = 0.3;
        g.add(base);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
        dome.position.y = 0.95;
        g.add(dome);
        for (let i = 0; i < 6; i++) {
          const w = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), windowMat);
          const angle = (i / 6) * Math.PI * 2;
          w.position.set(Math.cos(angle) * 1.28, 0.3, Math.sin(angle) * 1.28);
          g.add(w);
        }
      } else if (type === 'antenna') {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 4, 8), metalMat);
        mast.position.y = 2;
        g.add(mast);
        const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), metalMat);
        bowl.position.y = 4.2;
        bowl.rotation.z = 0.6;
        g.add(bowl);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), windowMat);
        tip.position.y = 4.9;
        g.add(tip);
      } else if (type === 'solar') {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.6, 8), metalMat);
        post.position.y = 0.8;
        g.add(post);
        for (let s = -1; s <= 1; s += 2) {
          const panel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 1.1), solarMat);
          panel.position.set(s * 1.2, 1.5, 0);
          g.add(panel);
        }
      } else if (type === 'module') {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.4, 12), metalMat);
        body.rotation.z = Math.PI / 2;
        body.position.y = 1.2;
        g.add(body);
        const capL = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 12), metalMat);
        capL.position.set(-1.2, 1.2, 0);
        g.add(capL);
        const capR = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 12), metalMat);
        capR.position.set(1.2, 1.2, 0);
        g.add(capR);
        for (let i = 0; i < 4; i++) {
          const w = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), windowMat);
          w.position.set(-0.9 + i * 0.6, 1.2, 0.72);
          g.add(w);
        }
      } else {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 1.4), metalMat);
        body.position.y = 1.2;
        g.add(body);
        for (let s = -1; s <= 1; s += 2) {
          const panel = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.04, 0.8), solarMat);
          panel.position.set(s * 1.2, 1.2, 0);
          g.add(panel);
        }
      }
      return g;
    };

    const buildAlienHouse = (type) => {
      const g = new THREE.Group();
      if (type === 'dome') {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.5, 10), colonyMat);
        base.position.y = 0.25;
        g.add(base);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
        dome.position.y = 1.0;
        g.add(dome);
        for (let i = 0; i < 8; i++) {
          const w = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), windowMat);
          const angle = (i / 8) * Math.PI * 2;
          w.position.set(Math.cos(angle) * 1.1, 0.5, Math.sin(angle) * 1.1);
          g.add(w);
        }
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.15), windowMat);
        door.position.set(0, 0.45, 1.28);
        g.add(door);
      } else if (type === 'mushroom') {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 1.6, 10), metalMat);
        stem.position.y = 0.8;
        g.add(stem);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc084fc, roughness: 0.6 }));
        cap.position.y = 1.8;
        g.add(cap);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), windowMat);
        dot.position.set(0.5, 2.15, 0);
        g.add(dot);
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.15), windowMat);
        door.position.set(0, 0.4, 0.5);
        g.add(door);
      } else if (type === 'crystal') {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.4, roughness: 0.3, flatShading: true }));
        spike.position.y = 1.3;
        g.add(spike);
        const spike2 = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.8, 5), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.4, roughness: 0.3, flatShading: true }));
        spike2.position.set(1.2, 0.9, 0.3);
        spike2.rotation.z = -0.4;
        g.add(spike2);
        const spike3 = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 5), new THREE.MeshStandardMaterial({ color: 0x818cf8, emissive: 0x6366f1, emissiveIntensity: 0.4, roughness: 0.3, flatShading: true }));
        spike3.position.set(-1.1, 0.7, -0.2);
        spike3.rotation.z = 0.35;
        g.add(spike3);
        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.9 }));
        glow.position.set(0, 0.4, 0);
        g.add(glow);
      } else {
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 }));
        body.scale.set(1, 1.2, 1);
        body.position.y = 1.1;
        g.add(body);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.06, 8, 24), new THREE.MeshBasicMaterial({ color: 0xf0abfc, transparent: true, opacity: 0.7 }));
        ring.rotation.x = Math.PI / 2.2;
        ring.position.y = 1.1;
        g.add(ring);
        for (let i = 0; i < 4; i++) {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), windowMat);
          eye.position.set((i - 1.5) * 0.4, 1.35, 0.85);
          g.add(eye);
        }
      }
      return g;
    };

    const alienHouseTypes = ['dome', 'mushroom', 'crystal', 'hive'];
    const alienHouses = [];
    let houseZ = -12;
    let houseSide = 1;
    for (let i = 0; i < 18; i++) {
      const hx = houseSide * (10 + Math.random() * 4);
      const ht = buildAlienHouse(alienHouseTypes[Math.floor(Math.random() * alienHouseTypes.length)]);
      const scale = 0.8 + Math.random() * 0.6;
      ht.scale.setScalar(scale);
      ht.position.set(hx, 0, houseZ);
      scene.add(ht);
      alienHouses.push(ht);
      houseZ -= 14 + Math.random() * 6;
      houseSide = -houseSide;
    }

    const sideTypes = ['habitat', 'antenna', 'solar', 'module', 'satellite'];
    const sideScenery = [];
    let scZ = -10;
    let scSide = 1;
    for (let i = 0; i < 16; i++) {
      const sx = scSide * (5.6 + Math.random() * 2.2);
      const st = buildSideStructure(sideTypes[Math.floor(Math.random() * sideTypes.length)]);
      st.position.set(sx, 0, scZ);
      scene.add(st);
      sideScenery.push(st);
      scZ -= 12 + Math.random() * 4;
      scSide = -scSide;
    }

    const heroShip = buildShip(1.1);
    heroShip.position.set(0, HERO_Y, SHIP_Z);
    scene.add(heroShip);

    const escortGroup = new THREE.Group();
    scene.add(escortGroup);
    const escorts = [];

    const buildEscorts = (count) => {
      for (let i = escorts.length - 1; i >= 0; i--) {
        escortGroup.remove(escorts[i]);
      }
      escorts.length = 0;
      const n = Math.min(Math.max(count, 0), 18);
      for (let i = 0; i < n; i++) {
        const s = buildShip(0.5);
        s.position.set(heroShip.position.x + 1, heroShip.position.y, heroShip.position.z + 1.6);
        escortGroup.add(s);
        escorts.push(s);
      }
    };
    buildEscorts(Math.max(0, ships - 1));

    const escortOff = (i) => {
      const ring = Math.floor(i / 6);
      const k = i % 6;
      const spread = 0.55 + ring * 0.5;
      const x = (k % 2 === 0 ? 1 : -1) * (Math.floor(k / 2) + 1) * 0.35 * spread;
      const z = 1.1 + ring * 0.75;
      return { x, z };
    };

    const gateColors = [0x2563eb, 0x10b981, 0xf59e0b];
    const gate = new THREE.Group();
    const wormholes = [];
    const badges = [];
    for (let i = 0; i < 3; i++) {
      const color = gateColors[i];
      const wh = new THREE.Group();
      wh.position.set(LANE_X[i], 0, 0);

      const ringMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, transparent: true, opacity: 0.9 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.26, 12, 32), ringMat);
      wh.add(ring);

      const swirlMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const disc = new THREE.Mesh(new THREE.CircleGeometry(1.05, 32), swirlMat);
      wh.add(disc);

      const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.06, 8, 24), swirlMat.clone());
      wh.add(innerRing);

      const glow = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.6, 10, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
      wh.add(glow);

      const badge = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 14), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.8 }));
      badge.position.set(0, 3.8, 0);
      wh.add(badge);
      badges.push(badge);

      gate.add(wh);
      wormholes.push({ wh, ringMat, swirlMat, disc, innerRing, base: color, baseI: 0.9 });
    }
    gate.position.set(0, 0, GATE_SPAWN_Z);
    scene.add(gate);

    const makeStone = () => {
      const g = new THREE.IcosahedronGeometry(1.0, 1);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const d = 0.8 + Math.random() * 0.35;
        pos.setXYZ(i, pos.getX(i) * d, pos.getY(i) * d, pos.getZ(i) * d);
      }
      g.computeVertexNormals();
      return g;
    };

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.95, flatShading: true });
    const droneMat = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.6 });
    const droneRingMat = new THREE.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x34d399, emissiveIntensity: 0.4 });

    const pGeo = new THREE.SphereGeometry(0.12, 6, 6);
    const chunkGeo = new THREE.IcosahedronGeometry(0.35, 0);
    const particles = [];
    const effects = [];
    let shake = 0;

    const spawnBurst = (pos, color, count, speed) => {
      for (let i = 0; i < count; i++) {
        const p = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color, transparent: true }));
        p.position.copy(pos);
        p.userData = {
          v: new THREE.Vector3((Math.random() - 0.5) * speed, (Math.random() - 0.5) * speed, (Math.random() - 0.5) * speed),
          g: 2,
          life: 1,
          decay: 1.2 + Math.random() * 0.8,
        };
        scene.add(p);
        particles.push(p);
      }
    };

    const spawnDebris = (pos, color, count, speed) => {
      for (let i = 0; i < count; i++) {
        const size = 0.15 + Math.random() * 0.3;
        const chunk = new THREE.Mesh(chunkGeo, new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }));
        chunk.scale.setScalar(size);
        chunk.position.copy(pos);
        chunk.userData = {
          v: new THREE.Vector3((Math.random() - 0.5) * speed, (Math.random() - 0.5) * speed, (Math.random() - 0.5) * speed),
          g: 3,
          spin: new THREE.Vector3((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8),
          life: 1,
          decay: 0.8 + Math.random() * 0.4,
        };
        scene.add(chunk);
        particles.push(chunk);
      }
    };

    const spawnFlash = (pos, color, grow) => {
      const flash = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
      flash.position.copy(pos);
      flash.scale.setScalar(2);
      scene.add(flash);
      effects.push({ mesh: flash, life: 0.3, grow });
    };

    const activeDrones = [];
    const activeStones = [];
    const bullets = [];

    const game = { gateState: 'approach', gateT: 0, gateDone: false, speed: 16, droneTimer: 1.2, stoneTimer: 2.2, clearFlash: 0, crashFlash: 0, shipFlash: 0 };

    const clearMeshes = (arr) => {
      for (let i = arr.length - 1; i >= 0; i--) {
        scene.remove(arr[i].mesh || arr[i]);
      }
      arr.length = 0;
    };

    const explodeShip = () => {
      spawnFlash(heroShip.position, 0xffd166, 10);
      spawnBurst(heroShip.position, 0x93c5fd, 24, 7);
      spawnBurst(heroShip.position, 0x38bdf8, 16, 9);
      spawnDebris(heroShip.position, 0x93c5fd, 14, 6);
      shake = 1.3;
      heroShip.visible = false;
      escortGroup.visible = false;
    };

    const startClear = (l) => {
      game.gateState = 'cleared';
      game.gateT = 0;
      game.gateDone = false;
      game.clearFlash = 1.2;
      if (typeof onPickRef.current === 'function') onPickRef.current(l);
      setFeedback({ text: 'CORRECT ROUTE! Moving forward — catch the bonus drones', type: 'success' });
      for (let i = 0; i < 2; i++) {
        spawnDrone(true);
      }
    };

    const startCrash = () => {
      game.gateState = 'crash';
      game.gateT = 0;
      game.gateDone = false;
      game.crashFlash = 1.2;
      explodeShip();
      setFeedback({ text: 'WRONG ROUTE — SHIP DESTROYED!', type: 'danger' });
    };

    const spawnDrone = (bonus = false) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), droneMat);
      g.add(body);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 8, 20), droneRingMat);
      ring.rotation.x = Math.PI / 2;
      g.add(ring);
      const lane = Math.floor(Math.random() * 3);
      g.position.set(LANE_X[lane], 0.9, bonus ? -30 : -60);
      scene.add(g);
      activeDrones.push({ mesh: g, lane, bonus });
    };

    const spawnStone = () => {
      const m = new THREE.Mesh(makeStone(), stoneMat);
      const lane = Math.floor(Math.random() * 3);
      m.position.set(LANE_X[lane], 1.2, -55);
      scene.add(m);
      activeStones.push({ mesh: m, lane, hp: 2 });
    };

    const fire = () => {
      if (stateRef.current !== 'playing') return;
      if (game.gateState !== 'approach') return;
      if (ammoRef.current <= 0) {
        setFeedback({ text: 'No ammo! Collect drones for +1 bullet each', type: 'danger' });
        setTimeout(() => setFeedback(null), 1800);
        return;
      }
      ammoRef.current--;
      if (typeof onFireRef.current === 'function') onFireRef.current();
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
      b.position.set(LANE_X[laneRef.current], 1.3, SHIP_Z - 0.2);
      scene.add(b);
      bullets.push({ mesh: b, lane: laneRef.current });
    };

    const hitStone = (stone) => {
      stone.hp--;
      spawnFlash(stone.mesh.position, 0xffd166, 6);
      spawnBurst(stone.mesh.position, 0xfbbf24, 10, 5);
      shake = 0.7;
      if (stone.hp <= 0) {
        spawnFlash(stone.mesh.position, 0xfff3c4, 12);
        spawnBurst(stone.mesh.position, 0xffa94d, 22, 9);
        spawnDebris(stone.mesh.position, 0x94a3b8, 14, 7);
        scene.remove(stone.mesh);
        const idx = activeStones.indexOf(stone);
        if (idx >= 0) activeStones.splice(idx, 1);
      }
    };

    const reset = () => {
      game.gateState = 'approach';
      game.gateT = 0;
      game.gateDone = false;
      game.speed = 16;
      game.clearFlash = 0;
      game.crashFlash = 0;
      game.shipFlash = 0;
      game.droneTimer = 1.2;
      game.stoneTimer = 2.2;
      gate.position.z = GATE_SPAWN_Z;
      heroShip.visible = true;
      heroShip.scale.set(1, 1, 1);
      escortGroup.visible = true;
      clearMeshes(activeDrones);
      clearMeshes(activeStones);
      clearMeshes(bullets);
      setLane(1);
      laneRef.current = 1;
      setFeedback(null);
    };

    worldRef.current = { heroShip, escorts, escortGroup, gate, wormholes, badges, game, activeDrones, activeStones, bullets, fire, reset, buildEscorts, escortOff, scene, camera, renderer };

    let animationFrameId;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const laneI = laneRef.current;
      const targetX = LANE_X[laneI];

      let targetSpeed;
      if (game.gateState === 'crash') {
        targetSpeed = 0;
      } else if (game.gateState === 'approach' && gate.position.z > -55) {
        const t = THREE.MathUtils.clamp((gate.position.z + 55) / 55, 0, 1);
        targetSpeed = 16 - 11 * t;
      } else {
        targetSpeed = 16;
      }
      game.speed = THREE.MathUtils.lerp(game.speed, targetSpeed, 0.04);

      grid.position.z += game.speed * delta;
      if (grid.position.z > 0) grid.position.z -= 36;
      sideScenery.forEach((sc) => {
        sc.position.z += game.speed * delta;
        if (sc.position.z > 16) sc.position.z = -180 - Math.random() * 30;
      });
      alienHouses.forEach((h) => {
        h.position.z += game.speed * delta;
        if (h.position.z > 16) h.position.z = -200 - Math.random() * 40;
      });

      heroShip.position.x = THREE.MathUtils.lerp(heroShip.position.x, targetX, 0.16);
      heroShip.position.y = HERO_Y + Math.sin(elapsed * 2.2) * 0.08;
      heroShip.rotation.y = THREE.MathUtils.lerp(heroShip.rotation.y, - (targetX - heroShip.position.x) * 0.07, 0.1);
      heroShip.rotation.z = (targetX - heroShip.position.x) * 0.05;
      if (game.shipFlash > 0) {
        game.shipFlash -= delta;
        heroShip.scale.set(1.12, 1.12, 1.12);
      } else {
        heroShip.scale.set(1, 1, 1);
      }

      escorts.forEach((esc, i) => {
        const off = escortOff(i);
        esc.position.x = THREE.MathUtils.lerp(esc.position.x, heroShip.position.x + off.x, 0.1);
        esc.position.z = THREE.MathUtils.lerp(esc.position.z, heroShip.position.z + off.z, 0.1);
        esc.position.y = heroShip.position.y + Math.sin(elapsed * 3 + i) * 0.04;
        esc.rotation.y = Math.sin(elapsed * 2 + i) * 0.08;
      });

      gate.position.z += game.speed * delta;

      if (game.clearFlash > 0) game.clearFlash -= delta * 1.2;
      if (game.crashFlash > 0) game.crashFlash -= delta * 1.2;
      wormholes.forEach((w, i) => {
        w.disc.rotation.z += delta * (1.6 + i * 0.5);
        w.innerRing.rotation.z -= delta * (2.4 + i * 0.3);
        if (game.clearFlash > 0) {
          w.ringMat.emissive.setHex(0x34d399);
          w.ringMat.emissiveIntensity = 0.5 + game.clearFlash;
          w.swirlMat.color.setHex(0x34d399);
        } else if (game.crashFlash > 0) {
          w.ringMat.emissive.setHex(0xef4444);
          w.ringMat.emissiveIntensity = 0.5 + game.crashFlash;
          w.swirlMat.color.setHex(0xef4444);
        } else {
          w.ringMat.emissive.setHex(w.base);
          w.ringMat.emissiveIntensity = w.baseI;
          w.swirlMat.color.setHex(w.base);
        }
      });

      if (game.gateState === 'approach') {
        if (gate.position.z >= SHIP_Z - 0.2) {
          const l = laneRef.current;
          if (l === correctRef.current) {
            startClear(l);
          } else {
            if (typeof onPickRef.current === 'function') onPickRef.current(l);
            // Wrong route: keep flying so the run continues — the controller
            // halves the fleet, and only crashes when ships reach 0.
            game.gateState = 'passed';
            game.gateT = 0;
            game.gateDone = false;
            game.crashFlash = 1.2;
            setFeedback({ text: 'WRONG ROUTE — FLEET HALVED!', type: 'danger' });
          }
        }
      } else if (game.gateState === 'cleared' || game.gateState === 'passed' || game.gateState === 'crash') {
        game.gateT += delta;
        if (game.gateT > 1.5 && !game.gateDone) {
          game.gateDone = true;
          if (typeof onReadyRef.current === 'function') onReadyRef.current();
        }
      }

      if (stateRef.current === 'gameover' && game.gateState !== 'crash') {
        startCrash();
      }

      // Keep the world continuous: once the gate has flown past the ship and
      // the next question is ready, recycle it back into an approach ahead
      // instead of teleporting a fresh chunk / replacing the old world.
      if (game.gateDone && game.gateState !== 'crash' && gate.position.z > 20) {
        gate.position.z = GATE_SPAWN_Z;
        game.gateState = 'approach';
        game.gateT = 0;
        game.gateDone = false;
        game.clearFlash = 0;
        game.crashFlash = 0;
        game.droneTimer = 1.2;
        game.stoneTimer = 2.2;
        setFeedback(null);
      }

      if (game.gateState === 'approach') {
        game.droneTimer -= delta;
        if (game.droneTimer <= 0) {
          game.droneTimer = 2.2;
          spawnDrone();
        }
        game.stoneTimer -= delta;
        if (game.stoneTimer <= 0) {
          game.stoneTimer = 3.8;
          spawnStone();
        }
      }

      for (let i = activeDrones.length - 1; i >= 0; i--) {
        const d = activeDrones[i];
        d.mesh.position.z += game.speed * delta;
        d.mesh.rotation.z += delta * 5;
        d.mesh.position.y = 0.9 + Math.sin(elapsed * 6 + i) * 0.2;
        if (d.mesh.position.z >= SHIP_Z - 0.6) {
          if (d.lane === laneRef.current) {
            scene.remove(d.mesh);
            activeDrones.splice(i, 1);
            spawnBurst(heroShip.position, 0x34d399, 14, 3);
            game.shipFlash = 0.25;
            if (typeof onCollectRef.current === 'function') onCollectRef.current();
          } else if (d.mesh.position.z > 4) {
            scene.remove(d.mesh);
            activeDrones.splice(i, 1);
          }
        }
      }

      for (let i = activeStones.length - 1; i >= 0; i--) {
        const s = activeStones[i];
        s.mesh.position.z += game.speed * delta;
        s.mesh.rotation.y += delta * 0.8;
        s.mesh.rotation.x += delta * 0.4;
        if (s.mesh.position.z >= SHIP_Z - 0.6) {
          if (s.lane === laneRef.current) {
            scene.remove(s.mesh);
            activeStones.splice(i, 1);
            spawnFlash(heroShip.position, 0xef4444, 8);
            spawnBurst(heroShip.position, 0x94a3b8, 16, 7);
            shake = 1.0;
            game.shipFlash = 0.4;
            if (typeof onShipHitRef.current === 'function') onShipHitRef.current();
          } else if (s.mesh.position.z > 4) {
            scene.remove(s.mesh);
            activeStones.splice(i, 1);
          }
        }
      }

      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.mesh.position.z -= 55 * delta;
        let hit = false;
        for (const s of activeStones) {
          if (s.lane === b.lane && Math.abs(s.mesh.position.z - b.mesh.position.z) < 0.9 && s.mesh.position.z < b.mesh.position.z) {
            hit = true;
            scene.remove(b.mesh);
            bullets.splice(i, 1);
            hitStone(s);
            break;
          }
        }
        if (!hit && b.mesh.position.z < -70) {
          scene.remove(b.mesh);
          bullets.splice(i, 1);
        }
      }

      if (shake > 0) {
        camera.position.set((Math.random() - 0.5) * shake * 0.5, 4.6 + (Math.random() - 0.5) * shake * 0.5, 13);
        shake -= delta * 1.5;
      } else {
        camera.position.set(0, 4.6, 13);
      }
      camera.lookAt(0, 1.4, -25);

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

      const currentW = mount.clientWidth || 680;
      const currentH = mount.clientHeight || 460;
      optionCardRefs.current.forEach((el, i) => {
        if (!el) return;
        const v = new THREE.Vector3(LANE_X[i], 3.8, gate.position.z);
        v.project(camera);
        const sx = ((v.x + 1) * currentW) / 2;
        const sy = ((-v.y + 1) * currentH) / 2;
        const isVisible = gate.position.z >= -100 && gate.position.z <= 2;
        const scale = Math.max(0.75, Math.min(1.0, (gate.position.z + 100) / 100));
        el.style.left = `${sx}px`;
        el.style.top = `${sy}px`;
        el.style.transform = `translate(-50%, -100%) scale(${scale})`;
        el.style.visibility = isVisible ? 'visible' : 'hidden';
        el.style.opacity = isVisible ? '1' : '0';
      });

      stars.rotation.y += delta * 0.008;
      bigStars.rotation.y += delta * 0.004;
      sunGlow.material.opacity = 0.3 + Math.sin(elapsed * 3) * 0.1;
      planets.forEach((p) => {
        p.userData.angle += delta * p.userData.speed;
        p.position.set(Math.cos(p.userData.angle) * p.userData.r, p.userData.y, Math.sin(p.userData.angle) * p.userData.r);
      });
      solarSystem.rotation.z += delta * 0.01;

      ringGroup.rotation.z += delta * 0.02;
      moonA.userData.a += delta * moonA.userData.speed;
      moonA.position.set(
        moonA.userData.parent.position.x + Math.cos(moonA.userData.a) * moonA.userData.r,
        moonA.userData.y,
        moonA.userData.parent.position.z + Math.sin(moonA.userData.a) * moonA.userData.r
      );
      moonB.userData.a += delta * moonB.userData.speed;
      moonB.position.set(
        moonB.userData.parent.position.x + Math.cos(moonB.userData.a) * moonB.userData.r,
        moonB.userData.y,
        moonB.userData.parent.position.z + Math.sin(moonB.userData.a) * moonB.userData.r
      );
      asteroidBelt.forEach((rock) => {
        rock.rotation.x += delta * rock.userData.speed;
        rock.rotation.y += delta * rock.userData.speed;
      });
      comet.position.x += comet.userData.vx * delta;
      comet.position.y += comet.userData.vy * delta;
      if (comet.position.x > 40) {
        comet.position.x = -55;
        comet.userData.vx = -comet.userData.vx;
        comet.userData.vy = -comet.userData.vy;
      } else if (comet.position.x < -55) {
        comet.position.x = 40;
        comet.userData.vx = -comet.userData.vx;
        comet.userData.vy = -comet.userData.vy;
      }
      if (comet.position.y > 42 || comet.position.y < 20) {
        comet.userData.vy = -comet.userData.vy;
      }
      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      const w = mount.clientWidth || 680;
      const h = mount.clientHeight || 460;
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
      activeDrones.forEach((d) => scene.remove(d.mesh));
      activeStones.forEach((s) => scene.remove(s.mesh));
      bullets.forEach((b) => scene.remove(b.mesh));
      alienHouses.forEach((h) => scene.remove(h));
      asteroidBelt.forEach((r) => scene.remove(r));
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      worldRef.current = null;
    };
  }, [buildShip]);

  useEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    world.reset();
  }, [resetKey]);

  useEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    world.buildEscorts(Math.max(0, ships - 1));
  }, [ships, buildShip]);

  const fireNow = () => {
    const world = worldRef.current;
    if (!world) return;
    world.fire();
  };

  const selectOption = (i) => {
    if (stateRef.current !== 'playing') return;
    changeLane(i);
  };

  const handleKeyRef = useRef(() => {});
  useEffect(() => {
    handleKeyRef.current = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLeft();
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveRight();
      else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        fireNow();
      } else if (e.key === '1') selectOption(0);
      else if (e.key === '2') selectOption(1);
      else if (e.key === '3') selectOption(2);
    };
  });

  useEffect(() => {
    const hk = (e) => handleKeyRef.current(e);
    window.addEventListener('keydown', hk);
    return () => window.removeEventListener('keydown', hk);
  }, []);

  const colors = ['#2563eb', '#10b981', '#f59e0b'];
  const labels = ['A', 'B', 'C'];

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        borderRadius: isFullscreen ? '0' : '20px',
        overflow: 'hidden',
        border: isFullscreen ? 'none' : '1px solid var(--glass-border)',
        boxShadow: 'var(--glass-shadow)',
        background: '#05070f',
        userSelect: 'none',
        width: '100%',
        height: isFullscreen ? '100vh' : '460px',
      }}
    >
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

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

      <div style={{ position: 'absolute', top: '12px', left: '12px', zIndex: 100, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ background: 'rgba(15, 23, 42, 0.88)', border: '1px solid rgba(168, 85, 247, 0.4)', borderRadius: '12px', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
          <Rocket size={18} color="#a855f7" />
          <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#a855f7' }}>{ships}</span>
        </div>
        <div style={{ background: 'rgba(15, 23, 42, 0.88)', border: '1px solid rgba(56, 189, 248, 0.4)', borderRadius: '12px', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
          <Crosshair size={18} color="#38bdf8" />
          <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#38bdf8' }}>{ammo}</span>
        </div>
      </div>

      <div style={{ position: 'absolute', top: '12px', right: isFullscreen ? '160px' : '150px', zIndex: 100, background: 'rgba(15, 23, 42, 0.88)', border: '1px solid rgba(245, 158, 11, 0.4)', borderRadius: '12px', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
        <Target size={18} color="#f59e0b" />
        <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#f59e0b' }}>Q {questionIndex} / {totalQuestions}</span>
      </div>

      <div style={{ position: 'absolute', top: '12px', left: '50%', transform: 'translateX(-50%)', zIndex: 90, width: 'calc(100% - 340px)', maxWidth: '480px', background: 'rgba(15, 23, 42, 0.92)', border: '1px solid var(--glass-border)', borderRadius: '14px', padding: '8px 14px', textAlign: 'center', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', boxShadow: '0 6px 24px rgba(0, 0, 0, 0.4)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '2px' }}>
          <HelpCircle size={13} color="#a855f7" />
          <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#a855f7', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Ride the correct route
          </span>
        </div>
        <p style={{ fontSize: '0.82rem', fontWeight: 700, color: '#ffffff', margin: 0, lineHeight: 1.35 }}>
          {question}
        </p>
      </div>

      {options.map((opt, i) => {
        const isCurrentLane = lane === i;
        return (
          <div
            key={i}
            ref={(el) => { optionCardRefs.current[i] = el; }}
            onClick={() => selectOption(i)}
            style={{
              position: 'absolute',
              left: '-999px',
              top: '-999px',
              transform: 'translate(-50%, -100%)',
              visibility: 'hidden',
              opacity: 0,
              zIndex: 95,
              minWidth: '110px',
              maxWidth: '180px',
              background: isCurrentLane ? 'rgba(15, 23, 42, 0.96)' : 'rgba(15, 23, 42, 0.85)',
              border: `2px solid ${isCurrentLane ? colors[i] : 'rgba(255, 255, 255, 0.2)'}`,
              borderRadius: '12px',
              padding: '6px 10px',
              textAlign: 'center',
              cursor: 'pointer',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              boxShadow: isCurrentLane ? `0 0 16px ${colors[i]}88` : '0 4px 16px rgba(0,0,0,0.5)',
              transition: 'transform 0.1s ease, border-color 0.2s ease',
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', borderRadius: '50%', background: colors[i], color: '#ffffff', fontWeight: 800, fontSize: '0.7rem', marginBottom: '2px' }}>
              {labels[i]}
            </div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#ffffff', lineHeight: 1.2 }}>
              {opt}
            </div>
          </div>
        );
      })}

      {feedback && (
        <div style={{ position: 'absolute', bottom: '92px', left: '50%', transform: 'translateX(-50%)', zIndex: 110, padding: '10px 20px', borderRadius: '14px', background: feedback.type === 'success' ? 'rgba(16, 185, 129, 0.92)' : 'rgba(239, 68, 68, 0.92)', color: '#ffffff', fontSize: '0.85rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 8px 24px rgba(0,0,0,0.4)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
          {feedback.text}
        </div>
      )}

      <div style={{ position: 'absolute', bottom: '14px', left: '50%', transform: 'translateX(-50%)', zIndex: 100, display: 'flex', alignItems: 'center', gap: '10px' }}>
        <button
          onClick={moveLeft}
          disabled={state !== 'playing'}
          className="btn-outline"
          style={{ padding: '10px 14px', fontSize: '0.8rem', fontWeight: 700, background: 'rgba(15, 23, 42, 0.85)', color: '#ffffff', display: 'flex', alignItems: 'center', gap: '4px', fontFamily: 'inherit', opacity: state === 'playing' ? 1 : 0.5 }}
        >
          <ChevronLeft size={16} /> LEFT
        </button>

        <button
          onClick={fireNow}
          disabled={state !== 'playing' || ammo <= 0}
          className="btn-primary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 26px', fontSize: '0.9rem', fontWeight: 800, fontFamily: 'inherit', opacity: state === 'playing' && ammo > 0 ? 1 : 0.5 }}
        >
          <Crosshair size={16} /> {ammo > 0 ? 'FIRE' : 'NO AMMO'}
        </button>

        <button
          onClick={moveRight}
          disabled={state !== 'playing'}
          className="btn-outline"
          style={{ padding: '10px 14px', fontSize: '0.8rem', fontWeight: 700, background: 'rgba(15, 23, 42, 0.85)', color: '#ffffff', display: 'flex', alignItems: 'center', gap: '4px', fontFamily: 'inherit', opacity: state === 'playing' ? 1 : 0.5 }}
        >
          RIGHT <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};

export default AlienFleet3D;