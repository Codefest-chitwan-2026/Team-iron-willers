import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Timer, Trophy, Play, CheckCircle, XCircle, ChevronRight, WifiOff, Zap, Crown, Medal } from 'lucide-react';
import LottieRaw from 'lottie-react';
import offlineDuckAnimation from '../lottie/offlineduck.json';
import duckWinAnimation from '../lottie/duckwin.json';
import LottieSticker from '../components/LottieSticker';
import pikachuAnimation from '../lottie/Pikachu.json';
const Lottie = LottieRaw.default || LottieRaw;
const offlineDuckData = offlineDuckAnimation.default || offlineDuckAnimation;
const duckWinData = duckWinAnimation.default || duckWinAnimation;

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';

const QuizCompetition = ({ username = 'Student', isOnline = false }) => {
  const [competition, setCompetition] = useState(null);
  const [mode, setMode] = useState('lobby'); // lobby, play, result
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [result, setResult] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef(null);

  const fetchActiveCompetition = useCallback(async () => {
    if (!isOnline) return;
    try {
      const res = await fetch(`${API_BASE}/api/competition/active`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.id) {
          setCompetition(data);
        } else {
          setCompetition(null);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch competition');
    }
  }, [isOnline]);

  const fetchLeaderboard = useCallback(async (compId) => {
    if (!isOnline || !compId) return;
    try {
      const res = await fetch(`${API_BASE}/api/competition/leaderboard?id=${compId}`);
      if (res.ok) {
        const data = await res.json();
        setLeaderboard(data);
      }
    } catch (err) {
      console.warn('Failed to fetch leaderboard');
    }
  }, [isOnline]);

  useEffect(() => {
    if (isOnline) {
      fetchActiveCompetition();
      const poll = setInterval(fetchActiveCompetition, 10000);
      return () => clearInterval(poll);
    }
  }, [isOnline, fetchActiveCompetition]);

  const startQuiz = () => {
    if (!competition) return;
    const questions = typeof competition.questions === 'string' ? JSON.parse(competition.questions) : competition.questions;
    setCurrentIdx(0);
    setAnswers({});
    setTimeLeft(competition.timer_seconds || 600);
    setResult(null);
    setMode('play');

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    if (mode === 'play' && timeLeft === 0 && competition) {
      finishQuiz();
    }
  }, [timeLeft, mode]);

  const finishQuiz = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    const questions = typeof competition.questions === 'string' ? JSON.parse(competition.questions) : competition.questions;
    let correct = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.correct) correct++;
    });

    const score = Math.round((correct / questions.length) * 100);
    const res = { score, correct, total: questions.length, percentage: score };
    setResult(res);
    setMode('result');

    // Submit score to backend
    if (isOnline) {
      try {
        const token = localStorage.getItem('vigyansathi_token');
        await fetch(`${API_BASE}/api/competition/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ competition_id: competition.id, student: username, score })
        });
      } catch (err) {
        console.warn('Failed to submit competition score');
      }
    }
    fetchLeaderboard(competition.id);
  };

  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // Offline State
  if (!isOnline) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '40px 24px', textAlign: 'center' }}>
        <div style={{ width: '140px', height: '140px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto' }}>
          <Lottie animationData={offlineDuckData} loop={true} style={{ width: '140px', height: '140px' }} />
        </div>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>You're Offline</h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0, maxWidth: '320px', lineHeight: 1.5 }}>
          Quiz Competition requires an internet connection to compete with classmates. Use the offline QR Quiz instead!
        </p>
      </div>
    );
  }

  // LOBBY
  if (mode === 'lobby') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {competition ? (
          <div className="glass-card" style={{ padding: '28px 24px', textAlign: 'center' }}>
            <div style={{ width: '54px', height: '54px', borderRadius: '50%', background: 'rgba(37, 99, 235, 0.15)', border: '1.5px solid var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px auto' }}>
              <Zap size={24} color="var(--accent-blue)" />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>{competition.title}</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 20px 0' }}>
              {(typeof competition.questions === 'string' ? JSON.parse(competition.questions) : competition.questions).length} Questions · {Math.floor((competition.timer_seconds || 600) / 60)} min
            </p>
            <button onClick={startQuiz} className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '14px', fontSize: '0.95rem' }}>
              <Play size={18} /> Start Competition
            </button>
          </div>
        ) : (
          <div className="glass-card" style={{ padding: '32px 24px', textAlign: 'center' }}>
            <div style={{ width: '100px', height: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px auto' }}>
              <LottieSticker data={pikachuAnimation} style={{ width: '100px', height: '100px' }} />
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>No Active Competition</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
              Wait for your teacher to start a quiz competition from the Admin Panel.
            </p>
          </div>
        )}

        {leaderboard.length > 0 && (
          <div className="glass-card" style={{ padding: '20px' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '6px' }}><Crown size={16} color="var(--accent-amber)" /> Leaderboard</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {leaderboard.slice(0, 10).map((entry, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px', borderRadius: '12px', background: 'var(--glass-inner-bg)', border: '1px solid var(--glass-border)' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 800, color: i < 3 ? 'var(--accent-amber)' : 'var(--text-muted)', width: '24px', display: 'flex', alignItems: 'center' }}>
                    {i === 0 ? <Trophy size={14} color="#f59e0b" /> : i === 1 ? <Medal size={14} color="#9ca3af" /> : i === 2 ? <Award size={14} color="#b45309" /> : `#${i + 1}`}
                  </span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', flex: 1 }}>{entry.student}</span>
                  <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--accent-blue)' }}>{entry.score}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // PLAY
  if (mode === 'play' && competition) {
    const questions = typeof competition.questions === 'string' ? JSON.parse(competition.questions) : competition.questions;
    const q = questions[currentIdx];
    const isLast = currentIdx === questions.length - 1;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '640px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Q{currentIdx + 1} / {questions.length}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: timeLeft < 60 ? 'var(--accent-rose)' : 'var(--accent-amber)', fontWeight: 800, fontSize: '0.9rem' }}>
            <Timer size={16} /> {formatTime(timeLeft)}
          </div>
        </div>

        <div style={{ width: '100%', height: '4px', background: 'var(--card-border)', borderRadius: '2px', overflow: 'hidden' }}>
          <div style={{ width: `${((currentIdx + 1) / questions.length) * 100}%`, height: '100%', background: 'var(--accent-blue)', transition: 'width 0.3s' }} />
        </div>

        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 20px 0', lineHeight: 1.5 }}>{q.question}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {q.options.map((opt, optIdx) => {
              const sel = answers[currentIdx] === optIdx;
              return (
                <button key={optIdx} onClick={() => setAnswers({ ...answers, [currentIdx]: optIdx })} style={{
                  width: '100%', textAlign: 'left', padding: '14px 16px', borderRadius: '12px', fontSize: '0.875rem',
                  fontWeight: sel ? 700 : 400, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
                  border: sel ? '1px solid var(--accent-blue)' : '1px solid var(--card-border)',
                  background: sel ? 'rgba(37, 99, 235, 0.12)' : 'var(--bg-primary)',
                  color: sel ? 'var(--accent-blue)' : 'var(--text-primary)',
                }}>
                  {String.fromCharCode(65 + optIdx)}. {opt}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <button disabled={currentIdx === 0} onClick={() => setCurrentIdx(currentIdx - 1)} className="btn-outline" style={{ opacity: currentIdx === 0 ? 0.3 : 1 }}>Previous</button>
          <button disabled={answers[currentIdx] === undefined} onClick={() => isLast ? finishQuiz() : setCurrentIdx(currentIdx + 1)} className="btn-primary" style={{ opacity: answers[currentIdx] === undefined ? 0.3 : 1 }}>
            {isLast ? 'Submit' : 'Next'} <ChevronRight size={16} />
          </button>
        </div>
      </div>
    );
  }

  // RESULT
  if (mode === 'result' && result) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '640px', margin: '0 auto' }}>
        <div className="glass-card" style={{ textAlign: 'center', padding: '32px 24px' }}>
          <div style={{ width: '140px', height: '140px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto' }}>
            <Lottie animationData={duckWinData} loop={true} style={{ width: '140px', height: '140px' }} />
          </div>
          <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>Competition Complete!</h3>
          <div style={{ fontSize: '3rem', fontWeight: 900, color: result.percentage >= 60 ? 'var(--accent-emerald)' : 'var(--accent-rose)', margin: '12px 0' }}>{result.percentage}%</div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 20px 0' }}>{result.correct} / {result.total} correct</p>
          <button onClick={() => { setMode('lobby'); fetchLeaderboard(competition?.id); }} className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}>View Leaderboard</button>
        </div>
      </div>
    );
  }

  return null;
};

export default QuizCompetition;
