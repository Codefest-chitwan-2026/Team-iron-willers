import React from 'react';
import { Compass, Swords, Sparkles, QrCode } from 'lucide-react';

const STEPS = [
  { icon: Compass, color: 'var(--accent-blue)', title: 'Explore 3D Labs', desc: 'Open 20+ interactive Physics, Chemistry & Maths simulations.' },
  { icon: Sparkles, color: 'var(--accent-emerald)', title: 'Take an AI Quiz', desc: 'Generate unlimited CDC-syllabus MCQs or play them as a 3D game.' },
  { icon: Swords, color: 'var(--accent-rose)', title: 'Play as a Game', desc: 'Turn any quiz into Rabbit Hop, Meteor Fire, or Save the Man rounds.' },
  { icon: QrCode, color: 'var(--accent-amber)', title: 'Go Offline with QR', desc: 'Teachers share quiz QR codes that students scan and play offline.' },
];

const HowItWorks = () => {
  return (
    <section id="how-it-works" style={{ padding: '48px 20px', maxWidth: '1120px', margin: '0 auto', scrollMarginTop: '80px' }}>
      <div style={{ textAlign: 'center', marginBottom: '28px' }}>
        <h2 style={{ fontSize: 'clamp(1.5rem, 4vw, 2.1rem)', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: '10px' }}>
          How It Works
        </h2>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', maxWidth: '540px', margin: '0 auto' }}>
          From first login to fully offline — four simple steps.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '16px' }}>
        {STEPS.map((s, i) => (
          <div key={s.title} className="glass-card" style={{ padding: '24px', position: 'relative' }}>
            <div style={{ position: 'absolute', top: '18px', right: '20px', fontSize: '0.7rem', fontWeight: 900, color: 'var(--text-muted)' }}>{i + 1}</div>
            <div style={{ width: '44px', height: '44px', borderRadius: '13px', background: 'var(--glass-inner-bg)', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
              <s.icon size={22} color={s.color} />
            </div>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>{s.title}</h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>{s.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default HowItWorks;