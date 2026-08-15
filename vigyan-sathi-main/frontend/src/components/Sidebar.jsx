import React from 'react';
import { Home, BookOpen, Compass, User, Award, Zap, FlaskConical, Beaker, X, Radio, FolderOpen, QrCode, Gamepad2 } from 'lucide-react';

const Sidebar = ({ activeTab, setActiveTab, username, scores = [], isOpen, onClose, offlineMode = false }) => {
  const fullMenuItems = [
    { id: 'home', label: 'Dashboard', icon: Home },
    { id: 'simulation', label: '2D and 3D Simulations ', icon: Compass },
    { id: 'resources', label: 'Academic Resources', icon: FolderOpen },
    { id: 'quiz', label: 'AI Science Quiz', icon: BookOpen },
    { id: 'game', label: 'Games', icon: Gamepad2 },
    { id: 'live', label: 'Live Hub', icon: Radio },
    { id: 'profile', label: 'Student Profile', icon: User },
  ];

  const offlineMenuItems = [
    { id: 'home', label: 'Dashboard', icon: Home },
    { id: 'simulation', label: '2D and 3D Simulations ', icon: Compass },
    { id: 'qr', label: 'QR Quiz Center', icon: QrCode },
  ];

  const menuItems = offlineMode ? offlineMenuItems : fullMenuItems;

  const highscore = scores.length > 0 ? Math.max(...scores.map(s => s.score)) : 0;

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            zIndex: 1500,
          }}
        />
      )}

      <aside
        className={`sidebar-container ${isOpen ? 'open' : ''}`}
        style={{ padding: '20px 16px', justifyContent: 'space-between', zIndex: 1600 }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid var(--glass-border)' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 900, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>VIGYAN SATHI</h2>
              <span style={{ fontSize: '0.65rem', color: 'var(--accent-blue)', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700 }}>Nepal Class 11 & 12</span>
            </div>
            {isOpen && (
              <button onClick={onClose} className="btn-icon" style={{ width: '32px', height: '32px' }}>
                <X size={16} />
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
                    fontSize: '0.875rem', fontWeight: isActive ? 700 : 500,
                    cursor: 'pointer', fontFamily: 'inherit', width: '100%', textAlign: 'left',
                    background: isActive ? 'var(--btn-primary-bg)' : 'transparent',
                    color: isActive ? '#ffffff' : 'var(--text-secondary)',
                    boxShadow: isActive ? 'var(--btn-primary-shadow)' : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div style={{ marginTop: '28px', paddingTop: '16px', borderTop: '1px solid var(--glass-border)' }}>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
              Subject Labs
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '8px' }}>
              <button onClick={() => { setActiveTab('simulation'); if (onClose) onClose(); }} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', background: 'var(--glass-inner-bg)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit', borderRadius: '12px', transition: 'all 0.15s' }}>
                <Zap size={15} color="var(--accent-blue)" /> Physics Lab
              </button>
              <button onClick={() => { setActiveTab('simulation'); if (onClose) onClose(); }} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', background: 'var(--glass-inner-bg)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit', borderRadius: '12px', transition: 'all 0.15s' }}>
                <FlaskConical size={15} color="var(--accent-emerald)" /> Chemistry Lab
              </button>
              <button onClick={() => { setActiveTab('simulation'); if (onClose) onClose(); }} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', background: 'var(--glass-inner-bg)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit', borderRadius: '12px', transition: 'all 0.15s' }}>
                <Beaker size={15} color="var(--accent-amber)" /> Mathematics Lab
              </button>
            </div>
          </div>
        </div>

        {/* User Card */}
        <div style={{
          padding: '12px 14px', borderRadius: '16px',
          border: '1px solid var(--glass-border)', background: 'var(--glass-inner-bg)',
          backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
          display: 'flex', alignItems: 'center', gap: '12px'
        }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'var(--btn-primary-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#ffffff', fontSize: '0.9rem' }}>
            {username ? username.charAt(0).toUpperCase() : 'S'}
          </div>
          <div>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>{username || 'Student'}</div>
            <div style={{ fontSize: '0.68rem', color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
              <Award size={11} /> High: {highscore} pts
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
