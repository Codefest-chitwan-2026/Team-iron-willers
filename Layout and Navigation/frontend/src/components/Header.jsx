import React from 'react';
import { Menu, Search } from 'lucide-react';

const Header = ({ username, onToggleSidebar, onSearchChange, searchQuery }) => {
  return (
    <header style={{
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      padding: '12px 16px',
      marginBottom: '20px',
      background: '#0d121d',
      border: '1px solid #1a2336',
      borderRadius: '20px',
      width: '100%',
    }}>

                 /* Left Menu Button */

      <button
        onClick={onToggleSidebar}
        style={{
          width: '42px',
          height: '42px',
          borderRadius: '12px',
          background: '#06090e',
          border: '1px solid #1a2336',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: '#cbd5e1',
          flexShrink: 0,
          transition: 'all 0.15s ease',
        }}
      >
        <Menu size={20} />
      </button>

              /* Right Search Input Bar*/
              
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        background: '#06090e',
        border: '1px solid #1a2336',
        borderRadius: '30px',
        padding: '10px 18px',
        flexGrow: 1,
        minWidth: 0,
      }}>
        <Search size={16} color="#64748b" style={{ flexShrink: 0 }} />
        <input
          type="text"
          placeholder="Search topics..."
          value={searchQuery || ''}
          onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
          style={{
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: '#f1f5f9',
            fontSize: '0.85rem',
            width: '100%',
            fontFamily: 'inherit',
          }}
        />
      </div>
    </header>
  );
};

export default Header;
