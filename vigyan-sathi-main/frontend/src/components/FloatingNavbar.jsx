import React from 'react';
import { Home, BookOpen, Compass, User, Radio, FolderOpen } from 'lucide-react';

const FloatingNavbar = ({ activeTab, setActiveTab, hasLiveNotification = false }) => {
  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'simulation', label: 'Labs', icon: Compass },
    { id: 'resources', label: 'Library', icon: FolderOpen },
    { id: 'quiz', label: 'Quiz', icon: BookOpen },
    { id: 'live', label: 'Live', icon: Radio, hasBadge: hasLiveNotification },
    { id: 'profile', label: 'Profile', icon: User },
  ];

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
