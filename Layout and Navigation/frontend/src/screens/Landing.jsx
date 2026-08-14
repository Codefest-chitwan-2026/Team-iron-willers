import React from 'react';
import { Compass, BookOpen, Sparkles, Database, ShieldCheck, ArrowRight, Zap, FlaskConical, Beaker, CheckCircle } from 'lucide-react';

const Landing = ({ setActiveTab }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', paddingBottom: '40px' }}>

                              /* Hero Section */

      <div className="glass-card" style={{ padding: '48px 32px', textAlign: 'center', background: 'radial-gradient(circle at top, rgba(0,180,216,0.1) 0%, rgba(13,18,29,1) 80%)' }}>
        <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', fontWeight: 900, color: '#f1f5f9', margin: '0 0 16px 0', lineHeight: 1.15, letterSpacing: '-0.03em' }}>
          VigyanSathi Interactive Learning Hub
        </h1>
        <p style={{ fontSize: '1rem', color: '#94a3b8', margin: '0 auto 28px auto', lineHeight: 1.6, maxWidth: '640px' }}>
          An offline-first 3D science and mathematics laboratory portal built specifically for Nepal Class 11 and Class 12 Curriculum.
        </p>

        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button onClick={() => setActiveTab('simulation')} className="btn-primary" style={{ padding: '14px 28px', fontSize: '0.95rem' }}>
            <Compass size={18} /> Launch 3D Laboratories
          </button>
          <button onClick={() => setActiveTab('quiz')} className="btn-outline" style={{ padding: '14px 28px', fontSize: '0.95rem' }}>
            Take AI Science Quiz <ArrowRight size={18} />
          </button>
        </div>
      </div>

                               /* Feature Highlights Grid */

      <div>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#f1f5f9', marginBottom: '16px', textAlign: 'center' }}>
          Core Platform Capabilities
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '14px', background: 'rgba(0, 180, 216, 0.15)', border: '1px solid #00b4d8', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
              <Compass size={22} color="#00b4d8" />
            </div>
            <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#f1f5f9', margin: '0 0 8px 0' }}>45 Interactive 3D Labs</h4>
            <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0, lineHeight: 1.5 }}>
              Realistic HTML5 Canvas simulations for Physics, Chemistry, and Mathematics topics.
            </p>
          </div>

          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '14px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid #10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
              <Sparkles size={22} color="#10b981" />
            </div>
            <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#f1f5f9', margin: '0 0 8px 0' }}>OpenRouter AI Quiz Engine</h4>
            <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0, lineHeight: 1.5 }}>
              Powered by `inclusionai/ling-3.0-flash:free` model to generate Nepal CDC syllabus multiple choice questions.
            </p>
          </div>

          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '14px', background: 'rgba(245, 158, 11, 0.15)', border: '1px solid #f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
              <Database size={22} color="#f59e0b" />
            </div>
            <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#f1f5f9', margin: '0 0 8px 0' }}>Cloudflare D1 SQLite</h4>
            <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0, lineHeight: 1.5 }}>
              Offline-first serverless SQLite database powering persistent question storage and student quiz logs.
            </p>
          </div>
        </div>
      </div>

                               /* Curriculum Coverage Cards */

      <div className="glass-card" style={{ padding: '28px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#f1f5f9', margin: '0 0 16px 0' }}>
          Nepal Curriculum CDC Coverage
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
          <div style={{ padding: '14px', background: '#06090e', border: '1px solid #1a2336', borderRadius: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <CheckCircle size={16} color="#00b4d8" />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f1f5f9' }}>Class 11 Physics</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Pendulum, Projectile, Lens, Waves</span>
          </div>

          <div style={{ padding: '14px', background: '#06090e', border: '1px solid #1a2336', borderRadius: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <CheckCircle size={16} color="#10b981" />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f1f5f9' }}>Class 12 Physics</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Ohm's Law, E-Fields, Capacitors</span>
          </div>

          <div style={{ padding: '14px', background: '#06090e', border: '1px solid #1a2336', borderRadius: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <CheckCircle size={16} color="#f59e0b" />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f1f5f9' }}>Class 11 & 12 Chemistry</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Bohr Atom, Electrolysis, Titration</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;
