import React from 'react';
import { Compass, LogIn, Sun, Moon } from 'lucide-react';

const LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'FAQ', href: '#faq' },
];

const LandingHeader = ({ setActiveTab, theme = 'light', onToggleTheme }) => {
  const isDark = theme === 'dark';

  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 40, background: 'var(--bg-primary)', borderBottom: '1px solid var(--card-border)' }}>
      <div className="landing-header-inner">
        <a href="#top" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
          <img src="/icons.svg" alt="VigyanSathi" style={{ width: '38px', height: '38px', objectFit: 'contain', flexShrink: 0 }} />
          <span className="landing-header-title" style={{ fontSize: '1.2rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>VigyanSathi</span>
        </a>

        <nav className="landing-nav-center" style={{ display: 'flex', gap: '22px' }}>
          {LINKS.map((l) => (
            <a key={l.label} href={l.href} style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)', textDecoration: 'none' }}>
              {l.label}
            </a>
          ))}
        </nav>

        <div className="landing-header-actions">
          <button
            onClick={onToggleTheme}
            className="btn-icon"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '11px',
              background: 'var(--glass-inner-bg)',
              border: '1px solid var(--glass-border)',
              color: isDark ? '#f59e0b' : '#2563eb',
              flexShrink: 0,
            }}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button onClick={() => setActiveTab('simulation')} className="btn-dark-pill">
            <Compass size={15} /> Explore Labs
          </button>
          <button onClick={() => setActiveTab('home')} className="btn-primary btn-pill">
            <LogIn size={15} /> Student Login
          </button>
        </div>
      </div>
    </header>
  );
};

export default LandingHeader;