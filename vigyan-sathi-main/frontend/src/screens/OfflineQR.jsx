import React, { useState } from 'react';
import { QrCode, Hammer, ScanLine, WifiOff, FlaskConical } from 'lucide-react';
import { QuizBuilder, QuizScanner } from './QuickQuiz';

const OfflineQR = ({ username = 'Explorer', offline = false }) => {
  const [mode, setMode] = useState('teacher');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {offline && (
        <div className="glass-card" style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: '12px', border: '1.5px solid rgba(37, 99, 235, 0.35)', background: 'rgba(37, 99, 235, 0.06)' }}>
          <span style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(37, 99, 235, 0.12)', border: '1.5px solid var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <WifiOff size={18} color="var(--accent-blue)" />
          </span>
          <div>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Offline Mode — QR Quiz Available</h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '2px 0 0 0', lineHeight: 1.4 }}>
              You are offline. AI Quiz, Live Hub, and online services are unavailable, but the QR Quiz Builder works fully offline with local storage.
            </p>
          </div>
        </div>
      )}

      <div className="glass-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(37, 99, 235, 0.12)', border: '1.5px solid var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <QrCode size={20} color="var(--accent-blue)" />
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>QR Quiz Center</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0 }}>Works 100% offline — build, share, and scan quizzes via QR codes</p>
          </div>
        </div>

        <div className="pill-tabs" style={{ flexWrap: 'wrap', marginBottom: '16px' }}>
          <button onClick={() => setMode('teacher')} className={`pill-tab ${mode === 'teacher' ? 'active' : ''}`}>
            <Hammer size={14} /> Teacher Builder
          </button>
          <button onClick={() => setMode('student')} className={`pill-tab ${mode === 'student' ? 'active' : ''}`}>
            <ScanLine size={14} /> Student Scanner
          </button>
        </div>

        {mode === 'teacher' ? (
          <QuizBuilder onBack={() => setMode('student')} />
        ) : (
          <QuizScanner onBack={() => setMode('teacher')} username={username} />
        )}
      </div>

      {offline && (
        <div className="glass-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <FlaskConical size={16} color="var(--accent-emerald)" />
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Tip: You can still explore the 2D/3D Science Labs while offline — use the Labs tab.
          </span>
        </div>
      )}
    </div>
  );
};

export default OfflineQR;