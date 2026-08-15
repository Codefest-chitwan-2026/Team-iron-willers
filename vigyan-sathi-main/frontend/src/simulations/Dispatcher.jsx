import React, { useState, Suspense } from 'react';
import { Play, Pause, RotateCcw, X, FlaskConical, TestTube, Beaker, Maximize2, Minimize2, Loader, Zap, Compass } from 'lucide-react';
import { SIMS, getSimComponent } from './registry';
import LottieSticker from '../components/LottieSticker';
import pikachuAnimation from '../lottie/Pikachu.json';
import searchDuckAnimation from '../lottie/searchduck.json';

const buildDefaultParams = (controls = []) => controls.reduce((acc, c) => ({ ...acc, [c.key]: c.default }), {});

const SimLoading = ({ height }) => (
  <div className="sim-canvas" style={{ height, borderRadius: '14px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#0b1220', color: '#94a3b8', gap: '12px' }}>
    <Loader size={22} className="spin-animation" color="var(--accent-blue)" />
    <span style={{ fontSize: '0.825rem', fontWeight: 600, letterSpacing: '0.02em' }}>Initializing 3D Simulation Engine…</span>
  </div>
);

const SimulationsDispatcher = ({ searchQuery = '' }) => {
  const [subject, setSubject] = useState('physics');
  const [activeSim, setActiveSim] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const [params, setParams] = useState({});

  const openSim = (sim) => {
    setActiveSim(sim);
    setParams(buildDefaultParams(sim.controls));
    setPlaying(true);
    setIsFullscreen(false);
    setResetKey((k) => k + 1);
  };

  const closeSim = () => {
    setActiveSim(null);
    setIsFullscreen(false);
  };

  const reset = () => {
    if (activeSim) setParams(buildDefaultParams(activeSim.controls));
    setResetKey((k) => k + 1);
  };

  const toggleFullscreen = () => setIsFullscreen((v) => !v);

  // Search matches across all subjects, otherwise show the selected subject.
  const query = (searchQuery || '').toLowerCase();
  const filteredSims = query
    ? Object.values(SIMS).flat().filter((s) => s.label.toLowerCase().includes(query))
    : SIMS[subject];

  const ActiveComponent = activeSim ? getSimComponent(activeSim) : null;
  const modalHeight = isFullscreen
    ? Math.max(340, (typeof window !== 'undefined' ? window.innerHeight : 800) - 240)
    : 360;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Subject Filter Pills (Physics, Chemistry, Mathematics) */}
      {!query && (
        <div className="pill-tabs" style={{ width: '100%', justifyContent: 'flex-start' }}>
          {[
            { id: 'physics', label: 'Physics', icon: FlaskConical },
            { id: 'chemistry', label: 'Chemistry', icon: TestTube },
            { id: 'maths', label: 'Maths', icon: Beaker },
          ].map((s) => {
            const Icon = s.icon;
            const active = subject === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSubject(s.id)}
                className={`pill-tab ${active ? 'active' : ''}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
              >
                <Icon size={16} />
                <span>{s.label}</span>
                <span style={{
                  fontSize: '0.7rem', padding: '1px 6px', borderRadius: '10px',
                  background: active ? 'rgba(255, 255, 255, 0.25)' : 'var(--card-border)',
                  color: active ? '#ffffff' : 'var(--text-muted)'
                }}>
                  {SIMS[s.id].length}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Global Search Banner */}
      {query && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', background: 'var(--glass-inner-bg)', border: '1px solid var(--glass-border)', borderRadius: '14px' }}>
          <div style={{ width: '36px', height: '36px', flexShrink: 0 }}>
            <LottieSticker data={searchDuckAnimation} style={{ width: '36px', height: '36px' }} />
          </div>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Searching <strong style={{ color: 'var(--accent-blue)' }}>"{searchQuery}"</strong> across Physics, Chemistry & Maths labs…
          </span>
        </div>
      )}

      {/* Simulation Soundboard Grid (2 per row on Mobile, 4 on Desktop) */}
      <div className="sim-grid stagger" key={query ? 'search' : subject}>
        {filteredSims.length === 0 ? (
          <div className="glass-card" style={{ gridColumn: '1 / -1', padding: '36px 24px', textAlign: 'center' }}>
            <div style={{ width: '110px', height: '110px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px auto' }}>
              <LottieSticker data={pikachuAnimation} style={{ width: '110px', height: '110px' }} />
            </div>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>No Simulations Found</h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
              No laboratory experiments matching your search query.
            </p>
          </div>
        ) : (
          filteredSims.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.id} className="sim-card" onClick={() => openSim(s)}>
                {/* Absolutely positioned live badge */}
                {s.interactive && (
                  <span className="sim-badge">
                    <Zap size={9} strokeWidth={2.5} /> Live
                  </span>
                )}
                <div className="circle-outer" style={{ background: s.color + '18', border: `1.5px solid ${s.color}44` }}>
                  <div className="circle-inner" style={{ background: s.color }}>
                    <Icon size={24} color="#ffffff" strokeWidth={2.2} />
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', width: '100%' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                    {s.label}
                  </span>
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                    {s.interactive ? 'Interactive Physics' : `${(s.controls || []).length} Controls`}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Dedicated Interactive Simulation Modal */}
      {activeSim && (
        <div className="modal-backdrop" onClick={closeSim}>
          <div className={`modal-container ${isFullscreen ? 'fullscreen' : ''}`} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '36px', height: '36px', borderRadius: '10px',
                  background: activeSim.color + '20', border: `1px solid ${activeSim.color}50`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  {React.createElement(activeSim.icon || Compass, { size: 18, color: activeSim.color })}
                </div>
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                    {activeSim.label}
                  </h3>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {activeSim.interactive ? 'Interactive Real-Time Engine' : 'CDC Class 11/12 Practical Module'}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button onClick={toggleFullscreen} className="btn-icon" title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Simulation'}>
                  {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                </button>
                <button onClick={closeSim} className="btn-icon" style={{ color: 'var(--text-muted)' }}>
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="modal-body">
              {ActiveComponent && (
                <Suspense fallback={<SimLoading height={modalHeight} />}>
                  <ActiveComponent params={params} running={playing} resetKey={resetKey} height={modalHeight} />
                </Suspense>
              )}

              {/* Simulation Controls Toolbar */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', background: 'var(--card-bg)', padding: '16px', borderRadius: '16px', border: '1px solid var(--card-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => setPlaying((p) => !p)} className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.8rem' }}>
                      {playing ? <><Pause size={14} /> Pause Simulation</> : <><Play size={14} /> Run Simulation</>}
                    </button>
                    <button onClick={reset} className="btn-outline" style={{ padding: '8px 14px', fontSize: '0.8rem' }}>
                      <RotateCcw size={14} /> Reset State
                    </button>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      Engine: {activeSim.interactive ? 'Direct Manipulation' : 'Parameter Controlled'}
                    </span>
                    <button onClick={toggleFullscreen} className="btn-outline" style={{ padding: '6px 12px', fontSize: '0.75rem' }}>
                      {isFullscreen ? <><Minimize2 size={14} /> Standard View</> : <><Maximize2 size={14} /> Fullscreen</>}
                    </button>
                  </div>
                </div>

                {/* Parameter Sliders */}
                {(activeSim.controls || []).length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', paddingTop: '12px', borderTop: '1px solid var(--card-border)' }}>
                    {activeSim.controls.map((c) => (
                      <div key={c.key} style={{ background: 'var(--bg-primary)', padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--card-border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                          <span style={{ fontWeight: 600 }}>{c.label}</span>
                          <span style={{ color: 'var(--accent-blue)', fontWeight: 800 }}>{params[c.key]}</span>
                        </div>
                        <input
                          type="range"
                          min={c.min}
                          max={c.max}
                          value={params[c.key] ?? c.default}
                          onChange={(e) => setParams((p) => ({ ...p, [c.key]: Number(e.target.value) }))}
                          className="custom-slider"
                          style={{ width: '100%' }}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SimulationsDispatcher;
