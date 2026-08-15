import React, { useMemo } from 'react';
import { ArrowRight, BookOpen, Compass, Award, Zap, FolderOpen, Trophy, Swords } from 'lucide-react';

const Home = ({ setActiveTab, username, scores = [], questions = [] }) => {
  const totalQ = scores.length;
  const high = totalQ > 0 ? Math.max(...scores.map(s => s.score)) : 0;

  const leaderboard = useMemo(() => {
    const totals = {};
    scores.forEach(s => {
      const name = (s.student || 'Anonymous').trim();
      totals[name] = (totals[name] || 0) + (Number(s.score) || 0);
    });
    return Object.entries(totals)
      .map(([student, points]) => ({ student, points }))
      .sort((a, b) => b.points - a.points);
  }, [scores]);

  const myIndex = leaderboard.findIndex(e => e.student === username);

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
          <button onClick={() => setActiveTab('game')} className="btn-primary">
            <Swords size={16} /> Games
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

      {/* Quiz Online Leaderboard */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '30px', height: '30px', borderRadius: '10px', background: 'var(--bg-primary)', border: '1.5px solid var(--card-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Trophy size={15} color="var(--accent-blue)" />
            </span>
            Quiz Online Leaderboard
          </h3>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            {leaderboard.length} students ranked{myIndex !== -1 ? ` · Your Rank #${myIndex + 1}` : ''}
          </span>
        </div>

        {leaderboard.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '20px 0' }}>No quiz scores recorded yet. Take a quiz to get started!</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {leaderboard.slice(0, 10).map((entry, i) => {
              const isMe = entry.student === username;
              return (
                <div key={entry.student} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: '12px', background: 'var(--bg-primary)', border: isMe ? '1px solid rgba(37, 99, 235, 0.35)' : '1px solid var(--card-border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ width: '28px', height: '28px', borderRadius: '9px', background: i === 0 ? 'rgba(37, 99, 235, 0.1)' : 'var(--glass-inner-bg)', border: i === 0 ? '1px solid rgba(37, 99, 235, 0.3)' : '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800, color: i === 0 ? 'var(--accent-blue)' : 'var(--text-muted)' }}>#{i + 1}</span>
                    <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {entry.student}
                      {isMe && <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginLeft: '8px' }}>(You)</span>}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--accent-emerald)' }}>{entry.points} pts</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
