import React from 'react';
import { ArrowRight, BookOpen, Compass, Award, Zap } from 'lucide-react';

const Home = ({ setActiveTab, username, scores = [], questions = [] }) => {
  const totalQ = scores.length;
  const high = totalQ > 0 ? Math.max(...scores.map(s => s.score)) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                   /* Hero Banner */

      <div className="glass-card" style={{ padding: '32px 24px' }}>
        <h2 style={{ fontSize: 'clamp(1.4rem, 4vw, 1.85rem)', fontWeight: 800, color: '#f1f5f9', margin: '0 0 10px 0', lineHeight: 1.2, letterSpacing: '-0.02em' }}>
          Science & Maths Interactive Portal
        </h2>
        <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0 0 20px 0', lineHeight: 1.6, maxWidth: '540px' }}>
          20+ interactive Physics, Chemistry, and Mathematics 3D simulations aligned with Nepal Class 11 & 12 CDC syllabus.
        </p>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button onClick={() => setActiveTab('simulation')} className="btn-primary">
            <Compass size={16} /> Explore 3D Simulations
          </button>
          <button onClick={() => setActiveTab('quiz')} className="btn-outline">
            Take AI Quiz <ArrowRight size={14} />
          </button>
        </div>
      </div>

                           /* Stats Cards */

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
        {[
          { label: 'Quizzes Taken', value: totalQ, icon: BookOpen, color: '#00b4d8' },
          { label: 'High Score', value: `${high} pts`, icon: Award, color: '#f59e0b' },
          { label: 'Question Pool', value: `${questions.length} MCQs`, icon: Zap, color: '#10b981' },
        ].map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={i} className="glass-card" style={{ padding: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.65rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>{s.label}</span>
                <Icon size={16} color={s.color} />
              </div>
              <span style={{ fontSize: '1.6rem', fontWeight: 900, color: '#f1f5f9' }}>{s.value}</span>
            </div>
          );
        })}
      </div>

                               /* Recent Scores */
                               
      <div className="glass-card" style={{ padding: '20px' }}>
        <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#f1f5f9', margin: '0 0 14px 0' }}>Recent Student Scores</h3>
        {scores.length === 0 ? (
          <p style={{ color: '#64748b', fontSize: '0.8rem', textAlign: 'center', padding: '20px 0' }}>No quiz scores recorded yet. Take a quiz to get started!</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {scores.slice(0, 5).map(s => (
              <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: '12px', background: '#06090e', border: '1px solid #1a2336' }}>
                <div>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f1f5f9' }}>{s.student}</span>
                  <span style={{ fontSize: '0.65rem', color: '#64748b', marginLeft: '10px' }}>{s.date}</span>
                </div>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#10b981' }}>+{s.score} pts</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
