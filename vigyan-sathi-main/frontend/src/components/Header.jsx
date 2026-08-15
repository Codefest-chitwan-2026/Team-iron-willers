import React from 'react';
import { Menu, Search, Sun, Moon, Wifi, WifiOff } from 'lucide-react';

const Header = ({ username, onToggleSidebar, onSearchChange, searchQuery, theme = 'light', onToggleTheme, isOnline = false }) => {
  const isDark = theme === 'dark';

  return (
    <header className="app-header">

      /* Left Menu Button */

      <button
        onClick={onToggleSidebar}
        className="btn-icon"
        title="Open Navigation Menu"
        style={{
          width: '40px',
          height: '40px',
          borderRadius: '12px',
          background: 'var(--glass-inner-bg)',
          border: '1px solid var(--glass-border)',
          color: 'var(--text-primary)',
        }}
      >
        <Menu size={20} />
      </button>

      /* Center Search Input Bar */

      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        background: 'var(--glass-inner-bg)',
        border: '1px solid var(--glass-border)',
        borderRadius: '30px',
        padding: '8px 16px',
        flexGrow: 1,
        minWidth: 0,
        transition: 'all 0.25s ease',
      }}>
        <Search size={16} color="var(--text-muted)" style={{ flexShrink: 0 }} />
        <input
          type="text"
          placeholder="Search topics..."
          value={searchQuery || ''}
          onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
          style={{
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: 'var(--text-primary)',
            fontSize: '0.85rem',
            width: '100%',
            fontFamily: 'inherit',
          }}
        />
      </div>

      /* Online/Offline Status Indicator */

      <div
        title={isOnline ? 'Connected — Online features available' : 'Offline — Working locally'}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 12px',
          borderRadius: '20px',
          background: isOnline ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
          border: `1px solid ${isOnline ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
          flexShrink: 0,
          cursor: 'default',
          transition: 'all 0.3s ease',
        }}
      >
        {isOnline ? <Wifi size={14} color="#10b981" /> : <WifiOff size={14} color="#ef4444" />}
        <span style={{
          fontSize: '0.68rem',
          fontWeight: 700,
          color: isOnline ? '#10b981' : '#ef4444',
          textTransform: 'uppercase',
          letterSpacing: '0.03em',
        }}>
          {isOnline ? 'Online' : 'Offline'}
        </span>
      </div>

      /* Right Theme Toggle Button (Light / Dark Mode) */
      
      <button
        onClick={onToggleTheme}
        className="btn-icon"
        title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        style={{
          width: '40px',
          height: '40px',
          borderRadius: '12px',
          background: 'var(--glass-inner-bg)',
          border: '1px solid var(--glass-border)',
          color: isDark ? '#f59e0b' : '#2563eb',
          flexShrink: 0,
        }}
      >
        {isDark ? <Sun size={20} /> : <Moon size={20} />}
      </button>
    </header>
  );
};

export default Header;
