import React from 'react';
import { Play, ArrowRight } from 'lucide-react';
import LottieSticker from '../../components/LottieSticker';
import duckWinAnimation from '../../lottie/duckwin.json';
import duckFireAnimation from '../../lottie/duckfire.json';
import glassDuckAnimation from '../../lottie/glassduck.json';

const GAMES = [
  {
    duck: duckWinAnimation,
    name: 'Rabbit Hop',
    desc: 'Answer MCQ hops to guide the rabbit safely across the meadow before time runs out.',
  },
  {
    duck: duckFireAnimation,
    name: 'Meteor Fire',
    desc: 'Defend Earth from meteor showers by answering questions to power your turret shields.',
  },
  {
    duck: glassDuckAnimation,
    name: 'Save the Man',
    desc: 'Winch your scientist up from the canyon with every correct answer — watch for the swinging rope.',
  },
];

const GamesShowcase = ({ setActiveTab }) => {
  return (
    <section style={{ padding: '48px 20px', maxWidth: '1120px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '28px' }}>
        <h2 style={{ fontSize: 'clamp(1.5rem, 4vw, 2.1rem)', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: '10px' }}>
          Learn by Playing in 3D
        </h2>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', maxWidth: '540px', margin: '0 auto' }}>
          Every question you answer right makes your character move. Wrong answers cost time — think fast!
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '18px' }}>
        {GAMES.map((g) => (
          <div key={g.name} className="glass-card" style={{ padding: '26px', display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'center', textAlign: 'center' }}>
            <LottieSticker data={g.duck} style={{ width: 104, height: 104 }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{g.name}</h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6, flexGrow: 1 }}>{g.desc}</p>
            <button onClick={() => setActiveTab('game')} className="btn-outline btn-pill" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '7px', padding: '10px 18px', fontSize: '0.85rem' }}>
              <Play size={15} /> Play Now <ArrowRight size={14} />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};

export default GamesShowcase;