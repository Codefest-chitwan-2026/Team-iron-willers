import React from 'react';
import { WifiOff, Compass, QrCode, RefreshCw, Wifi } from 'lucide-react';
import LottieRaw from 'lottie-react';
import duckHelloAnimation from '../lottie/duck-hello.json';
const Lottie = LottieRaw.default || LottieRaw;
const duckHelloData = duckHelloAnimation.default || duckHelloAnimation;

const OfflineModePage = ({ setActiveTab, onExit = null }) => {
  return (
    <div className="glass-card" style={{ maxWidth: '520px', margin: '0 auto', padding: '32px 28px', textAlign: 'center', borderRadius: '24px' }}>
      <div style={{ width: '110px', height: '110px', margin: '0 auto 8px' }}>
        <Lottie animationData={duckHelloData} loop autoplay />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '6px' }}>
        <WifiOff size={18} color="var(--accent-blue)" />
        <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Offline Mode</h2>
      </div>
      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 6px 0' }}>
        No internet connection detected — online services (AI Quiz Generator, Student Quiz, Live Hub, Admin) are unavailable.
      </p>
      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 22px 0' }}>
        You can still explore the <strong>2D/3D Science Labs</strong> and build/share <strong>QR Quizzes</strong> — both work fully offline.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <button className="btn-primary" style={{ padding: '14px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }} onClick={() => setActiveTab('simulation')}>
          <Compass size={17} /> Explore Science Labs
        </button>
        <button className="btn-secondary" style={{ padding: '14px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }} onClick={() => setActiveTab('qr')}>
          <QrCode size={17} /> Open QR Quiz Center
        </button>
      </div>

      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted, #9ca3af)', marginTop: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
        <RefreshCw size={12} /> Reconnect to the internet to restore online features
      </p>

      {onExit && (
        <button
          onClick={onExit}
          style={{
            marginTop: '12px', background: 'none', border: '1px solid var(--glass-border)',
            color: 'var(--accent-emerald)', fontSize: '0.75rem', fontWeight: 700,
            cursor: 'pointer', fontFamily: 'inherit', borderRadius: '12px',
            padding: '10px 16px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
          }}
        >
          <Wifi size={13} /> Exit Offline Mode (Go Online)
        </button>
      )}
    </div>
  );
};

export default OfflineModePage;