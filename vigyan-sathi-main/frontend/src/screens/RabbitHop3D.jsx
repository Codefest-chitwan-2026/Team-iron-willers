import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  Carrot,
  Heart,
  Target,
  HelpCircle,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle
} from 'lucide-react';


const RabbitHop3D = ({
  question = 'What is the correct answer?',
  options = ['Option A', 'Option B', 'Option C'],
  correct = 0,
  questionIndex = 1,
  totalQuestions = 5,
  state = 'playing', // playing | correct | gameover | idle
  onPick,
  onReady,
}) => {
  const containerRef = useRef(null);
  const mountRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);


  const [score, setScore] = useState(0);
  const [chances, setChances] = useState(1);
  const [lane, setLane] = useState(1); // 0 = Left, 1 = Center, 2 = Right
  const [feedback, setFeedback] = useState(null);


  const [optionScreenPositions, setOptionScreenPositions] = useState([
    { x: -999, y: -999, visible: false, scale: 1 },
    { x: -999, y: -999, visible: false, scale: 1 },
    { x: -999, y: -999, visible: false, scale: 1 },
  ]);

  const stateRef = useRef(state);
  const onPickRef = useRef(onPick);
  const onReadyRef = useRef(onReady);
  const correctRef = useRef(correct);
  const optionsRef = useRef(options);
  const questionRef = useRef(question);
  const qIdxRef = useRef(questionIndex);
  const qTotalRef = useRef(totalQuestions);

  const laneRef = useRef(lane);
  const scoreRef = useRef(score);
  const chancesRef = useRef(chances);

  useEffect(() => {
    stateRef.current = state;
    onPickRef.current = onPick;
    onReadyRef.current = onReady;
    correctRef.current = correct;
    optionsRef.current = options;
    questionRef.current = question;
    qIdxRef.current = questionIndex;
    qTotalRef.current = totalQuestions;
  }, [state, onPick, onReady, correct, options, question, questionIndex, totalQuestions]);

  // Toggle Fullscreen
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

     // Sync lane changes from keyboard or touch
  const changeLane = useCallback((newLane) => {
    if (newLane < 0 || newLane > 2) return;
    setLane(newLane);
    laneRef.current = newLane;
  }, []);

  const moveLeft = useCallback(() => changeLane(laneRef.current - 1), [changeLane]);
  const moveRight = useCallback(() => changeLane(laneRef.current + 1), [changeLane]);

        // Three.js 3D Engine Implementation 

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || 680;
    const height = mount.clientHeight || 360;

          //  Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x38bdf8); // Sky Blue
    scene.fog = new THREE.FogExp2(0x38bdf8, 0.012);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 3.6, 8.5);
    camera.lookAt(0, 1.2, -20);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

          // Lights
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x16a34a, 1.4);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.6);
    dirLight.position.set(6, 14, 8);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    const ambLight = new THREE.AmbientLight(0x22c55e, 0.5);
    scene.add(ambLight);

          // 3D Track, Ground & 3D Distant Green Mountain Ranges
    const laneXCoords = [-3.0, 0, 3.0];

    // Track Ground Bed
    const trackGeo = new THREE.PlaneGeometry(9, 200);
    const trackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const track = new THREE.Mesh(trackGeo, trackMat);
    track.rotation.x = -Math.PI / 2;
    track.position.set(0, 0, -80);
    track.receiveShadow = true;
    scene.add(track);

          // Side Grass Floors 
    const grassGeo = new THREE.PlaneGeometry(80, 200);
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.9 });
    const grass = new THREE.Mesh(grassGeo, grassMat);
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(0, -0.02, -80);
    grass.receiveShadow = true;
    scene.add(grass);

    
    const mountainsGroup = new THREE.Group();

  
    const peakMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
    for (let i = 0; i < 8; i++) {
      const peakGeo = new THREE.ConeGeometry(14 + Math.random() * 8, 24 + Math.random() * 12, 5);
      const peak = new THREE.Mesh(peakGeo, peakMat);
      const px = (i - 3.5) * 22 + (Math.random() - 0.5) * 6;
      peak.position.set(px, 6, -165);
      mountainsGroup.add(peak);
    }


    const hillMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 });
    for (let i = 0; i < 10; i++) {
      const hillGeo = new THREE.DodecahedronGeometry(12 + Math.random() * 6, 2);
      const hill = new THREE.Mesh(hillGeo, hillMat);
      const hx = (i - 4.5) * 16;
      hill.position.set(hx, 1, -145);
      mountainsGroup.add(hill);
    }
    scene.add(mountainsGroup);

    const dividerMat = new THREE.MeshBasicMaterial({ color: 0xffffff, opacity: 0.35, transparent: true });
    for (let l = -1.5; l <= 1.5; l += 3.0) {
      const lineGeo = new THREE.PlaneGeometry(0.12, 200);
      const line = new THREE.Mesh(lineGeo, dividerMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(l, 0.01, -80);
      scene.add(line);
    }

    // Roadside 3D Trees 
    const treeGroup = new THREE.Group();
    const treeTrunkGeo = new THREE.CylinderGeometry(0.3, 0.45, 4, 8);
    const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const treeCanopyGeo = new THREE.DodecahedronGeometry(2.2, 1);
    const treeCanopyMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });

    for (let z = 0; z > -180; z -= 14) {
      const tL = new THREE.Group();
      const trunkL = new THREE.Mesh(treeTrunkGeo, treeTrunkMat);
      trunkL.position.y = 2;
      tL.add(trunkL);
      const canopyL = new THREE.Mesh(treeCanopyGeo, treeCanopyMat);
      canopyL.position.y = 4.5;
      tL.add(canopyL);
      tL.position.set(-6.8, 0, z);
      treeGroup.add(tL);

      const tR = new THREE.Group();
      const trunkR = new THREE.Mesh(treeTrunkGeo, treeTrunkMat);
      trunkR.position.y = 2;
      tR.add(trunkR);
      const canopyR = new THREE.Mesh(treeCanopyGeo, treeCanopyMat);
      canopyR.position.y = 4.5;
      tR.add(canopyR);
      tR.position.set(6.8, 0, z);
      treeGroup.add(tR);
    }
    scene.add(treeGroup);


    const starGeo = new THREE.BufferGeometry();
    const starPositions = [];
    for (let i = 0; i < 150; i++) {
      starPositions.push(
        (Math.random() - 0.5) * 60,
        Math.random() * 20 + 2,
        -Math.random() * 160
      );
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xfef08a, size: 0.18, transparent: true, opacity: 0.8 });
    const fireflies = new THREE.Points(starGeo, starMat);
    scene.add(fireflies);


    const caveGroup = new THREE.Group();
    const caveColors = [0x2563eb, 0x10b981, 0xf59e0b]; // Blue, Green, Amber

    for (let i = 0; i < 3; i++) {
      const x = laneXCoords[i];
      const cave = new THREE.Group();

      // Rocky Mountain Arch Frame
      const archGeo = new THREE.TorusGeometry(1.6, 0.55, 12, 24, Math.PI);
      const archMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.95 });
      const arch = new THREE.Mesh(archGeo, archMat);
      arch.position.set(0, 1.6, 0);
      arch.castShadow = true;
      cave.add(arch);

      // Dark Interior Hole
      const holeGeo = new THREE.CircleGeometry(1.4, 24);
      const holeMat = new THREE.MeshBasicMaterial({ color: 0x020617 });
      const hole = new THREE.Mesh(holeGeo, holeMat);
      hole.position.set(0, 1.4, -0.05);
      cave.add(hole);

      // Timber Arch Support Beams
      const beamGeo = new THREE.BoxGeometry(0.25, 3.0, 0.35);
      const beamMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
      const beamL = new THREE.Mesh(beamGeo, beamMat);
      beamL.position.set(-1.45, 1.5, 0.05);
      cave.add(beamL);
      const beamR = new THREE.Mesh(beamGeo, beamMat);
      beamR.position.set(1.45, 1.5, 0.05);
      cave.add(beamR);

      const topBeamGeo = new THREE.BoxGeometry(3.2, 0.25, 0.35);
      const topBeam = new THREE.Mesh(topBeamGeo, beamMat);
      topBeam.position.set(0, 3.0, 0.05);
      cave.add(topBeam);

      // Glowing Portal Entrance Light
      const ringLightGeo = new THREE.TorusGeometry(1.35, 0.08, 8, 24, Math.PI);
      const ringLightMat = new THREE.MeshStandardMaterial({
        color: caveColors[i],
        emissive: caveColors[i],
        emissiveIntensity: 0.8,
      });
      const ringLight = new THREE.Mesh(ringLightGeo, ringLightMat);
      ringLight.position.set(0, 1.6, 0.08);
      cave.add(ringLight);

      // Badge Sphere Above Cave
      const badgeGeo = new THREE.SphereGeometry(0.35, 16, 16);
      const badgeMat = new THREE.MeshStandardMaterial({
        color: caveColors[i],
        emissive: caveColors[i],
        emissiveIntensity: 0.5,
      });
      const badge = new THREE.Mesh(badgeGeo, badgeMat);
      badge.position.set(0, 3.6, 0.1);
      cave.add(badge);

      cave.position.set(x, 0, -75);
      caveGroup.add(cave);
    }
    scene.add(caveGroup);

         //3D Animated Rabbit
    const rabbit = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.6 });
    const earInnerMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 });

       // Body
    const bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.44, 20, 20), furMat);
    bodyMesh.scale.set(1, 0.85, 1.15);
    bodyMesh.position.y = 0.48;
    bodyMesh.castShadow = true;
    rabbit.add(bodyMesh);

              // Head
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.35, 20, 20), furMat);
    headMesh.position.set(0, 0.95, -0.32);
    headMesh.castShadow = true;
    rabbit.add(headMesh);

               // Ears
    const earGeo = new THREE.CapsuleGeometry(0.08, 0.45, 6, 12);
    const earL = new THREE.Mesh(earGeo, furMat);
    earL.position.set(-0.13, 1.5, -0.3);
    earL.rotation.z = 0.15;
    rabbit.add(earL);

    const earR = new THREE.Mesh(earGeo, furMat);
    earR.position.set(0.13, 1.5, -0.3);
    earR.rotation.z = -0.15;
    rabbit.add(earR);

     // Nose
    const noseMesh = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), earInnerMat);
    noseMesh.position.set(0, 0.92, -0.66);
    rabbit.add(noseMesh);

          // Tail
    const tailMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    tailMesh.position.set(0, 0.45, 0.52);
    rabbit.add(tailMesh);

    rabbit.position.set(0, 0, 1.8);
    scene.add(rabbit);

    // 6. 3D Floating Carrots Engine
    const carrotsGroup = new THREE.Group();
    const carrotBodyGeo = new THREE.ConeGeometry(0.22, 0.75, 10);
    const carrotBodyMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const carrotLeafGeo = new THREE.ConeGeometry(0.14, 0.4, 8);
    const carrotLeafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e });

    const carrotsData = [];
    for (let i = 0; i < 8; i++) {
      const cGroup = new THREE.Group();
      const body = new THREE.Mesh(carrotBodyGeo, carrotBodyMat);
      body.rotation.x = Math.PI;
      body.position.y = 0.38;
      cGroup.add(body);

      const leaves = new THREE.Mesh(carrotLeafGeo, carrotLeafMat);
      leaves.position.y = 0.85;
      cGroup.add(leaves);

      const laneI = Math.floor(Math.random() * 3);
      const zPos = -15 - i * 12 - Math.random() * 6;
      cGroup.position.set(laneXCoords[laneI], 0.5, zPos);
      carrotsGroup.add(cGroup);

      carrotsData.push({ mesh: cGroup, lane: laneI, z: zPos, collected: false });
    }
    scene.add(carrotsGroup);

     const pGeo = new THREE.SphereGeometry(0.08, 6, 6);
    const activeParticles = [];

    const spawn3DParticles = (posVec3, colorHex, count = 15) => {
      const pMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true });
      for (let i = 0; i < count; i++) {
        const pMesh = new THREE.Mesh(pGeo, pMat);
        pMesh.position.copy(posVec3);
        pMesh.userData = {
          vx: (Math.random() - 0.5) * 0.3,
          vy: Math.random() * 0.3 + 0.1,
          vz: (Math.random() - 0.5) * 0.3,
          life: 1.0,
        };
        scene.add(pMesh);
        activeParticles.push(pMesh);
      }
    };

       // Main Render Loop
    let animationFrameId;
    let clock = new THREE.Clock();
    let speed = 9.5; // Smooth, relaxed pace
    let isEntered = false;
    let isCrashed = false;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      const currentW = mount.clientWidth || 680;
      const currentH = mount.clientHeight || 360;

              // Smooth Rabbit Lane Movement
      const targetX = laneXCoords[laneRef.current] || 0;
      rabbit.position.x = THREE.MathUtils.lerp(rabbit.position.x, targetX, 0.18);

      const gallop = Math.abs(Math.sin(elapsed * 10)) * 0.16;
      rabbit.position.y = gallop;
      earL.rotation.z = 0.15 + Math.sin(elapsed * 8) * 0.1;
      earR.rotation.z = -0.15 - Math.sin(elapsed * 8) * 0.1;

             // Move Roadside Trees
      treeGroup.position.z += speed * delta;
      if (treeGroup.position.z >= 14) {
        treeGroup.position.z = 0;
      }

      mountainsGroup.rotation.y = Math.sin(elapsed * 0.02) * 0.02;

      carrotsData.forEach((cData) => {
        cData.mesh.position.z += speed * delta;
        cData.mesh.rotation.y += 0.03;

        if (!cData.collected && cData.mesh.position.z >= 1.2 && cData.mesh.position.z <= 2.4) {
          if (cData.lane === laneRef.current) {
            cData.collected = true;
            cData.mesh.visible = false;

            const newScore = scoreRef.current + 1;
            scoreRef.current = newScore;
            setScore(newScore);

            spawn3DParticles(cData.mesh.position, 0xf97316, 12);

            if (newScore % 10 === 0) {
              const newChances = chancesRef.current + 1;
              chancesRef.current = newChances;
              setChances(newChances);
              setFeedback({ text: '❤️ +1 EXTRA CHANCE GAINED!', type: 'success' });
              setTimeout(() => setFeedback(null), 2500);
            }
          }
        }

        if (cData.mesh.position.z > 5) {
          cData.lane = Math.floor(Math.random() * 3);
          cData.mesh.position.x = laneXCoords[cData.lane];
          cData.mesh.position.z = -70 - Math.random() * 20;
          cData.collected = false;
          cData.mesh.visible = true;
        }
      });

      // Move MCQ Caves towards rabbit
      if (!isEntered && !isCrashed) {
        caveGroup.position.z += speed * 0.7 * delta;
      }

      // ONLY SHOW OPTION CARDS WHEN CAVEMOUTH IS APPROACHING (between caveZWorld >= -45 and caveZWorld <= 2)
      const caveZWorld = caveGroup.position.z - 75;

      const newOptionPositions = [0, 1, 2].map((i) => {
        const cavePos3D = new THREE.Vector3(laneXCoords[i], 3.8, caveZWorld);
        cavePos3D.project(camera);

        const screenX = ((cavePos3D.x + 1) * currentW) / 2;
        const screenY = ((-cavePos3D.y + 1) * currentH) / 2;

        // ONLY visible when caves approach (caveZWorld >= -45), NOT at starting horizon!
        const isVisible = caveZWorld >= -45 && caveZWorld <= 2;
        const scale = Math.max(0.75, Math.min(1.0, (caveZWorld + 45) / 45));

        return { x: screenX, y: screenY, visible: isVisible, scale };
      });

      setOptionScreenPositions(newOptionPositions);

      // Cave Entry Dash Animation
      if (isEntered) {
        rabbit.position.z = THREE.MathUtils.lerp(rabbit.position.z, -74, 0.12);
        rabbit.scale.lerp(new THREE.Vector3(0.05, 0.05, 0.05), 0.12);
      }

      // Cave Clearance Check (When cave reaches rabbit at Z = 1.8)
      if (caveGroup.position.z >= 73 && !isEntered && !isCrashed) {
        const correctLane = correctRef.current;
        const currentLane = laneRef.current;

        if (currentLane === correctLane) {
          // CORRECT CAVE CLEARED!
          isEntered = true;
          spawn3DParticles(rabbit.position, 0x10b981, 35);
          setFeedback({ text: 'CORRECT CAVE CLEARED!', type: 'success' });

          if (typeof onPickRef.current === 'function') {
            onPickRef.current(currentLane);
          }

          // Seamlessly reset cave position & load next round without unmounting or leaving Fullscreen!
          setTimeout(() => {
            caveGroup.position.z = 0;
            rabbit.position.set(0, 0, 1.8);
            rabbit.scale.set(1, 1, 1);
            isEntered = false;
            setFeedback(null);
            if (typeof onReadyRef.current === 'function') {
              onReadyRef.current();
            }
          }, 1100);
        } else {
          // WRONG CAVE HIT!
          if (chancesRef.current > 1) {
            isCrashed = true;
            const newChances = chancesRef.current - 1;
            chancesRef.current = newChances;
            setChances(newChances);

            spawn3DParticles(rabbit.position, 0xef4444, 25);
            setFeedback({ text: '❤️ EXTRA CHANCE USED! RETRYING...', type: 'danger' });

            setTimeout(() => {
              caveGroup.position.z = 0;
              isCrashed = false;
              setFeedback(null);
            }, 1200);
          } else {
            isCrashed = true;
            spawn3DParticles(rabbit.position, 0xdc2626, 25);
            setFeedback({ text: 'WRONG CAVE!', type: 'danger' });

            if (typeof onPickRef.current === 'function') {
              onPickRef.current(currentLane);
            }

            setTimeout(() => {
              caveGroup.position.z = 0;
              isCrashed = false;
              setFeedback(null);
            }, 1200);
          }
        }
      }

      // Animate Particles
      for (let i = activeParticles.length - 1; i >= 0; i--) {
        const p = activeParticles[i];
        p.position.x += p.userData.vx;
        p.position.y += p.userData.vy;
        p.position.z += p.userData.vz;
        p.userData.vy -= 0.01;
        p.userData.life -= 0.03;
        p.material.opacity = p.userData.life;

        if (p.userData.life <= 0) {
          scene.remove(p);
          activeParticles.splice(i, 1);
        }
      }

      fireflies.rotation.y = elapsed * 0.05;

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
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, []); // Mount ONCE — zero unmounting or re-creation across rounds!

  // Keyboard navigation shortcuts
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLeft();
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveRight();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [moveLeft, moveRight]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        borderRadius: isFullscreen ? '0' : '20px',
        overflow: 'hidden',
        border: isFullscreen ? 'none' : '1px solid var(--glass-border)',
        boxShadow: 'var(--glass-shadow)',
        background: '#047857',
        userSelect: 'none',
        width: '100%',
        height: isFullscreen ? '100vh' : '360px',
      }}
    >
      {/* 3D WebGL Canvas Mount */}
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* FULLSCREEN TOGGLE BUTTON (Lucide Maximize2/Minimize2) */}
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

      {/* TOP LEFT HUD: SCORE & EXTRA CHANCES (Lucide Carrot & Heart) */}
      <div
        style={{
          position: 'absolute',
          top: '12px',
          left: '12px',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        {/* Carrot Counter */}
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.88)',
            border: '1px solid rgba(249, 115, 22, 0.4)',
            borderRadius: '12px',
            padding: '8px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
          }}
        >
          <Carrot size={18} color="#f97316" />
          <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#f97316' }}>{score}</span>
        </div>

        {/* Extra Chances / Hearts */}
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.88)',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            borderRadius: '12px',
            padding: '8px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
          }}
        >
          <Heart size={18} color="#ef4444" fill="#ef4444" />
          <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#ef4444' }}>{chances}</span>
        </div>
      </div>

      {/* TOP RIGHT HUD: QUESTION COUNTER (Lucide Target) */}
      <div
        style={{
          position: 'absolute',
          top: '12px',
          right: isFullscreen ? '160px' : '150px',
          zIndex: 100,
          background: 'rgba(15, 23, 42, 0.88)',
          border: '1px solid rgba(56, 189, 248, 0.4)',
          borderRadius: '12px',
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
        }}
      >
        <Target size={18} color="#38bdf8" />
        <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#38bdf8' }}>
          Q {questionIndex} / {totalQuestions}
        </span>
      </div>

      {/* TOP CENTER HUD: 100% FULL QUESTION CARD (Lucide HelpCircle) - Elevated safely at top: 12px */}
      <div
        style={{
          position: 'absolute',
          top: '12px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 90,
          width: 'calc(100% - 340px)',
          maxWidth: '480px',
          background: 'rgba(15, 23, 42, 0.92)',
          border: '1px solid var(--glass-border)',
          borderRadius: '14px',
          padding: '8px 14px',
          textAlign: 'center',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          boxShadow: '0 6px 24px rgba(0, 0, 0, 0.4)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '2px' }}>
          <HelpCircle size={13} color="#38bdf8" />
          <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Question {questionIndex}
          </span>
        </div>
        <p style={{ fontSize: '0.82rem', fontWeight: 700, color: '#ffffff', margin: 0, lineHeight: 1.35 }}>
          {question}
        </p>
      </div>

      {/* 3 MCQ OPTION CARDS: ONLY RENDERED WHEN CAVE TUNNELS APPROACH CLOSE ENOUGH (caveZWorld >= -45) */}
      {options.map((opt, i) => {
        const pos = optionScreenPositions[i];
        if (!pos || !pos.visible) return null;

        const colors = ['#2563eb', '#10b981', '#f59e0b'];
        const labels = ['A', 'B', 'C'];
        const isCurrentLane = lane === i;

        return (
          <div
            key={i}
            onClick={() => changeLane(i)}
            style={{
              position: 'absolute',
              left: `${pos.x}px`,
              top: `${pos.y}px`,
              transform: `translate(-50%, -100%) scale(${pos.scale})`,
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
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                background: colors[i],
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.7rem',
                marginBottom: '2px',
              }}
            >
              {labels[i]}
            </div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#ffffff', lineHeight: 1.2 }}>
              {opt}
            </div>
          </div>
        );
      })}

      {/* FEEDBACK BANNER (Lucide CheckCircle2 / XCircle) */}
      {feedback && (
        <div
          style={{
            position: 'absolute',
            bottom: '60px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 110,
            padding: '10px 20px',
            borderRadius: '14px',
            background: feedback.type === 'success' ? 'rgba(16, 185, 129, 0.92)' : 'rgba(239, 68, 68, 0.92)',
            color: '#ffffff',
            fontSize: '0.85rem',
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
          }}
        >
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
          {feedback.text}
        </div>
      )}

      {/* BOTTOM CONTROL BAR: Displayed ONLY on IDLE/START, HIDDEN during active gameplay */}
      {state === 'idle' && (
        <div
          style={{
            position: 'absolute',
            bottom: '12px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <button
            onClick={moveLeft}
            className="btn-outline"
            style={{
              padding: '8px 16px',
              fontSize: '0.8rem',
              fontWeight: 700,
              background: 'rgba(15, 23, 42, 0.85)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <ChevronLeft size={16} /> LEFT
          </button>

          <button
            onClick={moveRight}
            className="btn-outline"
            style={{
              padding: '8px 16px',
              fontSize: '0.8rem',
              fontWeight: 700,
              background: 'rgba(15, 23, 42, 0.85)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            RIGHT <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
};

export default RabbitHop3D;