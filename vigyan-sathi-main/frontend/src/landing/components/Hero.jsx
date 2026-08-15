import React from 'react';
import { Atom, FlaskConical, Sigma } from 'lucide-react';
import LottieSticker from '../../components/LottieSticker';
import duckHelloAnimation from '../../lottie/duck-hello.json';

const STATS = [
  { value: '20+', label: '3D Simulations' },
  { value: '3', label: '3D Quiz Games' },
  { value: 'AI', label: 'Question Engine' },
  { value: '100%', label: 'Offline QR Ready' },
];

const CHIPS = [
  { icon: Atom, label: '3D Labs', pos: { top: '-6px', left: '4px' } },
  { icon: FlaskConical, label: 'AI Quiz', pos: { bottom: '8px', left: '-14px' } },
  { icon: Sigma, label: 'Maths', pos: { bottom: '-8px', right: '2px' } },
];

const Hero = ({ setActiveTab }) => {
  return (
    <section style={{ position: 'relative', textAlign: 'center', padding: '48px 20px 56px 20px' }}>
      {/* soft glass halo */}
      <div style={{
        position: 'absolute', top: '-80px', left: '50%', transform: 'translateX(-50%)',
        width: '620px', height: '620px', borderRadius: '50%', pointerEvents: 'none', zIndex: -1,
        background: 'rgba(37, 99, 235, 0.10)', filter: 'blur(60px)',
      }} />

      {/* duck in glass orb with floating glass chips */}
      <div style={{ position: 'relative', width: '180px', margin: '0 auto 18px auto' }}>
        <div style={{
          width: '150px', height: '150px', margin: '0 auto', borderRadius: '50%',
          background: 'var(--glass-bg)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid var(--glass-border)', boxShadow: 'var(--glass-shadow)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <LottieSticker data={duckHelloAnimation} style={{ width: 110, height: 110 }} />
        </div>
        {CHIPS.map((c) => (
          <div key={c.label} style={{
            position: 'absolute', ...c.pos, display: 'flex', alignItems: 'center', gap: '5px',
            padding: '6px 12px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-primary)',
            background: 'var(--glass-bg)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)',
            border: '1px solid var(--glass-border)', boxShadow: 'var(--glass-shadow)',
          }}>
            <c.icon size={13} color="var(--accent-blue)" /> {c.label}
          </div>
        ))}
      </div>

      <h1 style={{ fontSize: 'clamp(2.1rem, 6vw, 3.6rem)', fontWeight: 900, color: 'var(--text-primary)', lineHeight: 1.12, letterSpacing: '-0.03em', margin: '0 auto 18px auto', maxWidth: '760px' }}>
        Learn Science &amp; Maths in <span style={{ color: 'var(--accent-blue)' }}>3D</span>
      </h1>
      <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', lineHeight: 1.65, margin: '0 auto 32px auto', maxWidth: '620px' }}>
        An offline-first interactive hub with 20+ 3D lab simulations, an AI quiz engine, 3D quiz games, and QR-based quizzes — built for Nepal's Class 11 &amp; 12 CDC syllabus.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px', maxWidth: '680px', margin: '40px auto 0 auto' }}>
        {STATS.map((s) => (
          <div key={s.label} className="glass-card" style={{ padding: '16px 10px' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--accent-blue)' }}>{s.value}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default Hero;