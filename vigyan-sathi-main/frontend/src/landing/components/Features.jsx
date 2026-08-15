import React from 'react';
import { Compass, Sparkles, Swords, QrCode, Database, WifiOff } from 'lucide-react';
import LottieSticker from '../../components/LottieSticker';
import searchDuckAnimation from '../../lottie/searchduck.json';

const FEATURES = [
  {
    icon: Compass,
    color: 'var(--accent-blue)',
    title: '20+ Interactive 3D Labs',
    desc: 'Realistic HTML5 Canvas simulations with specular lighting for Physics, Chemistry, and Mathematics — fully controllable.',
  },
  {
    icon: Sparkles,
    color: 'var(--accent-emerald)',
    title: 'Cloudflare Workers AI Quiz',
    desc: 'Generate unlimited Nepal CDC-syllabus multiple choice questions on demand with @cf/meta/llama-3-8b-instruct.',
  },
  {
    icon: Swords,
    color: 'var(--accent-rose)',
    title: '3D Quiz Games',
    desc: 'Turn any quiz into a game — guide the rabbit home, defend Earth from meteors, or winch your scientist to safety.',
  },
  {
    icon: QrCode,
    color: 'var(--accent-amber)',
    title: 'QR Quiz Challenges',
    desc: 'Teachers create quiz QR codes. Students scan offline and play instantly as a game — no login, no internet.',
  },
  {
    icon: Database,
    color: 'var(--accent-blue)',
    title: 'Cloudflare D1 SQLite',
    desc: 'Serverless SQLite persistence for curated question banks, student quiz logs, and leaderboard scores.',
  },
  {
    icon: WifiOff,
    color: 'var(--accent-emerald)',
    title: 'Offline-First PWA',
    desc: 'Installable web app that precaches every simulation and game chunk, so learning keeps working without internet.',
  },
];

const Features = () => {
  return (
    <section id="features" style={{ padding: '28px 20px 56px 20px', maxWidth: '1120px', margin: '0 auto', scrollMarginTop: '80px' }}>
      <div style={{ textAlign: 'center', marginBottom: '32px', position: 'relative' }}>
        <LottieSticker data={searchDuckAnimation} style={{ width: 74, height: 74, margin: '0 auto 6px auto' }} />
        <h2 style={{ fontSize: 'clamp(1.5rem, 4vw, 2.1rem)', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: '10px' }}>
          Everything a Classroom Needs
        </h2>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', maxWidth: '520px', margin: '0 auto' }}>
          One portal for labs, quizzes, games, and offline learning — built for Nepal schools with low-bandwidth realities.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '18px' }}>
        {FEATURES.map((f) => (
          <div key={f.title} className="glass-card" style={{ padding: '26px', transition: 'transform 0.18s ease, border-color 0.18s ease' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.borderColor = 'var(--card-border-hover)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'var(--card-border)'; }}>
            <div style={{ width: '46px', height: '46px', borderRadius: '13px', background: 'var(--glass-inner-bg)', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
              <f.icon size={23} color={f.color} />
            </div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>{f.title}</h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>{f.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default Features;