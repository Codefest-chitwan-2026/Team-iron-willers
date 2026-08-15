import React from 'react';
import { Atom, FlaskConical, Sigma, CheckCircle2 } from 'lucide-react';

const SUBJECTS = [
  { icon: Atom, color: 'var(--accent-blue)', title: 'Class 11 Physics', topics: 'Pendulum · Projectile · Lens · Waves · Gravitation' },
  { icon: Atom, color: 'var(--accent-emerald)', title: 'Class 12 Physics', topics: "Ohm's Law · Electric Fields · Capacitors · Optics" },
  { icon: FlaskConical, color: 'var(--accent-amber)', title: 'Chemistry 11 & 12', topics: 'Bohr Atom · Electrolysis · Titration · Redox' },
  { icon: Sigma, color: 'var(--accent-rose)', title: 'Mathematics', topics: 'Vectors · Conics · Calculus · Probability' },
];

const Curriculum = () => {
  return (
    <section style={{ padding: '48px 20px', maxWidth: '1120px', margin: '0 auto' }}>
      <div className="glass-card" style={{ padding: '34px' }}>
        <div style={{ textAlign: 'center', marginBottom: '26px' }}>
          <h2 style={{ fontSize: 'clamp(1.4rem, 3.5vw, 1.9rem)', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: '10px' }}>
            Nepal CDC Curriculum Coverage
          </h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Strictly aligned to the National Curriculum Development Center syllabus.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
          {SUBJECTS.map((s) => (
            <div key={s.title} style={{ padding: '18px', background: 'var(--glass-inner-bg)', border: '1px solid var(--glass-border)', borderRadius: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <s.icon size={19} color={s.color} />
                <span style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-primary)' }}>{s.title}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                {s.topics.split('·').map((t) => (
                  <span key={t} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={13} color="var(--accent-emerald)" /> {t.trim()}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Curriculum;