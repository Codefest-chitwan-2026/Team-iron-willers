import React, { useState, useRef, useEffect } from 'react';
import { Play, RotateCcw, Loader, Carrot, Rabbit, Swords, Settings2, AlertTriangle, Orbit, LifeBuoy, ArrowLeft, QrCode } from 'lucide-react';
import { fetchGameQuestions, GAME_SUBJECTS } from '../lib/gameApi';
import LottieSticker from '../components/LottieSticker';
import duckWinAnimation from '../lottie/duckwin.json';
import RabbitHop3D from './RabbitHop3D';
import MeteorDefense3D from './MeteorDefense3D';
import SaveTheMan3D from './SaveTheMan3D';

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

const normalize = (s) => String(s || '')
  .toLowerCase()
  .replace(/[^a-z0-9\s]/g, '')
  .replace(/\s+/g, ' ')
  .trim();

const trimToThree = (options, correct) => {
  if (options.length === 3) return { options, correct };
  const others = options.map((o, i) => ({ o, i })).filter(x => x.i !== correct);
  const pick = others.sort(() => Math.random() - 0.5).slice(0, 2);
  return { options: [options[correct], pick[0].o, pick[1].o], correct: 0 };
};

const RabbitHopGame = ({ questions }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [carrots, setCarrots] = useState(0);
  const [status, setStatus] = useState('playing'); // playing | correct | gameover | win
  const [picked, setPicked] = useState(null);
  const [resetKey, setResetKey] = useState(0);
  const sceneRef = useRef(null);

  const question = questions[currentIdx];
  const play = trimToThree(question.options, question.correct);

  const pickTunnel = (idx) => {
    if (status !== 'playing') return;
    setPicked(idx);
    sceneRef.current?._rabbitHop?.hopTo(idx);
    if (idx === play.correct) {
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
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
          <LottieSticker data={duckWinAnimation} style={{ width: 110, height: 110 }} />
        </div>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
          Rabbit cleared every tunnel!
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 18px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
          You collected <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--accent-amber)', fontWeight: 800 }}><Carrot size={16} /> {carrots}</span> carrots out of {questions.length} questions.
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
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
          <LottieSticker data={duckWinAnimation} style={{ width: 110, height: 110 }} />
        </div>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--accent-rose)', margin: '0 0 6px 0' }}>
          The rabbit is out!
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 6px 0' }}>
          It hopped into the wrong tunnel.
        </p>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 6px 0' }}>
          Correct answer was: <strong style={{ color: 'var(--accent-emerald)' }}>{question.options[question.correct]}</strong>
        </p>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', margin: '0 0 18px 0', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
          Carrots collected: <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--accent-amber)' }}><Carrot size={15} /> {carrots}</span> · Question {currentIdx + 1}/{questions.length}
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
        options={play.options}
        correct={play.correct}
        questionIndex={currentIdx + 1}
        totalQuestions={questions.length}
        state={status}
        onPick={pickTunnel}
      />

      <p style={{ textAlign: 'center', fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>
        Click the tunnel with the correct answer · {question.options.map((o, i) => `${i + 1}. ${o}`).join('  ·  ')}
      </p>

      {/* Feedback / next */}
      {status === 'correct' && (
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--accent-emerald)', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <Carrot size={16} /> Correct! The rabbit gained a carrot.
          </p>
          <button className="btn-primary" onClick={nextQuestion} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 26px' }}>
            {currentIdx + 1 < questions.length ? 'Next Tunnel' : 'Finish'} <Play size={15} />
          </button>
        </div>
      )}
    </div>
  );
};

const MeteorDefenseGame = ({ questions }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [saved, setSaved] = useState(0);
  const [status, setStatus] = useState('playing'); // playing | correct | gameover | win
  const [showCard, setShowCard] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const statusRef = useRef(status);

  useEffect(() => { statusRef.current = status; }, [status]);

  const question = questions[currentIdx];

  const handleAnswer = (guess) => {
    if (statusRef.current !== 'playing') return;
    const correctAnswer = question.options[question.correct];
    if (normalize(guess) === normalize(correctAnswer)) {
      setSaved(s => s + 1);
      setStatus('correct');
    } else {
      setStatus('gameover');
    }
  };

  const handleTimeout = () => {
    if (statusRef.current !== 'playing') return;
    setStatus('gameover');
  };

  const handleReady = () => {
    if (statusRef.current === 'gameover') {
      setShowCard(true);
    } else if (statusRef.current === 'correct') {
      if (currentIdx + 1 < questions.length) {
        setCurrentIdx(i => i + 1);
        setStatus('playing');
        setResetKey(k => k + 1);
      } else {
        setStatus('win');
      }
    }
  };

  const restart = () => {
    setCurrentIdx(0);
    setSaved(0);
    setStatus('playing');
    setShowCard(false);
    setResetKey(k => k + 1);
  };

  if (status === 'win') {
    return (
      <div className="glass-card" style={{ padding: '28px', textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
          <LottieSticker data={duckWinAnimation} style={{ width: 110, height: 110 }} />
        </div>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
          Earth is safe!
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 18px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
          You destroyed <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--accent-blue)', fontWeight: 800 }}><Orbit size={16} /> {saved}</span> meteors out of {questions.length} questions.
        </p>
        <button className="btn-primary" onClick={restart} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 22px' }}>
          <RotateCcw size={16} /> Play Again
        </button>
      </div>
    );
  }

  if (status === 'gameover' && showCard) {
    return (
      <div className="glass-card" style={{ padding: '28px', textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
          <LottieSticker data={duckWinAnimation} style={{ width: 110, height: 110 }} />
        </div>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--accent-rose)', margin: '0 0 6px 0' }}>
          The meteor struck the Earth!
        </h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 6px 0' }}>
          The correct answer was: <strong style={{ color: 'var(--accent-emerald)' }}>{question.options[question.correct]}</strong>
        </p>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', margin: '0 0 18px 0', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
          Meteors destroyed: <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--accent-blue)' }}><Orbit size={15} /> {saved}</span> · Question {currentIdx + 1}/{questions.length}
        </p>
        <button className="btn-primary" onClick={restart} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 22px' }}>
          <RotateCcw size={16} /> Try Again
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Top bar: progress + saved count */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Question {currentIdx + 1} / {questions.length}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 800, color: 'var(--accent-blue)' }}>
          <Orbit size={15} /> {saved}
        </span>
      </div>

      {/* Progress bar */}
      <div style={{ height: '8px', background: 'var(--glass-inner-bg)', borderRadius: '20px', overflow: 'hidden', border: '1px solid var(--glass-border)' }}>
        <div style={{ height: '100%', background: 'var(--btn-primary-bg)', borderRadius: '20px', width: `${((currentIdx) / questions.length) * 100}%`, transition: 'width 0.3s ease' }} />
      </div>

      {/* 3D Scene: falling meteor + answer input */}
      <MeteorDefense3D
        question={question.question}
        answer={question.options[question.correct]}
        options={question.options}
        questionIndex={currentIdx + 1}
        totalQuestions={questions.length}
        savedCount={saved}
        state={status}
        resetKey={resetKey}
        onAnswer={handleAnswer}
        onReady={handleReady}
        onTimeout={handleTimeout}
      />

      <p style={{ textAlign: 'center', fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>
        Pick or type the <strong>correct answer</strong> before the meteor hits the ground · Tap an option to save instantly
      </p>
    </div>
  );
};

const SaveTheManGame = ({ questions }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [saved, setSaved] = useState(0);
  const [status, setStatus] = useState('playing'); // playing | correct | gameover | win
  const [showCard, setShowCard] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const statusRef = useRef(status);

  useEffect(() => { statusRef.current = status; }, [status]);

  const question = questions[currentIdx];

  const handleAnswer = (guess) => {
    if (statusRef.current !== 'playing') return;
    const correctAnswer = question.options[question.correct];
    if (normalize(guess) === normalize(correctAnswer)) {
      setSaved(s => s + 1);
      setStatus('correct');
    } else {
      setStatus('gameover');
    }
  };

  const handleTimeout = () => {
    if (statusRef.current !== 'playing') return;
    setStatus('gameover');
  };

  const handleReady = () => {
    if (statusRef.current === 'gameover') {
      setShowCard(true);
    } else if (statusRef.current === 'correct') {
      if (currentIdx + 1 < questions.length) {
        setCurrentIdx(i => i + 1);
        setStatus('playing');
        setResetKey(k => k + 1);
      } else {
        setStatus('win');
      }
    }
  };

  const restart = () => {
    setCurrentIdx(0);
    setSaved(0);
    setStatus('playing');
    setShowCard(false);
    setResetKey(k => k + 1);
  };

  if (status === 'win') {
    return (
      <div className="glass-card" style={{ padding: '28px', textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
          <LottieSticker data={duckWinAnimation} style={{ width: 110, height: 110 }} />
        </div>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--accent-emerald)', margin: '0 0 6px 0' }}>
          The man is saved!
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 18px 0' }}>
          You pulled him up to the <strong style={{ color: 'var(--accent-emerald)' }}>save point</strong> with {saved}/{questions.length} correct answers!
        </p>
        <button className="btn-primary" onClick={restart} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 22px' }}>
          <RotateCcw size={16} /> Play Again
        </button>
      </div>
    );
  }

  if (status === 'gameover' && showCard) {
    return (
      <div className="glass-card" style={{ padding: '28px', textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
          <LottieSticker data={duckWinAnimation} style={{ width: 110, height: 110 }} />
        </div>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--accent-rose)', margin: '0 0 6px 0' }}>
          The man fell into the acid!
        </h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 6px 0' }}>
          The correct answer was: <strong style={{ color: 'var(--accent-emerald)' }}>{question.options[question.correct]}</strong>
        </p>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', margin: '0 0 18px 0', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
          Men saved: <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--accent-emerald)' }}><LifeBuoy size={15} /> {saved}</span> · Question {currentIdx + 1}/{questions.length}
        </p>
        <button className="btn-primary" onClick={restart} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 22px' }}>
          <RotateCcw size={16} /> Try Again
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Top bar: progress + saved count */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Question {currentIdx + 1} / {questions.length}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 800, color: 'var(--accent-emerald)' }}>
          <LifeBuoy size={15} /> {saved}
        </span>
      </div>

      {/* Progress bar */}
      <div style={{ height: '8px', background: 'var(--glass-inner-bg)', borderRadius: '20px', overflow: 'hidden', border: '1px solid var(--glass-border)' }}>
        <div style={{ height: '100%', background: 'var(--btn-primary-bg)', borderRadius: '20px', width: `${((currentIdx) / questions.length) * 100}%`, transition: 'width 0.3s ease' }} />
      </div>

      {/* 3D Scene: pulley + man + acid vat */}
      <SaveTheMan3D
        question={question.question}
        answer={question.options[question.correct]}
        options={question.options}
        questionIndex={currentIdx + 1}
        totalQuestions={questions.length}
        savedCount={saved}
        state={status}
        resetKey={resetKey}
        onAnswer={handleAnswer}
        onReady={handleReady}
        onTimeout={handleTimeout}
      />

      <p style={{ textAlign: 'center', fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>
        Answer <strong>correctly</strong> to winch the man higher up the pulley · Every right answer pulls him up toward the save point, a wrong answer drops him into the HCl acid below
      </p>
    </div>
  );
};

const Games = ({ username = 'Explorer', initialQuestions = null, initialMeta = null, onClearExternal = null, offline = false }) => {
  void username;
  const [subject, setSubject] = useState('Physics');
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [questions, setQuestions] = useState(null);
  const [view, setView] = useState('menu'); // 'menu' | 'setup' | 'playing'
  const [selected, setSelected] = useState(null); // 'rabbit' | 'meteor'
  const [gameKey, setGameKey] = useState(0);
  const [external, setExternal] = useState(null); // quiz loaded from a QR scan
  const [aiNotice, setAiNotice] = useState(false);

  useEffect(() => {
    if (Array.isArray(initialQuestions) && initialQuestions.length > 0) {
      setExternal({ questions: initialQuestions, meta: initialMeta || null });
    }
  }, [initialQuestions, initialMeta]);

  const gameMeta = {
    rabbit: {
      icon: Rabbit,
      name: 'Rabbit Hop Quiz — 3D',
      color: 'var(--accent-blue)',
      desc: 'Three 3D tunnels hide three MCQ options. Hop the rabbit into the <strong>correct</strong> tunnel to win a carrot — the wrong tunnel ends the run!',
      startLabel: 'Start Rabbit Hop',
    },
    meteor: {
      icon: Orbit,
      name: 'Meteor Fire Quiz — Pick the Answer',
      color: 'var(--accent-rose)',
      desc: 'A giant rectangular stone meteoroid is falling toward Earth. Pick (or type) the <strong>correct answer</strong> before it crashes — a correct answer blows it to pieces, a wrong answer (or a crash) ends the run!',
      startLabel: 'Start Meteor Fire',
    },
    save: {
      icon: LifeBuoy,
      name: 'Save the Man — Pulley Rescue',
      color: 'var(--accent-emerald)',
      desc: 'A man hangs from a pulley over a vat of <strong>HCl acid</strong>. The man on the ground asks the question — answer <strong>correctly</strong> to winch the hanging man up to the save point, a wrong answer drops him into the acid!',
      startLabel: 'Start Save the Man',
    },
  };

  const openSetup = (game) => {
    setError('');
    setSelected(game);
    if (external && external.questions.length > 0) {
      // Quiz already loaded from a QR scan -> skip AI setup, play right away
      setQuestions(external.questions);
      setView('playing');
    } else {
      setView('setup');
    }
  };

  const backToMenu = () => {
    setView('menu');
    setSelected(null);
    setQuestions(null);
    setGameKey(k => k + 1);
  };

  const clearExternal = () => {
    setExternal(null);
    setQuestions(null);
    setView('menu');
    setSelected(null);
    if (onClearExternal) onClearExternal();
  };

  const handleUseAI = () => {
    clearExternal();
    if (offline) {
      setAiNotice(true);
      setTimeout(() => setAiNotice(false), 7000);
    }
  };

  const startGame = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const qs = await fetchGameQuestions({ topic: topic.trim() || undefined, subject, count });
      setQuestions(qs);
      setView('playing');
    } catch (err) {
      setError(err.message || 'Failed to load questions. Check the game API.');
    } finally {
      setLoading(false);
    }
  };

  const skipAI = () => {
    setError('');
    setQuestions(LOCAL_GAME_QUESTIONS);
    setView('playing');
  };

  const renderGameFields = () => {
    const meta = gameMeta[selected];
    return (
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
          {loading ? <><Loader size={16} className="spin" /> Generating questions...</> : <><Swords size={16} /> {meta.startLabel}</>}
        </button>
        {offline && (
          <p style={{ fontSize: '0.72rem', color: 'var(--accent-amber)', margin: 0, display: 'flex', alignItems: 'center', gap: '6px', lineHeight: 1.4 }}>
            <AlertTriangle size={13} /> Offline: AI questions are generated online, so this needs an internet connection. Scan a QR quiz and play it as a game here instead.
          </p>
        )}
      </form>
    );
  };

  const headerCard = (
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
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {headerCard}

      {/* STEP 1 — pick a game */}
      {view === 'menu' && (
        <>
          {external && (
            <div className="glass-card" style={{ padding: '16px 18px', borderColor: 'var(--accent-emerald)', background: 'rgba(34, 197, 94, 0.06)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <QrCode size={18} color="var(--accent-emerald)" />
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)' }}>Quiz loaded from QR scan</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                      {external.meta?.title || 'Scanned quiz'} · {external.questions.length} questions — pick any game below to play it
                    </div>
                  </div>
                </div>
                <button onClick={handleUseAI} style={{ background: 'none', border: '1px solid var(--glass-border)', color: 'var(--text-muted)', fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', borderRadius: '10px', padding: '8px 12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Settings2 size={13} /> Use AI instead
                </button>
              </div>
            </div>
          )}
          {aiNotice && (
            <div className="glass-card" style={{ padding: '14px 16px', borderColor: 'var(--accent-amber)', background: 'rgba(245, 158, 11, 0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <AlertTriangle size={16} color="var(--accent-amber)" />
                <p style={{ fontSize: '0.8rem', color: 'var(--text-primary)', margin: 0, lineHeight: 1.4 }}>
                  AI question generation needs an <strong>internet connection</strong>. Offline? Scan a teacher's QR quiz and pick any game to play it right here.
                </p>
              </div>
            </div>
          )}
          {Object.keys(gameMeta).map((key) => {
            const meta = gameMeta[key];
            const Icon = meta.icon;
            return (
              <div
                key={key}
                onClick={() => openSetup(key)}
                style={{ cursor: 'pointer' }}
              >
                <div className="glass-card" style={{ padding: '20px', transition: 'transform 0.15s ease, border-color 0.15s ease' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                    <Icon size={22} color={meta.color} />
                    <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{meta.name}</h3>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0 0 14px 0', lineHeight: 1.4 }} dangerouslySetInnerHTML={{ __html: meta.desc }} />
                  <button
                    className="btn-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 18px', fontSize: '0.85rem', fontWeight: 800 }}
                  >
                    <Play size={15} /> Play
                  </button>
                </div>
              </div>
            );
          })}
        </>
      )}

      {/* STEP 2 — generation options for the chosen game */}
      {view === 'setup' && (
        <>
          <button
            onClick={backToMenu}
            className="btn-outline"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '10px 16px', fontSize: '0.8rem', fontWeight: 700, alignSelf: 'flex-start' }}
          >
            <ArrowLeft size={15} /> All games
          </button>
          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
              {(() => { const Icon = gameMeta[selected].icon; return <Icon size={20} color={gameMeta[selected].color} />; })()}
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{gameMeta[selected].name}</h3>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0 0 18px 0', lineHeight: 1.4 }} dangerouslySetInnerHTML={{ __html: gameMeta[selected].desc }} />
            {renderGameFields()}
            <button
              onClick={skipAI}
              style={{ marginTop: '12px', background: 'none', border: '1px solid var(--glass-border)', color: 'var(--accent-blue)', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', borderRadius: '10px', padding: '10px 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Settings2 size={13} /> Skip AI — use built-in questions
            </button>
          </div>
        </>
      )}

      {/* STEP 3 — play */}
      {view === 'playing' && (
        <>
          <button
            onClick={backToMenu}
            className="btn-outline"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '10px 16px', fontSize: '0.8rem', fontWeight: 700, alignSelf: 'flex-start' }}
          >
            <ArrowLeft size={15} /> All games
          </button>
          {selected === 'rabbit'
            ? <RabbitHopGame key={gameKey} questions={questions} />
            : selected === 'meteor'
              ? <MeteorDefenseGame key={gameKey} questions={questions} />
              : <SaveTheManGame key={gameKey} questions={questions} />}
        </>
      )}
    </div>
  );
};

export default Games;