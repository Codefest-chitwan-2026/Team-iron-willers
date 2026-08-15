import React from 'react';
import { ArrowRight, BookOpen, Compass, Award, Zap, FolderOpen } from 'lucide-react';

const Home = ({ setActiveTab, username, scores = [], questions = [] }) => {
  const totalQ = scores.length;
  const high = totalQ > 0 ? Math.max(...scores.map(s => s.score)) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Hero Banner */}
      <div className="glass-card" style={{ padding: '32px 24px' }}>
        <h2 style={{ fontSize: 'clamp(1.4rem, 4vw, 1.85rem)', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 10px 0', lineHeight: 1.2, letterSpacing: '-0.02em' }}>
          Science & Maths Interactive Portal
        </h2>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0 0 24px 0', lineHeight: 1.6, maxWidth: '560px' }}>
          45+ interactive Physics, Chemistry, and Mathematics 3D simulations aligned with Nepal Class 11 & 12 CDC syllabus.
        </p>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button onClick={() => setActiveTab('simulation')} className="btn-primary">
            <Compass size={16} /> Explore 3D Simulations
          </button>
          <button onClick={() => setActiveTab('resources')} className="btn-outline">
            <FolderOpen size={16} /> Academic Library
          </button>
          <button onClick={() => setActiveTab('quiz')} className="btn-outline">
            Take AI Quiz <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
        {[
          { label: 'Quizzes Taken', value: totalQ, icon: BookOpen, color: 'var(--accent-blue)' },
          { label: 'High Score', value: `${high} pts`, icon: Award, color: 'var(--accent-amber)' },
          { label: 'Question Pool', value: `${questions.length} MCQs`, icon: Zap, color: 'var(--accent-emerald)' },
        ].map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={i} className="glass-card" style={{ padding: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{s.label}</span>
                <Icon size={16} color={s.color} />
              </div>
              <span style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)' }}>{s.value}</span>
            </div>
          );
        })}
      </div>

      {/* Recent Scores */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 14px 0' }}>Recent Student Scores</h3>
        {scores.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '20px 0' }}>No quiz scores recorded yet. Take a quiz to get started!</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {scores.slice(0, 5).map(s => (
              <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: '12px', background: 'var(--bg-primary)', border: '1px solid var(--card-border)' }}>
                <div>
                  <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>{s.student}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: '10px' }}>{s.date}</span>
                </div>
                <span style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--accent-emerald)' }}>+{s.score} pts</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
