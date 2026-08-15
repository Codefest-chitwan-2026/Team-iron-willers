import React from 'react';
import { Compass, Sparkles, Database, ArrowRight, CheckCircle } from 'lucide-react';

const Landing = ({ setActiveTab }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', paddingBottom: '40px' }}>
      {/* Hero Section */}
      <div className="glass-card" style={{ padding: '48px 32px', textAlign: 'center' }}>
        <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', fontWeight: 900, color: 'var(--text-primary)', margin: '0 0 16px 0', lineHeight: 1.15, letterSpacing: '-0.03em' }}>
          VigyanSathi Interactive Learning Hub
        </h1>
        <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', margin: '0 auto 28px auto', lineHeight: 1.6, maxWidth: '640px' }}>
          An offline-first 3D science and mathematics laboratory portal built specifically for Nepal Class 11 and Class 12 Curriculum.
        </p>

        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button onClick={() => setActiveTab('simulation')} className="btn-primary" style={{ padding: '12px 24px', fontSize: '0.925rem' }}>
            <Compass size={18} /> Launch 3D Laboratories
          </button>
          <button onClick={() => setActiveTab('quiz')} className="btn-outline" style={{ padding: '12px 24px', fontSize: '0.925rem' }}>
            Take AI Science Quiz <ArrowRight size={18} />
          </button>
        </div>
      </div>

      {/* Feature Highlights Grid */}
      <div>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '16px', textAlign: 'center' }}>
          Core Platform Capabilities
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(37, 99, 235, 0.12)', border: '1px solid var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
              <Compass size={22} color="var(--accent-blue)" />
            </div>
            <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>45 Interactive 3D Labs</h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
              Realistic HTML5 Canvas simulations with specular lighting for Physics, Chemistry, and Mathematics topics.
            </p>
          </div>

          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(5, 150, 105, 0.12)', border: '1px solid var(--accent-emerald)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
              <Sparkles size={22} color="var(--accent-emerald)" />
            </div>
            <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>Cloudflare Workers AI Quiz Engine</h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
              Powered by @cf/meta/llama-3-8b-instruct to generate Nepal CDC syllabus multiple choice questions natively.
            </p>
          </div>

          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(217, 119, 6, 0.12)', border: '1px solid var(--accent-amber)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
              <Database size={22} color="var(--accent-amber)" />
            </div>
            <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>Cloudflare D1 SQLite</h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
              Offline-first serverless SQLite database powering persistent question storage and student quiz logs.
            </p>
          </div>
        </div>
      </div>

      {/* Curriculum Coverage Cards */}
      <div className="glass-card" style={{ padding: '28px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 16px 0' }}>
          Nepal Curriculum CDC Coverage
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
          <div style={{ padding: '14px', background: 'var(--bg-primary)', border: '1px solid var(--card-border)', borderRadius: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <CheckCircle size={16} color="var(--accent-blue)" />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>Class 11 Physics</span>
            </div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Pendulum, Projectile, Lens, Waves</span>
          </div>

          <div style={{ padding: '14px', background: 'var(--bg-primary)', border: '1px solid var(--card-border)', borderRadius: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <CheckCircle size={16} color="var(--accent-emerald)" />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>Class 12 Physics</span>
            </div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Ohm's Law, E-Fields, Capacitors</span>
          </div>

          <div style={{ padding: '14px', background: 'var(--bg-primary)', border: '1px solid var(--card-border)', borderRadius: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <CheckCircle size={16} color="var(--accent-amber)" />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>Class 11 & 12 Chemistry</span>
            </div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Bohr Atom, Electrolysis, Titration</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;
