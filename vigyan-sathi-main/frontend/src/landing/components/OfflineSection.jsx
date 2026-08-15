import React from 'react';
import { QrCode, WifiOff, DownloadCloud, ScanLine, Swords } from 'lucide-react';
import LottieSticker from '../../components/LottieSticker';
import duckKissLoveAnimation from '../../lottie/duckkisslove.json';

const STEPS = [
  { icon: QrCode, title: 'Teacher creates quiz', desc: 'Build or AI-generate a quiz and export it as a QR code.' },
  { icon: ScanLine, title: 'Student scans QR', desc: 'Any phone with the camera scans the code — no login needed.' },
  { icon: Swords, title: 'Play as a game', desc: 'The scanned quiz loads straight into a 3D game round.' },
  { icon: DownloadCloud, title: 'Installable PWA', desc: 'Install VigyanSathi once, and everything works offline.' },
];

const OfflineSection = ({ setActiveTab }) => {
  return (
    <section style={{ padding: '48px 20px', maxWidth: '1120px', margin: '0 auto' }}>
      <div className="glass-card" style={{ padding: '34px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', justifyContent: 'center', marginBottom: '12px' }}>
          <WifiOff size={20} color="var(--accent-amber)" />
          <h2 style={{ fontSize: 'clamp(1.4rem, 3.5vw, 1.9rem)', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: 0 }}>
            Offline-First by Design
          </h2>
        </div>
        <LottieSticker data={duckKissLoveAnimation} style={{ width: 110, height: 110, margin: '0 auto 14px auto' }} />
        <p style={{ textAlign: 'center', fontSize: '0.92rem', color: 'var(--text-secondary)', maxWidth: '600px', margin: '0 auto 28px auto' }}>
          In classrooms where internet is slow or absent, VigyanSathi keeps working. Every lab, game, and chunk is precached into the service worker after one visit.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
          {STEPS.map((s, i) => (
            <div key={s.title} style={{ position: 'relative', padding: '18px', background: 'var(--glass-inner-bg)', border: '1px solid var(--glass-border)', borderRadius: '14px' }}>
              <div style={{ position: 'absolute', top: '14px', right: '14px', fontSize: '0.68rem', fontWeight: 900, color: 'var(--text-muted)' }}>STEP {i + 1}</div>
              <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(37, 99, 235, 0.12)', border: '1px solid var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px' }}>
                <s.icon size={19} color="var(--accent-blue)" />
              </div>
              <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>{s.title}</h4>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>{s.desc}</p>
            </div>
          ))}
        </div>

        <div style={{ textAlign: 'center', marginTop: '26px' }}>
          <button onClick={() => setActiveTab('qr')} className="btn-primary btn-pill" style={{ padding: '12px 24px', fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <ScanLine size={17} /> Try an Offline QR Quiz
          </button>
        </div>
      </div>
    </section>
  );
};

export default OfflineSection;