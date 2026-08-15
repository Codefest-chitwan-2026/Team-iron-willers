import React, { useState } from 'react';
import { Calendar, CheckCircle, LogOut, KeyRound } from 'lucide-react';
import { getUser } from '../lib/api';

const Profile = ({ username, setUsername, scores = [], onLogout }) => {
  const [tempName, setTempName] = useState(username || '');
  const [saveMsg, setSaveMsg] = useState('');
  const me = getUser();

  const totalQuizzes = scores.length;
  const avgScore = totalQuizzes > 0 ? Math.round(scores.reduce((a, c) => a + c.score, 0) / totalQuizzes) : 0;
  const maxScore = totalQuizzes > 0 ? Math.max(...scores.map(s => s.score)) : 0;

  const handleSave = (e) => {
    e.preventDefault();
    if (!tempName.trim()) return;
    setUsername(tempName.trim());
    setSaveMsg('Profile saved successfully!');
    setTimeout(() => setSaveMsg(''), 2500);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '640px', margin: '0 auto' }}>
      {/* Profile Card */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            background: 'var(--btn-primary-bg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 800,
            color: '#ffffff',
            fontSize: '1.5rem'
          }}>
            {username ? username.charAt(0).toUpperCase() : 'E'}
          </div>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{username || 'Explorer'}</h3>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Nepal Class 11/12 Science Student</span>
            {me && (
              <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--accent-blue)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <KeyRound size={12} /> ID: {me.student_id}
                </span>
                {me.class_level && (
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>Class {me.class_level}{me.section ? ` · Section ${me.section}` : ''}</span>
                )}
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '6px', textTransform: 'uppercase' }}>Username</label>
            <input type="text" placeholder="Enter username..." value={tempName} onChange={(e) => setTempName(e.target.value)} className="input-dark" />
          </div>
          {saveMsg && (
            <span style={{ fontSize: '0.8rem', color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
              <CheckCircle size={14} /> {saveMsg}
            </span>
          )}
          <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}>Save Profile</button>
        </form>

        {onLogout && (
          <button onClick={onLogout} className="btn-outline" style={{ width: '100%', justifyContent: 'center', marginTop: '14px', color: 'var(--accent-rose)', borderColor: 'rgba(239, 68, 68, 0.3)', background: 'rgba(239, 68, 68, 0.08)' }}>
            <LogOut size={16} /> Logout & Sign Out
          </button>
        )}
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
        {[
          { label: 'Avg Score', value: `${avgScore} pts` },
          { label: 'High Score', value: `${maxScore} pts` },
          { label: 'Total Quizzes', value: totalQuizzes }
        ].map((s, i) => (
          <div key={i} className="glass-card" style={{ padding: '16px', textAlign: 'center' }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '4px' }}>{s.label}</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Score History */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 16px 0' }}>Score History</h3>
        {scores.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '24px 0' }}>No quiz attempts recorded yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto' }}>
            {scores.map((log) => (
              <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: '12px', background: 'var(--bg-primary)', border: '1px solid var(--card-border)' }}>
                <div>
                  <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>{log.student}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: '10px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={10} /> {log.date}
                  </span>
                </div>
                <span style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--accent-emerald)' }}>+{log.score} pts</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
