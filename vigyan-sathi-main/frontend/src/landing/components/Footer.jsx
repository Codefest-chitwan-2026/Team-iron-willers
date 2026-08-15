import React from 'react';
import { GraduationCap, Compass, Swords, Sparkles, QrCode } from 'lucide-react';

const Footer = ({ setActiveTab }) => {
  const links = [
    { label: '3D Labs', tab: 'simulation', icon: Compass },
    { label: 'Quiz Games', tab: 'game', icon: Swords },
    { label: 'AI Quiz', tab: 'quiz', icon: Sparkles },
    { label: 'QR Challenges', tab: 'qr', icon: QrCode },
  ];

  return (
    <footer style={{ marginTop: '40px', borderTop: '1px solid var(--glass-border)', background: 'var(--glass-sidebar-bg)', padding: '40px 20px 30px 20px' }}>
      <div style={{ maxWidth: '1120px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '11px', background: 'rgba(37, 99, 235, 0.14)', border: '1.5px solid var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <GraduationCap size={19} color="var(--accent-blue)" />
          </div>
          <span style={{ fontSize: '1.05rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>VigyanSathi</span>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
          {links.map((l) => (
            <button key={l.tab} onClick={() => setActiveTab(l.tab)} style={{ background: 'var(--glass-inner-bg)', border: '1px solid var(--glass-border)', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', padding: '8px 14px', borderRadius: '10px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <l.icon size={14} /> {l.label}
            </button>
          ))}
        </div>

        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'center', margin: 0, maxWidth: '560px' }}>
          Built for the VigyanSathi hackathon · Cloudflare Workers + D1 SQLite + Workers AI · Class 11 &amp; 12 Nepal CDC syllabus.
        </p>
      </div>
    </footer>
  );
};

export default Footer;