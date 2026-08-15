import React, { useState, useRef, useEffect } from 'react';
import { Play, RotateCcw, Loader, Carrot, Rabbit, Swords, Settings2, AlertTriangle } from 'lucide-react';
import { fetchGameQuestions, GAME_SUBJECTS } from '../lib/gameApi';
import RabbitHop3D from './RabbitHop3D';

const LOCAL_GAME_QUESTIONS = [
  {
    question: 'What is the SI unit of force?',
    options: ['Newton', 'Pascal', 'Joule'],
    correct: 0,
  },
  {
    question: 'Which gas do plants absorb for photosynthesis?',
    options: ['Oxygen', 'Carbon dioxide', 'Nitrogen'],
    correct: 1,
  },
  {
    question: 'Light travels fastest in which medium?',
    options: ['Water', 'Glass', 'Vacuum'],
    correct: 2,
  },
  {
    question: 'Which of these is a conductor of electricity?',
    options: ['Copper', 'Rubber', 'Wood'],
    correct: 0,
  },
  {
    question: 'What is H₂O commonly known as?',
    options: ['Salt', 'Water', 'Acid'],
    correct: 1,
  },
];

const RabbitHopGame = ({ questions }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [carrots, setCarrots] = useState(0);
  const [status, setStatus] = useState('playing'); // playing | correct | gameover | win
  const [picked, setPicked] = useState(null);
  const [resetKey, setResetKey] = useState(0);
  const sceneRef = useRef(null);

  const question = questions[currentIdx];

  const pickTunnel = (idx) => {
    if (status !== 'playing') return;
    setPicked(idx);
    sceneRef.current?._rabbitHop?.hopTo(idx);
    if (idx === question.correct) {
      setCarrots(c => c + 1);
      setStatus('correct');
    } else {
      setStatus('gameover');
    }
  };

  const nextQuestion = () => {
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx(currentIdx + 1);
      setPicked(null);
      setStatus('playing');
      setResetKey(k => k + 1);
    } else {
      setStatus('win');
    }
  };

  // Auto-advance to next question upon clearing a tunnel
  useEffect(() => {
    if (status === 'correct') {
      const timer = setTimeout(() => {
        nextQuestion();
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [status, currentIdx]);

  const restart = () => {
    setCurrentIdx(0);
    setCarrots(0);
    setPicked(null);
    setStatus('playing');
    setResetKey(k => k + 1);
  };

  if (status === 'win') {
    return (
      <div className="glass-card" style={{ padding: '28px', textAlign: 'center' }}>
        <div style={{ fontSize: '3rem', marginBottom: '8px' }}>🏆</div>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
          Rabbit cleared every tunnel!
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 18px 0' }}>
          You collected <strong style={{ color: 'var(--accent-amber)' }}>{carrots} 🥕</strong> carrots out of {questions.length} questions.
        </p>
        <button className="btn-primary" onClick={restart} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 22px' }}>
          <RotateCcw size={16} /> Play Again
        </button>
      </div>
    );
  }

  if (status === 'gameover') {
    return (
      <div className="glass-card" style={{ padding: '28px', textAlign: 'center' }}>
        <div style={{ fontSize: '3rem', marginBottom: '8px' }}>💥</div>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--accent-rose)', margin: '0 0 6px 0' }}>
          The rabbit is out!
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 6px 0' }}>
          It hopped into the wrong tunnel.
        </p>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 6px 0' }}>
          Correct answer was: <strong style={{ color: 'var(--accent-emerald)' }}>{question.options[question.correct]}</strong>
        </p>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', margin: '0 0 18px 0', fontWeight: 700 }}>
          Carrots collected: <span style={{ color: 'var(--accent-amber)' }}>{carrots} 🥕</span> · Question {currentIdx + 1}/{questions.length}
        </p>
        <button className="btn-primary" onClick={restart} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 22px' }}>
          <RotateCcw size={16} /> Try Again
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Top bar: progress + carrots */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Question {currentIdx + 1} / {questions.length}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 800, color: 'var(--accent-amber)' }}>
          <Carrot size={15} /> {carrots}
        </span>
      </div>

      {/* Progress bar */}
      <div style={{ height: '8px', background: 'var(--glass-inner-bg)', borderRadius: '20px', overflow: 'hidden', border: '1px solid var(--glass-border)' }}>
        <div style={{ height: '100%', background: 'var(--btn-primary-bg)', borderRadius: '20px', width: `${((currentIdx) / questions.length) * 100}%`, transition: 'width 0.3s ease' }} />
      </div>

      {/* Question */}
      <div style={{ background: 'var(--glass-inner-bg)', border: '1px solid var(--glass-border)', borderRadius: '16px', padding: '18px', marginBottom: '2px' }}>
        <p style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0, lineHeight: 1.5 }}>{question.question}</p>
      </div>

      {/* 3D Scene: tunnels = options */}
      <RabbitHop3D
        ref={sceneRef}
        question={question.question}
        options={question.options}
        correct={question.correct}
        questionIndex={currentIdx + 1}
        totalQuestions={questions.length}
        state={status}
        onPick={pickTunnel}
      />

      <p style={{ textAlign: 'center', fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>
        Click the tunnel with the correct answer · {question.options.map((o, i) => `${['①','②','③'][i] || (i+1)} ${o}`).join('  ·  ')}
      </p>

      {/* Feedback / next */}
      {status === 'correct' && (
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--accent-emerald)', margin: '0 0 12px 0' }}>
            🥕 Correct! The rabbit gained a carrot.
          </p>
          <button className="btn-primary" onClick={nextQuestion} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 26px' }}>
            {currentIdx + 1 < questions.length ? 'Next Tunnel' : 'Finish'} <Play size={15} />
          </button>
        </div>
      )}
    </div>
  );
};

const Games = ({ username = 'Explorer' }) => {
  void username;
  const [subject, setSubject] = useState('Physics');
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [questions, setQuestions] = useState(null);
  const [playing, setPlaying] = useState(false);

  const startGame = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const qs = await fetchGameQuestions({ topic: topic.trim() || undefined, subject, count });
      setQuestions(qs);
      setPlaying(true);
    } catch (err) {
      setError(err.message || 'Failed to load questions. Check the game API.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Games header */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(37, 99, 235, 0.12)', border: '1.5px solid var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Swords size={19} color="var(--accent-blue)" />
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Games Section</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0 }}>
              Learn science while you play
            </p>
          </div>
        </div>
      </div>

      {/* Rabbit Hop game card */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
          <Rabbit size={20} color="var(--accent-blue)" />
          <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Rabbit Hop Quiz — 3D</h3>
        </div>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0 0 18px 0', lineHeight: 1.4 }}>
          Three 3D tunnels hide three MCQ options. Hop the rabbit into the <strong>correct</strong> tunnel to win a carrot — the wrong tunnel ends the run!
        </p>

        {!playing ? (
          <>
            <form onSubmit={startGame} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '6px', letterSpacing: '0.04em' }}>Subject</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="input-dark"
                  style={{ padding: '12px 16px', fontSize: '0.9rem', width: '100%' }}
                >
                  {GAME_SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '6px', letterSpacing: '0.04em' }}>Number of Questions</label>
                <select
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="input-dark"
                  style={{ padding: '12px 16px', fontSize: '0.9rem', width: '100%' }}
                >
                  <option value={5}>5 Questions</option>
                  <option value={10}>10 Questions</option>
                  <option value={15}>15 Questions</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '6px', letterSpacing: '0.04em' }}>Topic (optional)</label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Newton's Laws, Periodic Table, Photosynthesis"
                  className="input-dark"
                  style={{ padding: '12px 16px', fontSize: '0.9rem', width: '100%' }}
                />
              </div>

              {error && (
                <p style={{ fontSize: '0.78rem', color: 'var(--accent-rose)', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <AlertTriangle size={14} /> {error}
                </p>
              )}

              <button type="submit" className="btn-primary" disabled={loading} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '14px', fontSize: '0.92rem' }}>
                {loading ? <><Loader size={16} className="spin" /> Generating questions...</> : <><Swords size={16} /> Start Game</>}
              </button>
            </form>

            <button
              onClick={() => { setError(''); setQuestions(LOCAL_GAME_QUESTIONS); setPlaying(true); }}
              style={{ marginTop: '12px', background: 'none', border: '1px solid var(--glass-border)', color: 'var(--accent-blue)', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', borderRadius: '10px', padding: '10px 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Settings2 size={13} /> Skip AI — use built-in questions
            </button>
          </>
        ) : (
          <RabbitHopGame questions={questions} />
        )}
      </div>
    </div>
  );
};

export default Games;