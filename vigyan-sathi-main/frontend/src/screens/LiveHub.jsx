import React, { useState } from 'react';
import { MessageCircle, Trophy, Radio } from 'lucide-react';
import GroupChat from './GroupChat';
import QuizCompetition from './QuizCompetition';

const LiveHub = ({ username = 'Student', isOnline = false, broadcasts = [] }) => {
  const [activeSection, setActiveSection] = useState('chat');

  const tabs = [
    { id: 'chat', label: 'Discussion', icon: MessageCircle },
    { id: 'competition', label: 'Competition', icon: Trophy },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Live Hub Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(37, 99, 235, 0.12)', border: '1.5px solid var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Radio size={20} color="var(--accent-blue)" />
        </div>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>Live Hub</h2>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0 }}>Chat, compete, and collaborate in real-time</p>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="glass-card" style={{ padding: '4px', display: 'flex', gap: '4px', borderRadius: '16px' }}>
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id)}
              style={{
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                padding: '10px 16px', borderRadius: '12px', border: 'none',
                fontSize: '0.85rem', fontWeight: isActive ? 700 : 500,
                cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.2s ease',
                background: isActive ? 'var(--btn-primary-bg)' : 'transparent',
                color: isActive ? '#ffffff' : 'var(--text-secondary)',
                boxShadow: isActive ? 'var(--btn-primary-shadow)' : 'none',
              }}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Section Content */}
      {activeSection === 'chat' && (
        <GroupChat username={username} isOnline={isOnline} broadcasts={broadcasts} />
      )}
      {activeSection === 'competition' && (
        <QuizCompetition username={username} isOnline={isOnline} />
      )}
    </div>
  );
};

export default LiveHub;
