import React, { useRef, useState, useEffect } from 'react';
import ThreeEngine from '../engines/ThreeEngine';
import { Plus, Minus, Atom as AtomIcon, Target, Info, Sparkles, RotateCcw } from 'lucide-react';

export const controls = [];

/* ---- element data (Z = 0..30), all identity is DERIVED from counts ---- */
const SYM = ['n', 'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca', 'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn'];
const NAME = ['(no element)', 'Hydrogen', 'Helium', 'Lithium', 'Beryllium', 'Boron', 'Carbon', 'Nitrogen', 'Oxygen', 'Fluorine', 'Neon', 'Sodium', 'Magnesium', 'Aluminium', 'Silicon', 'Phosphorus', 'Sulfur', 'Chlorine', 'Argon', 'Potassium', 'Calcium', 'Scandium', 'Titanium', 'Vanadium', 'Chromium', 'Manganese', 'Iron', 'Cobalt', 'Nickel', 'Copper', 'Zinc'];
const WEIGHT = [0, 1.008, 4.0026, 6.94, 9.0122, 10.81, 12.011, 14.007, 15.999, 18.998, 20.180, 22.990, 24.305, 26.982, 28.085, 30.974, 32.06, 35.45, 39.948, 39.098, 40.078, 44.956, 47.867, 50.942, 51.996, 54.938, 55.845, 58.933, 58.693, 63.546, 65.38];
const SHELL_LABEL = ['K', 'L', 'M', 'N', 'O', 'P'];

// Aufbau subshell order → single source of truth for BOTH the shell rings
// and the electron-configuration string.
const SUBSHELLS = [
  [1, 's', 2], [2, 's', 2], [2, 'p', 6], [3, 's', 2], [3, 'p', 6],
  [4, 's', 2], [3, 'd', 10], [4, 'p', 6], [5, 's', 2], [4, 'd', 10], [5, 'p', 6], [6, 's', 2],
];
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = (n) => String(n).split('').map((d) => SUP[d]).join('');

function fillElectrons(e) {
  let left = e;
  const config = [];
  const shellMap = {};
  for (const [n, l, cap] of SUBSHELLS) {
    if (left <= 0) break;
    const c = Math.min(cap, left);
    left -= c;
    config.push(`${n}${l}${sup(c)}`);
    shellMap[n] = (shellMap[n] || 0) + c;
  }
  const shells = [];
  Object.keys(shellMap).sort((a, b) => a - b).forEach((n) => { shells[n - 1] = shellMap[n]; });
  return { config: config.join(' '), shells: shells.map((x) => x || 0) };
}

const CHALLENGES = [
  { text: 'Build a neutral Oxygen atom', ok: (p, n, e) => p === 8 && p === e },
  { text: 'Build a Sodium ion with charge +1', ok: (p, n, e) => p === 11 && p - e === 1 },
  { text: 'Build Carbon-14 (Z = 6, mass = 14)', ok: (p, n, e) => p === 6 && p + n === 14 },
  { text: 'Build a neutral Helium atom', ok: (p, n, e) => p === 2 && p === e },
];

const EXPLAIN = {
  nucleus: 'The nucleus is the dense core holding protons and neutrons. It carries almost all the atom’s mass and its positive charge.',
  proton: 'Protons are positive (+1). The number of protons is the atomic number Z and decides which element this is.',
  neutron: 'Neutrons are neutral. They add mass and change the isotope (mass number) without changing the element.',
  electron: 'Electrons are negative (−1) and orbit far from the nucleus. Balancing them against protons sets the net charge.',
  shell: 'Electrons occupy shells (K, L, M, N…) that fill from the inside out. This is a simplified educational model — real electrons live in orbitals, not fixed circles.',
};

const BohrAtom = ({ running, resetKey, height }) => {
  const lab = useRef({});
  const buildRef = useRef(() => {});
  const [p, setP] = useState(6);
  const [n, setN] = useState(6);
  const [e, setE] = useState(6);
  const [spin, setSpin] = useState(true);
  const [showShellInfo, setShowShellInfo] = useState(true);
  const [highlight, setHighlight] = useState(null);
  const [challengeOn, setChallengeOn] = useState(false);
  const [chIndex, setChIndex] = useState(0);

  const countsRef = useRef({ p, n, e });
  countsRef.current = { p, n, e };
  const spinRef = useRef(spin); spinRef.current = spin;
  const hlRef = useRef(highlight); hlRef.current = highlight;

  // reset to a clean Carbon on dispatcher reset
  useEffect(() => { setP(6); setN(6); setE(6); setHighlight(null); setChIndex(Math.floor(Math.random() * CHALLENGES.length)); }, [resetKey]);

  const setup = (ctx) => {
    const { THREE, scene, camera } = ctx;
    camera.position.set(0, 2.4, 7);

    const root = new THREE.Group();
    scene.add(root);
    const nucleusGroup = new THREE.Group();
    const shellsRoot = new THREE.Group();
    root.add(nucleusGroup, shellsRoot);

    // shared, reused resources
    const nucleonGeo = new THREE.SphereGeometry(0.34, 20, 20);
    const electronGeo = new THREE.SphereGeometry(0.11, 14, 14);
    const protonMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.1, emissive: 0x2a0000 });
    const neutronMat = new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.35, metalness: 0.1, emissive: 0x001028 });
    const electronMat = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x064e3b, emissiveIntensity: 0.8, roughness: 0.4 });

    lab.current = {
      THREE, root, nucleusGroup, shellsRoot,
      nucleonGeo, electronGeo, protonMat, neutronMat, electronMat,
      shells: [], electrons: [], perBuildGeo: [],
    };

    const build = (pc, nc, ec) => {
      const L = lab.current;
      // clear old
      L.nucleusGroup.clear();
      L.shellsRoot.clear();
      L.electrons = []; L.shells = [];
      L.perBuildGeo.forEach((g) => g.dispose());
      L.perBuildGeo = [];

      // ---- nucleus: interleave protons/neutrons, pack into a ball ----
      const total = pc + nc;
      const types = [];
      let pi = pc, ni = nc;
      for (let i = 0; i < total; i++) {
        if (pi > 0 && (ni === 0 || i % 2 === 0)) { types.push('p'); pi--; }
        else { types.push('n'); ni--; }
      }
      const clusterR = total <= 1 ? 0 : 0.42 * Math.cbrt(total);
      const gA = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < total; i++) {
        const y = total === 1 ? 0 : 1 - (i / (total - 1)) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const th = gA * i;
        const rr = clusterR * Math.cbrt((i + 0.4) / Math.max(1, total));
        const mesh = new THREE.Mesh(L.nucleonGeo, types[i] === 'p' ? L.protonMat : L.neutronMat);
        mesh.position.set(Math.cos(th) * rad * rr, y * rr, Math.sin(th) * rad * rr);
        mesh.userData.kind = types[i] === 'p' ? 'proton' : 'neutron';
        L.nucleusGroup.add(mesh);
      }

      // ---- electron shells (rings) from the SAME Aufbau fill ----
      const { shells } = fillElectrons(ec);
      shells.forEach((count, si) => {
        if (count <= 0) return;
        const R = 1.7 + si * 1.05;
        const grp = new THREE.Group();
        grp.rotation.x = 0.5 + si * 0.55;
        grp.rotation.z = si * 0.4;
        // faint ring
        const ringGeo = new THREE.TorusGeometry(R, 0.012, 8, 96);
        L.perBuildGeo.push(ringGeo);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28 });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.userData.kind = 'shell';
        grp.add(ring);
        // electrons
        for (let k = 0; k < count; k++) {
          const a = (k / count) * Math.PI * 2;
          const em = new THREE.Mesh(L.electronGeo, L.electronMat);
          em.position.set(R * Math.cos(a), 0, R * Math.sin(a));
          em.userData.kind = 'electron';
          grp.add(em);
        }
        grp.userData = { R, count, speed: 0.7 - si * 0.13, ring: ringMat };
        L.shellsRoot.add(grp);
        L.shells.push(grp);
      });

      applyHighlight();
    };

    const applyHighlight = () => {
      const L = lab.current;
      const hl = hlRef.current;
      const dim = (mat, on) => { mat.opacity = on ? 1 : 0.35; mat.transparent = !on; };
      // reset emphasis
      L.protonMat.emissiveIntensity = 1; L.neutronMat.emissiveIntensity = 1; L.electronMat.emissiveIntensity = 0.8;
      L.protonMat.opacity = 1; L.neutronMat.opacity = 1; L.electronMat.opacity = 1;
      L.protonMat.transparent = false; L.neutronMat.transparent = false; L.electronMat.transparent = false;
      L.shells.forEach((g) => { g.userData.ring.opacity = 0.28; });
      if (!hl) return;
      const focus = (want) => {
        dim(L.protonMat, want === 'proton' || (want === 'nucleus'));
        dim(L.neutronMat, want === 'neutron' || (want === 'nucleus'));
        dim(L.electronMat, want === 'electron' || want === 'shell');
        L.protonMat.emissiveIntensity = want === 'proton' || want === 'nucleus' ? 3 : 1;
        L.neutronMat.emissiveIntensity = want === 'neutron' || want === 'nucleus' ? 3 : 1;
        L.electronMat.emissiveIntensity = want === 'electron' || want === 'shell' ? 2.2 : 0.8;
        L.shells.forEach((g) => { g.userData.ring.opacity = want === 'shell' ? 0.9 : 0.12; });
      };
      focus(hl);
    };

    lab.current.applyHighlight = applyHighlight;
    buildRef.current = build;
    build(countsRef.current.p, countsRef.current.n, countsRef.current.e);
  };

  const onFrame = (ctx, t) => {
    const L = lab.current;
    if (!L.shells) return;
    if (L.nucleusGroup) {
      const s = 1 + 0.02 * Math.sin(t * 3);
      L.nucleusGroup.scale.set(s, s, s);
    }
    if (spinRef.current) {
      L.shells.forEach((g) => { g.rotation.y = t * g.userData.speed; });
    }
  };

  // rebuild meshes when counts change (keeps camera pose)
  useEffect(() => { if (buildRef.current) buildRef.current(p, n, e); }, [p, n, e]);
  // re-apply highlight without a full rebuild
  useEffect(() => { if (lab.current.applyHighlight) lab.current.applyHighlight(); }, [highlight]);

  // dispose shared resources on unmount
  useEffect(() => () => {
    const L = lab.current;
    [L.nucleonGeo, L.electronGeo, L.protonMat, L.neutronMat, L.electronMat].forEach((r) => r?.dispose?.());
    L.perBuildGeo?.forEach((g) => g.dispose());
  }, []);

  /* ---- DERIVED identity (single source of truth = counts) ---- */
  const Z = p;
  const symbol = SYM[Z] ?? '?';
  const name = NAME[Z] ?? `Element ${Z}`;
  const weight = WEIGHT[Z];
  const mass = p + n;
  const charge = p - e;
  const neutral = charge === 0 && p > 0;
  const { config } = fillElectrons(e);
  const chargeStr = charge === 0 ? '0' : charge > 0 ? `+${charge}` : `${charge}`;

  const clamp = (v) => Math.max(0, Math.min(40, v));
  const challenge = CHALLENGES[chIndex];
  const challengeWin = challengeOn && challenge.ok(p, n, e);

  const Stepper = ({ label, val, set, color }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'space-between' }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
        <span style={{ width: 9, height: 9, borderRadius: '50%', background: color }} /> {label}
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button onClick={() => set((v) => clamp(v - 1))} className="btn-icon" style={{ width: 26, height: 26 }}><Minus size={13} /></button>
        <b style={{ width: 22, textAlign: 'center', color: 'var(--text-primary)' }}>{val}</b>
        <button onClick={() => set((v) => clamp(v + 1))} className="btn-icon" style={{ width: 26, height: 26 }}><Plus size={13} /></button>
      </div>
    </div>
  );
  const hlBtn = (id, text) => ({
    padding: '5px 9px', borderRadius: 8, fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
    border: `1px solid ${highlight === id ? 'var(--accent-blue)' : 'var(--card-border)'}`,
    background: highlight === id ? 'rgba(37,99,235,0.16)' : 'var(--bg-primary)',
    color: highlight === id ? 'var(--accent-blue)' : 'var(--text-secondary)',
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ position: 'relative' }}>
        <ThreeEngine setup={setup} onFrame={onFrame} running={running} resetKey={resetKey}
          height={height} orbit cameraStart={{ radius: 7.5, theta: 0.6, phi: 1.15 }} minRadius={3.5} maxRadius={18} />

        {/* identity panel */}
        <div style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(2,6,23,0.66)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: 12, padding: '10px 14px', color: '#e2e8f0', backdropFilter: 'blur(6px)', minWidth: 150 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: '1.7rem', fontWeight: 900, color: '#fff', lineHeight: 1 }}>{symbol}</span>
            <span style={{ fontSize: '0.8rem', color: '#93c5fd' }}>{name}</span>
          </div>
          <div style={{ fontSize: '0.7rem', marginTop: 6, display: 'grid', gridTemplateColumns: 'auto auto', columnGap: 12, rowGap: 2 }}>
            <span style={{ color: 'var(--text-muted)' }}>Atomic no.</span><b>{Z}</b>
            <span style={{ color: 'var(--text-muted)' }}>Mass no.</span><b>{mass}</b>
            <span style={{ color: 'var(--text-muted)' }}>At. weight</span><b>{weight ?? '—'}</b>
            <span style={{ color: 'var(--text-muted)' }}>Charge</span><b style={{ color: neutral ? '#34d399' : '#f59e0b' }}>{chargeStr} {p > 0 && (neutral ? '(neutral)' : '(ion)')}</b>
          </div>
          {showShellInfo && p > 0 && (
            <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid rgba(148,163,184,0.2)', fontSize: '0.68rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Config </span><b style={{ color: '#7dd3fc' }}>{config}</b>
            </div>
          )}
        </div>

        {/* particle legend / shells */}
        {showShellInfo && (
          <div style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(2,6,23,0.6)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: 10, padding: '8px 10px', color: '#e2e8f0', fontSize: '0.68rem', backdropFilter: 'blur(6px)' }}>
            {fillElectrons(e).shells.map((c, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <span style={{ color: '#7dd3fc', fontWeight: 700 }}>{SHELL_LABEL[i]} shell</span><b>{c} e⁻</b>
              </div>
            ))}
          </div>
        )}

        {/* challenge banner */}
        {challengeOn && (
          <div style={{ position: 'absolute', bottom: 10, right: 10, background: challengeWin ? 'rgba(34,197,94,0.92)' : 'rgba(2,6,23,0.66)', border: `1px solid ${challengeWin ? '#22c55e' : 'rgba(148,163,184,0.25)'}`, borderRadius: 10, padding: '7px 11px', color: '#fff', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, maxWidth: '60%', backdropFilter: 'blur(6px)' }}>
            <Target size={13} /> {challengeWin ? 'Solved! Nice work.' : challenge.text}
          </div>
        )}

        <div style={{ position: 'absolute', bottom: 10, left: 12, color: 'rgba(226,232,240,0.72)', fontSize: '0.64rem', pointerEvents: 'none' }}>
          Drag to orbit · scroll / pinch to zoom · simplified shell model
        </div>
      </div>

      {/* build controls */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 14, padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: '0.68rem', color: 'var(--accent-blue)', fontWeight: 800, letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: 6 }}><AtomIcon size={13} /> BUILD THE ATOM</div>
          <Stepper label="Protons" val={p} set={setP} color="#ef4444" />
          <Stepper label="Neutrons" val={n} set={setN} color="#60a5fa" />
          <Stepper label="Electrons" val={e} set={setE} color="#34d399" />
          <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
            <button onClick={() => setE(p)} className="btn-outline" style={{ padding: '5px 9px', fontSize: '0.7rem', flex: 1 }}>Make neutral</button>
            <button onClick={() => { setP(6); setN(6); setE(6); }} className="btn-outline" style={{ padding: '5px 9px', fontSize: '0.7rem' }}><RotateCcw size={12} /></button>
          </div>
        </div>

        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 14, padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: '0.68rem', color: 'var(--accent-blue)', fontWeight: 800, letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: 6 }}><Info size={13} /> INSPECT</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {['nucleus', 'proton', 'neutron', 'electron', 'shell'].map((id) => (
              <button key={id} onClick={() => setHighlight((h) => (h === id ? null : id))} style={hlBtn(id, id)}>
                {id[0].toUpperCase() + id.slice(1)}
              </button>
            ))}
          </div>
          <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', minHeight: 34, lineHeight: 1.35 }}>
            {highlight ? EXPLAIN[highlight] : 'Tap a part to highlight it in 3D and read what it does.'}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <button onClick={() => setSpin((v) => !v)} style={hlBtn(spin ? 'x' : 'y', '')} className="">
          <Sparkles size={13} style={{ verticalAlign: -2 }} /> {spin ? 'Spinning electrons' : 'Electrons frozen'}
        </button>
        <button onClick={() => setShowShellInfo((v) => !v)} style={{ padding: '6px 11px', borderRadius: 9, fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: `1px solid ${showShellInfo ? 'var(--accent-blue)' : 'var(--card-border)'}`, background: showShellInfo ? 'rgba(37,99,235,0.16)' : 'var(--bg-primary)', color: showShellInfo ? 'var(--accent-blue)' : 'var(--text-secondary)' }}>Shell info</button>
        <div style={{ flex: 1 }} />
        <button onClick={() => { setChallengeOn((c) => !c); if (!challengeOn) setChIndex(Math.floor(Math.random() * CHALLENGES.length)); }} style={{ padding: '6px 11px', borderRadius: 9, fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: `1px solid ${challengeOn ? 'var(--accent-blue)' : 'var(--card-border)'}`, background: challengeOn ? 'rgba(37,99,235,0.16)' : 'var(--bg-primary)', color: challengeOn ? 'var(--accent-blue)' : 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}><Target size={13} /> Challenge</button>
        {challengeOn && <button onClick={() => setChIndex((i) => (i + 1) % CHALLENGES.length)} className="btn-outline" style={{ padding: '6px 10px', fontSize: '0.72rem' }}>Next</button>}
      </div>
    </div>
  );
};

export default BohrAtom;
