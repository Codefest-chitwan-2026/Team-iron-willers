import React from 'react';
import { Home, BookOpen, Compass, User, Radio, FolderOpen, QrCode, Gamepad2 } from 'lucide-react';

const FloatingNavbar = ({ activeTab, setActiveTab, hasLiveNotification = false, offlineMode = false }) => {
  const fullItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'simulation', label: 'Labs', icon: Compass },
    { id: 'resources', label: 'Library', icon: FolderOpen },
    { id: 'quiz', label: 'Quiz', icon: BookOpen },
    { id: 'game', label: 'Games', icon: Gamepad2 },
    { id: 'live', label: 'Live', icon: Radio, hasBadge: hasLiveNotification },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const offlineItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'simulation', label: 'Labs', icon: Compass },
    { id: 'qr', label: 'QR Quiz', icon: QrCode },
  ];

  const navItems = offlineMode ? offlineItems : fullItems;

  return (
    <nav className="floating-nav">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`floating-nav-item ${isActive ? 'active' : ''}`}
            style={{ position: 'relative' }}
          >
            <div style={{ position: 'relative', display: 'inline-flex' }}>
              <Icon size={18} />
              {item.hasBadge && !isActive && (
                <span
                  style={{
                    position: 'absolute',
                    top: '-2px',
                    right: '-4px',
                    width: '9px',
                    height: '9px',
                    borderRadius: '50%',
                    background: '#ef4444',
                    border: '1.5px solid var(--glass-bg)',
                    boxShadow: '0 0 8px rgba(239, 68, 68, 0.8)',
                    animation: 'pulse 1.5s infinite'
                  }}
                />
              )}
            </div>
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

export default FloatingNavbar;