import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Plus, Trash2, QrCode, Camera, X, Download, Play, CheckCircle, XCircle, ChevronRight, ChevronUp, ChevronDown, Timer, ArrowLeft, Swords, Trophy, Crown, Award } from 'lucide-react';
import QRCode from 'qrcode';
import LottieRaw from 'lottie-react';
import duckWinAnimation from '../lottie/duckwin.json';
import { storePendingGameQuiz } from '../lib/gameQuizBridge';
const Lottie = LottieRaw.default || LottieRaw;
const duckWinData = duckWinAnimation.default || duckWinAnimation;


const compressPayload = (obj) => {
  try {
    const json = JSON.stringify(obj);
    return 'RAW:' + btoa(unescape(encodeURIComponent(json)));
  } catch { return null; }
};

const decompressPayload = (str) => {
  try {
    if (str.startsWith('RAW:')) {
      const decoded = decodeURIComponent(escape(atob(str.slice(4))));
      return JSON.parse(decoded);
    }
    return JSON.parse(str);
  } catch { return null; }
};

const validatePayload = (data) => {
  if (!data || typeof data !== 'object') return false;
  if (data.type !== 'quickquiz' && data.type !== 'challenge') return false;
  if (!Array.isArray(data.questions) || data.questions.length === 0) return false;
  return data.questions.every(q =>
    q.question && q.optionA && q.optionB && q.optionC && q.optionD && q.correctAnswer
  );
};

const LIBRARY_KEY = 'quickQuizLibrary';
const RESULTS_KEY = 'studentQuickQuizResults';

const loadLibrary = () => {
  try { return JSON.parse(localStorage.getItem(LIBRARY_KEY)) || []; } catch { return []; }
};
const saveLibrary = (lib) => localStorage.setItem(LIBRARY_KEY, JSON.stringify(lib));

const loadResults = () => {
  try { return JSON.parse(localStorage.getItem(RESULTS_KEY)) || []; } catch { return []; }
};
const saveResult = (result) => {
  const results = loadResults();
  results.unshift(result);
  localStorage.setItem(RESULTS_KEY, JSON.stringify(results.slice(0, 50)));
};


//  TEACHER BUILDER 
const QuizBuilder = ({ onBack }) => {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Physics');
  const [grade, setGrade] = useState('11');
  const [teacherName, setTeacherName] = useState('');
  const [timerMinutes, setTimerMinutes] = useState(10);
  const [questions, setQuestions] = useState([{
    question: '', optionA: '', optionB: '', optionC: '', optionD: '', correctAnswer: 'A'
  }]);
  const [qrDataUrl, setQrDataUrl] = useState(null);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const addQuestion = () => {
    if (questions.length >= 20) return;
    setQuestions([...questions, { question: '', optionA: '', optionB: '', optionC: '', optionD: '', correctAnswer: 'A' }]);
  };

  const removeQuestion = (idx) => {
    if (questions.length <= 1) return;
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  const updateQuestion = (idx, field, value) => {
    const updated = [...questions];
    updated[idx] = { ...updated[idx], [field]: value };
    setQuestions(updated);
  };

  const moveQuestion = (idx, dir) => {
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= questions.length) return;
    const updated = [...questions];
    [updated[idx], updated[newIdx]] = [updated[newIdx], updated[idx]];
    setQuestions(updated);
  };

  const generateQR = async () => {
    setError(''); setQrDataUrl(null);
    if (!title.trim()) { setError('Please enter a quiz title.'); return; }
    const incomplete = questions.find(q => !q.question.trim() || !q.optionA.trim() || !q.optionB.trim() || !q.optionC.trim() || !q.optionD.trim());
    if (incomplete) { setError('Please fill all fields for every question.'); return; }

    const payload = {
      type: 'quickquiz',
      version: '1.0',
      title: title.trim(),
      subject,
      grade,
      teacher: teacherName.trim() || 'Teacher',
      createdAt: new Date().toISOString().split('T')[0],
      timerSeconds: timerMinutes * 60,
      questions
    };

    const compressed = compressPayload(payload);
    if (!compressed) { setError('Failed to compress quiz data.'); return; }

    try {
      const url = await QRCode.toDataURL(compressed, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 400,
        color: { dark: '#000000', light: '#ffffff' }
      });
      setQrDataUrl(url);

      const lib = loadLibrary();
      lib.unshift({ ...payload, id: Date.now() });
      saveLibrary(lib.slice(0, 20));
      setSavedMsg('Quiz saved to library!');
      setTimeout(() => setSavedMsg(''), 3000);

      window.dispatchEvent(new CustomEvent('quickQuizCreated', { detail: { title: payload.title, questionCount: questions.length } }));
    } catch (err) {
      setError('QR code generation failed. Quiz may have too many questions for QR capacity. Try reducing to 5 or fewer questions.');
    }
  };

  const downloadQR = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.download = `quiz-${title.replace(/\s+/g, '-').toLowerCase()}.png`;
    link.href = qrDataUrl;
    link.click();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <button onClick={onBack} className="btn-icon"><ArrowLeft size={18} /></button>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Create QR Quiz</h3>
      </div>

      {/* QR Generated Preview */}
      {qrDataUrl && (
        <div className="glass-card" style={{ padding: '24px', textAlign: 'center' }}>
          <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--accent-emerald)', margin: '0 0 12px 0' }}>✓ QR Code Generated!</h4>
          <img src={qrDataUrl} alt="Quiz QR Code" style={{ width: '240px', height: '240px', borderRadius: '12px', border: '4px solid var(--card-border)', margin: '0 auto 16px auto', display: 'block' }} />
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>{title} · {questions.length} questions · {timerMinutes} min</p>
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
            <button onClick={downloadQR} className="btn-primary"><Download size={16} /> Download QR</button>
            <button onClick={() => { window.print(); }} className="btn-outline">Print</button>
          </div>
        </div>
      )}

      {/* Quiz Meta */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          <div>
            <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Quiz Title *</label>
            <input type="text" placeholder="e.g. Light Refraction Quiz" value={title} onChange={e => setTitle(e.target.value)} className="input-dark" />
          </div>
          <div>
            <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Subject</label>
            <select value={subject} onChange={e => setSubject(e.target.value)} className="input-dark" style={{ cursor: 'pointer' }}>
              <option>Physics</option><option>Chemistry</option><option>Mathematics</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Class</label>
            <select value={grade} onChange={e => setGrade(e.target.value)} className="input-dark" style={{ cursor: 'pointer' }}>
              <option value="11">Class 11</option><option value="12">Class 12</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Teacher Name</label>
            <input type="text" placeholder="e.g. Mrs. Sharma" value={teacherName} onChange={e => setTeacherName(e.target.value)} className="input-dark" />
          </div>
          <div>
            <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Timer (minutes)</label>
            <input type="number" min="1" max="60" value={timerMinutes} onChange={e => setTimerMinutes(+e.target.value)} className="input-dark" />
          </div>
        </div>
      </div>

      {/* Questions */}
      {questions.map((q, idx) => (
        <div key={idx} className="glass-card" style={{ padding: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-blue)' }}>Question {idx + 1} of {questions.length}</span>
            <div style={{ display: 'flex', gap: '4px' }}>
              <button onClick={() => moveQuestion(idx, -1)} disabled={idx === 0} className="btn-icon" style={{ width: '28px', height: '28px', opacity: idx === 0 ? 0.3 : 1 }}><ChevronUp size={14} /></button>
              <button onClick={() => moveQuestion(idx, 1)} disabled={idx === questions.length - 1} className="btn-icon" style={{ width: '28px', height: '28px', opacity: idx === questions.length - 1 ? 0.3 : 1 }}><ChevronDown size={14} /></button>
              {questions.length > 1 && (
                <button onClick={() => removeQuestion(idx)} className="btn-icon" style={{ width: '28px', height: '28px', color: 'var(--accent-rose)' }}><Trash2 size={14} /></button>
              )}
            </div>
          </div>

          <textarea rows={2} placeholder="Enter question text..." value={q.question} onChange={e => updateQuestion(idx, 'question', e.target.value)} className="input-dark" style={{ resize: 'none', marginBottom: '10px' }} />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {['A', 'B', 'C', 'D'].map(letter => (
              <div key={letter} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <input type="radio" name={`correct-${idx}`} checked={q.correctAnswer === letter} onChange={() => updateQuestion(idx, 'correctAnswer', letter)} style={{ accentColor: 'var(--accent-blue)', width: '16px', height: '16px', flexShrink: 0 }} />
                <input type="text" placeholder={`Option ${letter}`} value={q[`option${letter}`]} onChange={e => updateQuestion(idx, `option${letter}`, e.target.value)} className="input-dark" style={{ padding: '8px 10px', fontSize: '0.8rem' }} />
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Actions */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        {questions.length < 20 && (
          <button onClick={addQuestion} className="btn-outline"><Plus size={16} /> Add Question ({questions.length}/20)</button>
        )}
        <button onClick={generateQR} className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
          <QrCode size={18} /> Generate QR Code
        </button>
      </div>

      {error && <p style={{ fontSize: '0.8rem', color: 'var(--accent-rose)', margin: 0 }}>{error}</p>}
      {savedMsg && <p style={{ fontSize: '0.8rem', color: 'var(--accent-emerald)', margin: 0, display: 'flex', alignItems: 'center', gap: '4px' }}><CheckCircle size={14} /> {savedMsg}</p>}
    </div>
  );
};


// STUDENT SCANNER + QUIZ PLAYER
const QuizScanner = ({ onBack, username }) => {
  const [mode, setMode] = useState('scan');
  const [quizData, setQuizData] = useState(null);
  const [scanError, setScanError] = useState('');
  const [scannerActive, setScannerActive] = useState(false);
  const scannerRef = useRef(null);
  const scannerContainerRef = useRef(null);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [result, setResult] = useState(null);
  const [challengeQrUrl, setChallengeQrUrl] = useState(null);
  const timerRef = useRef(null);

  const startScanner = useCallback(async () => {
    setScanError('');
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const scanner = new Html5Qrcode('qr-reader');
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 280, height: 280 } },
        (decodedText) => {
          const data = decompressPayload(decodedText);
          if (data && validatePayload(data)) {
            try { scanner.stop().catch(() => {}); } catch { /* already stopped */ }
            setScannerActive(false);
            setQuizData(data);
            setMode('preview');
          } else {
            setScanError('Invalid QR Code — not a VigyanSathi quiz.');
          }
        },
        () => {}
      );
      setScannerActive(true);
    } catch (err) {
      setScanError('Camera access denied or unavailable. Please allow camera permission.');
    }
  }, []);

  const stopScanner = useCallback(() => {
    if (scannerRef.current) {
      try {
        scannerRef.current.stop().catch(() => {});
      } catch { /* scanner not running or paused */ }
      scannerRef.current = null;
      setScannerActive(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      stopScanner();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [stopScanner]);

  const startQuiz = () => {
    if (!quizData) return;
    setCurrentIdx(0);
    setAnswers({});
    setTimeLeft(quizData.timerSeconds || 600);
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

  const playAsGame = () => {
    if (!quizData) return;
    storePendingGameQuiz(quizData);
  };

  useEffect(() => {
    if (mode === 'play' && timeLeft === 0 && quizData) {
      finishQuiz();
    }
  }, [timeLeft, mode]);

  const selectAnswer = (letter) => {
    setAnswers({ ...answers, [currentIdx]: letter });
  };

  const finishQuiz = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    let correct = 0;
    const qList = quizData.questions;
    qList.forEach((q, i) => {
      if (answers[i] === q.correctAnswer) correct++;
    });

    const res = {
      score: correct,
      total: qList.length,
      percentage: Math.round((correct / qList.length) * 100),
      quizTitle: quizData.title,
      questionCount: qList.length,
      timestamp: new Date().toISOString(),
      answers,
      questions: qList
    };

    setResult(res);
    setMode('result');
    saveResult(res);

    window.dispatchEvent(new CustomEvent('quickQuizCompleted', { detail: res }));
  };

  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // ---- SCAN MODE ----
  if (mode === 'scan') {
    const handleQRImageUpload = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setScanError('');
      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        const scanner = new Html5Qrcode('qr-reader-upload');
        const result = await scanner.scanFile(file, true);
        const data = decompressPayload(result);
        if (data && validatePayload(data)) {
          setQuizData(data);
          setMode('preview');
        } else {
          setScanError('Invalid QR Code — not a VigyanSathi quiz.');
        }
        try { scanner.clear(); } catch { /* not running */ }
      } catch (err) {
        setScanError('Could not decode QR from this image. Try a clearer photo.');
      }
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button onClick={onBack} className="btn-icon"><ArrowLeft size={18} /></button>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Scan QR Quiz</h3>
        </div>

        <div className="glass-card" style={{ padding: '24px', textAlign: 'center' }}>
          <Camera size={32} color="var(--accent-blue)" style={{ margin: '0 auto 12px auto', display: 'block' }} />
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 20px 0' }}>
            Point your camera at a teacher's QR code or upload a QR image to start the quiz — no internet needed.
          </p>

          <div id="qr-reader" ref={scannerContainerRef} style={{ width: '100%', maxWidth: '360px', margin: '0 auto 16px auto', borderRadius: '16px', overflow: 'hidden', border: '2px solid var(--card-border)' }} />
          <div id="qr-reader-upload" style={{ display: 'none' }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {!scannerActive ? (
              <button onClick={startScanner} className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px' }}>
                <Camera size={18} /> Open Camera Scanner
              </button>
            ) : (
              <button onClick={stopScanner} className="btn-outline" style={{ width: '100%', justifyContent: 'center', padding: '12px' }}>
                <X size={18} /> Stop Scanner
              </button>
            )}

            {/* QR IMAGE UPLOAD */}
            <label className="qr-upload-zone" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
              <input type="file" accept="image/*" onChange={handleQRImageUpload} style={{ display: 'none' }} />
              <Download size={20} color="var(--accent-blue)" />
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>Upload QR Code Image</span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>PNG, JPG, or WEBP</span>
            </label>
          </div>

          {scanError && <p style={{ fontSize: '0.8rem', color: 'var(--accent-rose)', marginTop: '10px' }}>{scanError}</p>}
        </div>

        {/* Past Results */}
        {loadResults().length > 0 && (
          <div className="glass-card" style={{ padding: '20px' }}>
            <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 12px 0' }}>Past QR Quiz Results</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {loadResults().slice(0, 5).map((r, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: '12px', background: 'var(--bg-primary)', border: '1px solid var(--card-border)' }}>
                  <div>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>{r.quizTitle}</span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: '10px' }}>{r.questionCount} Qs</span>
                  </div>
                  <span style={{ fontSize: '0.85rem', fontWeight: 800, color: r.percentage >= 60 ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>{r.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---- PREVIEW MODE ----
  if (mode === 'preview' && quizData) {
    const isChallenge = quizData.type === 'challenge';
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '600px', margin: '0 auto' }}>
        <button onClick={() => { setMode('scan'); setQuizData(null); }} className="btn-icon" style={{ alignSelf: 'flex-start' }}><ArrowLeft size={18} /></button>

        <div className="glass-card" style={{ padding: '32px 24px', textAlign: 'center' }}>
          {isChallenge ? (
            <div style={{ width: '54px', height: '54px', borderRadius: '50%', background: 'rgba(245, 158, 11, 0.15)', border: '1.5px solid var(--accent-amber)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
              <Swords size={24} color="var(--accent-amber)" />
            </div>
          ) : (
            <QrCode size={36} color="var(--accent-blue)" style={{ margin: '0 auto 12px auto', display: 'block' }} />
          )}

          <h3 style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>
            {isChallenge ? `Challenge from ${quizData.challenger || 'a Friend'}!` : (quizData.title || 'QR Science Quiz')}
          </h3>

          {isChallenge ? (
            <div style={{ padding: '12px 16px', background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '14px', margin: '16px 0 24px 0' }}>
              <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--accent-amber)', margin: 0 }}>
                ⚡ {quizData.challenger || 'Your friend'} scored {quizData.challengerPercentage || 0}% ({quizData.challengerScore || 0}/{quizData.challengerTotal || quizData.questions.length}) on this quiz!
              </p>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>Can you beat their score?</p>
            </div>
          ) : (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 20px 0' }}>
              {quizData.subject || 'Science'} · Class {quizData.grade || '11/12'} · by {quizData.teacher || 'Teacher'}
            </p>
          )}

          <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', margin: '0 0 24px 0' }}>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--text-primary)' }}>{quizData.questions.length}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Questions</div>
            </div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--text-primary)' }}>{Math.floor((quizData.timerSeconds || 600) / 60)} min</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Timer</div>
            </div>
          </div>

          <button onClick={startQuiz} className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '14px', fontSize: '0.95rem' }}>
            <Play size={18} /> {isChallenge ? 'Accept Challenge & Start' : 'Start Quiz'}
          </button>

          <button onClick={playAsGame} style={{ marginTop: '12px', width: '100%', justifyContent: 'center', padding: '14px', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px', background: 'none', border: '1.5px solid var(--accent-emerald)', color: 'var(--accent-emerald)', borderRadius: '12px', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>
            <Swords size={18} /> Play as a Game
          </button>
          <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: '8px 0 0 0' }}>
            Play this same quiz inside a 3D game — works fully offline.
          </p>
        </div>
      </div>
    );
  }

  
  if (mode === 'play' && quizData) {
    const q = quizData.questions[currentIdx];
    const isLast = currentIdx === quizData.questions.length - 1;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '640px', margin: '0 auto' }}>
        {/* Timer + Progress */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Q{currentIdx + 1} of {quizData.questions.length}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: timeLeft < 60 ? 'var(--accent-rose)' : 'var(--accent-amber)', fontWeight: 800, fontSize: '0.9rem' }}>
            <Timer size={16} /> {formatTime(timeLeft)}
          </div>
        </div>

        <div style={{ width: '100%', height: '4px', background: 'var(--card-border)', borderRadius: '2px', overflow: 'hidden' }}>
          <div style={{ width: `${((currentIdx + 1) / quizData.questions.length) * 100}%`, height: '100%', background: 'var(--accent-blue)', transition: 'width 0.3s' }} />
        </div>

        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 20px 0', lineHeight: 1.5 }}>{q.question}</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {['A', 'B', 'C', 'D'].map(letter => {
              const sel = answers[currentIdx] === letter;
              return (
                <button key={letter} onClick={() => selectAnswer(letter)} style={{
                  width: '100%', textAlign: 'left', padding: '14px 16px', borderRadius: '12px', fontSize: '0.875rem',
                  fontWeight: sel ? 700 : 400, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
                  border: sel ? '1px solid var(--accent-blue)' : '1px solid var(--card-border)',
                  background: sel ? 'rgba(37, 99, 235, 0.12)' : 'var(--bg-primary)',
                  color: sel ? 'var(--accent-blue)' : 'var(--text-primary)',
                }}>
                  <span style={{ fontWeight: 700, marginRight: '8px' }}>{letter}.</span> {q[`option${letter}`]}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <button disabled={currentIdx === 0} onClick={() => setCurrentIdx(currentIdx - 1)} className="btn-outline" style={{ opacity: currentIdx === 0 ? 0.3 : 1 }}>Previous</button>
          <button disabled={!answers[currentIdx]} onClick={() => isLast ? finishQuiz() : setCurrentIdx(currentIdx + 1)} className="btn-primary" style={{ opacity: !answers[currentIdx] ? 0.3 : 1 }}>
            {isLast ? 'Submit Quiz' : 'Next'} <ChevronRight size={16} />
          </button>
        </div>
      </div>
    );
  }

  //RESULT MODE
  if (mode === 'result' && result) {
    const isChallenge = quizData?.type === 'challenge';
    const challengerName = quizData?.challenger || 'Challenger';
    const challengerPct = quizData?.challengerPercentage || 0;
    const userPct = result.percentage;
    const userWon = userPct > challengerPct;
    const isTie = userPct === challengerPct;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '640px', margin: '0 auto' }}>
        <div className="glass-card" style={{ textAlign: 'center', padding: '32px 24px' }}>
          <div style={{ width: '140px', height: '140px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto' }}>
            <Lottie animationData={duckWinData} loop={true} style={{ width: '140px', height: '140px' }} />
          </div>
          {isChallenge ? (
            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 900, color: userWon ? 'var(--accent-emerald)' : isTie ? 'var(--accent-amber)' : 'var(--accent-rose)', margin: '0 0 6px 0' }}>
                {userWon ? `Victory! You Beat ${challengerName}!` : isTie ? `It's a Tie with ${challengerName}!` : `${challengerName} Won the Challenge!`}
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
                Challenge comparison result
              </p>
            </div>
          ) : (
            <>
              <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>Quiz Completed!</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 20px 0' }}>{result.quizTitle}</p>
            </>
          )}

          {/* Side-by-Side Challenge Comparison Cards */}
          {isChallenge ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', margin: '20px 0 24px 0' }}>
              <div style={{ padding: '16px', borderRadius: '16px', background: 'var(--glass-inner-bg)', border: `1.5px solid ${!userWon && !isTie ? 'var(--accent-amber)' : 'var(--glass-border)'}` }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>{challengerName}</span>
                <div style={{ fontSize: '2.2rem', fontWeight: 900, color: 'var(--text-primary)', marginTop: '4px' }}>{challengerPct}%</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{quizData?.challengerScore || 0}/{quizData?.challengerTotal || result.total} Qs</div>
              </div>

              <div style={{ padding: '16px', borderRadius: '16px', background: 'var(--glass-inner-bg)', border: `1.5px solid ${userWon ? 'var(--accent-emerald)' : 'var(--glass-border)'}` }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>You ({username || 'Student'})</span>
                <div style={{ fontSize: '2.2rem', fontWeight: 900, color: userWon ? 'var(--accent-emerald)' : 'var(--text-primary)', marginTop: '4px' }}>{userPct}%</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{result.score}/{result.total} Qs</div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '32px', margin: '0 0 24px 0' }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Score</div>
                <div style={{ fontSize: '2.5rem', fontWeight: 900, color: result.percentage >= 60 ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>{result.percentage}%</div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Correct</div>
                <div style={{ fontSize: '2.5rem', fontWeight: 900, color: 'var(--text-primary)' }}>{result.score}/{result.total}</div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => { setMode('scan'); setQuizData(null); setResult(null); }} className="btn-outline">Scan Another</button>
            <button onClick={startQuiz} className="btn-outline">Retake</button>
            <button onClick={async () => {
              if (!result || !quizData) return;
              const challengePayload = {
                type: 'challenge',
                version: '1.0',
                challenger: username || 'Student',
                challengerScore: result.score,
                challengerTotal: result.total,
                challengerPercentage: result.percentage,
                questions: result.questions
              };
              const compressed = compressPayload(challengePayload);
              if (compressed) {
                const url = await QRCode.toDataURL(compressed, { width: 400, margin: 2, color: { dark: '#000000', light: '#ffffff' } });
                setChallengeQrUrl(url);
              }
            }} className="btn-primary" style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', border: 'none' }}>
              <Swords size={16} /> Challenge a Friend
            </button>
          </div>
        </div>

        {/* Challenge QR Modal */}
        {challengeQrUrl && (
          <div className="modal-backdrop" style={{ zIndex: 3000 }}>
            <div className="glass-card" style={{ maxWidth: '440px', padding: '32px 24px', textAlign: 'center', margin: '0 16px', position: 'relative' }}>
              <button onClick={() => setChallengeQrUrl(null)} className="btn-icon" style={{ position: 'absolute', top: '16px', right: '16px' }}>
                <X size={16} />
              </button>
              <div style={{ width: '54px', height: '54px', borderRadius: '50%', background: 'rgba(245, 158, 11, 0.15)', border: '1.5px solid var(--accent-amber)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
                <Swords size={24} color="var(--accent-amber)" />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>Challenge a Friend!</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 16px 0' }}>
                Have your friend scan this QR code to attempt the exact same quiz and compare scores live!
              </p>

              <img src={challengeQrUrl} alt="Challenge QR Code" style={{ width: '240px', height: '240px', borderRadius: '16px', border: '4px solid var(--card-border)', margin: '0 auto 16px auto', display: 'block' }} />

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                <a href={challengeQrUrl} download={`challenge-${username || 'student'}.png`} className="btn-primary" style={{ textDecoration: 'none' }}>
                  <Download size={16} /> Download Challenge QR
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Answer Review */}
        <div className="glass-card" style={{ padding: '20px' }}>
          <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 12px 0' }}>Answer Review</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {result.questions.map((q, i) => {
              const studentAns = result.answers[i];
              const isCorrect = studentAns === q.correctAnswer;
              return (
                <div key={i} style={{ padding: '12px', background: 'var(--bg-primary)', border: `1px solid ${isCorrect ? 'rgba(5, 150, 105, 0.3)' : 'rgba(220, 38, 38, 0.3)'}`, borderRadius: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    {isCorrect ? <CheckCircle size={14} color="var(--accent-emerald)" /> : <XCircle size={14} color="var(--accent-rose)" />}
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>Q{i + 1}: {q.question}</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    Your answer: <span style={{ color: isCorrect ? 'var(--accent-emerald)' : 'var(--accent-rose)', fontWeight: 700 }}>{studentAns || '—'}</span>
                    {!isCorrect && <span> · Correct: <span style={{ color: 'var(--accent-emerald)', fontWeight: 700 }}>{q.correctAnswer}</span></span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return null;
};


// main quiz component
const QuickQuiz = ({ mode = 'student', username = 'Explorer' }) => {
  if (mode === 'teacher') {
    return <QuizBuilder onBack={() => {}} />;
  }
  return <QuizScanner onBack={() => {}} username={username} />;
};

export { QuizBuilder, QuizScanner, compressPayload };
export default QuickQuiz;
