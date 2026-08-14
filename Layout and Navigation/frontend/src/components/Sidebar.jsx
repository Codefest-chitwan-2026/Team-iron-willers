import React from 'react';
import { Home, BookOpen, Compass, User, Award, Zap, FlaskConical, Beaker, X } from 'lucide-react';

const Sidebar = ({ activeTab, setActiveTab, username, scores = [], isOpen, onClose }) => {
  const menuItems = [
    { id: 'home', label: 'Dashboard', icon: Home },
    { id: 'simulation', label: '3D Simulations (45+)', icon: Compass },
    { id: 'quiz', label: 'AI Science Quiz', icon: BookOpen },
    { id: 'profile', label: 'Student Profile', icon: User },
  ];

  const highscore = scores.length > 0 ? Math.max(...scores.map(s => s.score)) : 0;

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0, 0, 0, 0.7)',
            backdropFilter: 'blur(4px)',
            zIndex: 1500,
          }}
        />
      )}

      <aside
        className={`sidebar-container ${isOpen ? 'open' : ''}`}
        style={{ padding: '20px 14px', justifyContent: 'space-between', zIndex: 1600 }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', paddingBottom: '14px', borderBottom: '1px solid #1a2336' }}>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 900, color: '#f1f5f9', margin: 0, letterSpacing: '-0.02em' }}>VIGYAN SATHI</h2>
              <span style={{ fontSize: '0.65rem', color: '#00b4d8', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700 }}>Nepal Class 11 & 12</span>
            </div>
            {isOpen && (
              <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            )}
          </div>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {menuItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => { setActiveTab(item.id); if (onClose) onClose(); }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '12px',
                    padding: '12px 14px', borderRadius: '14px', border: 'none',
                    fontSize: '0.85rem', fontWeight: isActive ? 700 : 500,
                    cursor: 'pointer', fontFamily: 'inherit', width: '100%', textAlign: 'left',
                    background: isActive ? '#00b4d8' : 'transparent',
                    color: isActive ? '#06090e' : '#94a3b8',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div style={{ marginTop: '28px', paddingTop: '16px', borderTop: '1px solid #1a2336' }}>
            <span style={{ fontSize: '0.65rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
              Subject Labs
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '8px' }}>
              <button onClick={() => { setActiveTab('simulation'); if (onClose) onClose(); }} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', background: 'transparent', border: 'none', color: '#cbd5e1', fontSize: '0.78rem', cursor: 'pointer', fontFamily: 'inherit', borderRadius: '8px', transition: 'background 0.15s' }}>
                <Zap size={14} color="#00b4d8" /> Physics Lab
              </button>
              <button onClick={() => { setActiveTab('simulation'); if (onClose) onClose(); }} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', background: 'transparent', border: 'none', color: '#cbd5e1', fontSize: '0.78rem', cursor: 'pointer', fontFamily: 'inherit', borderRadius: '8px', transition: 'background 0.15s' }}>
                <FlaskConical size={14} color="#10b981" /> Chemistry Lab
              </button>
              <button onClick={() => { setActiveTab('simulation'); if (onClose) onClose(); }} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', background: 'transparent', border: 'none', color: '#cbd5e1', fontSize: '0.78rem', cursor: 'pointer', fontFamily: 'inherit', borderRadius: '8px', transition: 'background 0.15s' }}>
                <Beaker size={14} color="#f59e0b" /> Mathematics Lab
              </button>
            </div>
          </div>
        </div>

        <div style={{ padding: '12px', borderRadius: '14px', border: '1px solid #1a2336', background: '#06090e', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#00b4d8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#06090e', fontSize: '0.85rem' }}>
            {username ? username.charAt(0).toUpperCase() : 'E'}
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#f1f5f9' }}>{username || 'Explorer'}</div>
            <div style={{ fontSize: '0.65rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
              <Award size={10} /> High: {highscore} pts
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
