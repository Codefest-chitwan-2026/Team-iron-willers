import React, { useState, useEffect, useCallback } from 'react';
import { ArrowRight, KeyRound, LogOut } from 'lucide-react';
import OfflineQR from './screens/OfflineQR';
import OfflineModePage from './screens/OfflineModePage';
import Games from './screens/Games';
import LottieRaw from 'lottie-react';
import duckHelloAnimation from './lottie/duck-hello.json';
const Lottie = LottieRaw.default || LottieRaw;
const duckHelloData = duckHelloAnimation.default || duckHelloAnimation;
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import FloatingNavbar from './components/FloatingNavbar';
import Home from './screens/Home';
import Landing from './landing';
import Quiz from './screens/Quiz';
import Simulation from './simulations';
import Profile from './screens/Profile';
import Admin from './screens/Admin';
import LiveHub from './screens/LiveHub';
import Resources from './screens/Resources';
import { API_BASE, getToken, getUser, setSession, clearSession, authFetch } from './lib/api';
import { getPendingGameQuiz, clearPendingGameQuiz, PLAY_AS_GAME_EVENT } from './lib/gameQuizBridge';

const LOCAL_MOCK_QUESTIONS = [
  {
    id: 1,
    question: "What is the SI unit of Force?",
    options: ["Newton", "Pascal", "Joule", "Watt"],
    correct: 0
  },
  {
    id: 2,
    question: "Light travels fastest in which medium?",
    options: ["Water", "Glass", "Vacuum", "Diamond"],
    correct: 2
  },
  {
    id: 3,
    question: "What is the acceleration due to gravity on Earth?",
    options: ["8.8 m/s²", "9.8 m/s²", "10.8 m/s²", "12.0 m/s²"],
    correct: 1
  },
  {
    id: 4,
    question: "Which law of motion states that for every action there is an equal and opposite reaction?",
    options: ["Newton's First Law", "Newton's Second Law", "Newton's Third Law", "Law of Gravitation"],
    correct: 2
  }
];

function App() {
  const [activeTab, setActiveTab] = useState(() => {
    const path = window.location.pathname;
    if (path === '/admin') return 'admin';
    if (path === '/landing') return 'landing';
    if (path === '/game') return 'game';
    return 'home';
  });

  const [username, setUsernameState] = useState(() => {
    const storedUser = getUser();
    if (storedUser?.name) return storedUser.name;
    return localStorage.getItem('vigyansathi_username') || '';
  });

  const [nameInput, setNameInput] = useState('');

  // Auth (JWT) state
  const [loginId, setLoginId] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [pendingUser, setPendingUser] = useState(null); // user awaiting password change
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passError, setPassError] = useState('');
  const [passLoading, setPassLoading] = useState(false);
  const [showOfflineName, setShowOfflineName] = useState(false);

  // Default to LIGHT mode
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('vigyansathi_theme') || 'light';
  });

  const [questions, setQuestions] = useState([]);
  const [scores, setScores] = useState([]);
  const [apiOnline, setApiOnline] = useState(false);
  const [apiChecked, setApiChecked] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [pendingGameQuiz, setPendingGameQuiz] = useState(getPendingGameQuiz);

  // Online/Offline detection
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // User explicitly chose offline mode (even if device/backend is online)
  const [forceOffline, setForceOffline] = useState(() => localStorage.getItem('vigyansathi_offline') === '1');

  // True when device has no network, backend unreachable, OR user chose offline mode
  const isOfflineMode = forceOffline || !isOnline || (apiChecked && !apiOnline);

  // Tabs that still work when offline
  const OFFLINE_TABS = ['home', 'simulation', 'qr', 'game'];

  const enterOfflineMode = () => {
    setForceOffline(true);
    localStorage.setItem('vigyansathi_offline', '1');
  };

  const exitOfflineMode = () => {
    setForceOffline(false);
    localStorage.removeItem('vigyansathi_offline');
    // Require a real Student ID + password login before online features are exposed
    clearSession();
    setUsername('');
    setPendingUser(null);
    setLoginId('');
    setLoginPass('');
    setAuthError('');
    setShowOfflineName(false);
    fetchData();
  };

  // Broadcast notifications & red dot badge
  const [broadcasts, setBroadcasts] = useState([]);
  const [broadcastNotif, setBroadcastNotif] = useState(null);
  const [hasLiveNotification, setHasLiveNotification] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('vigyansathi_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const setUsername = (name) => {
    localStorage.setItem('vigyansathi_username', name);
    setUsernameState(name);
  };

  const handleNameSubmit = (e) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    enterOfflineMode();
    setUsername(nameInput.trim());
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginId.trim() || !loginPass) {
      setAuthError('Please enter your Student ID and password.');
      return;
    }
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ student_id: loginId.trim(), password: loginPass })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || 'Login failed. Please check your credentials.');
        setAuthLoading(false);
        return;
      }
      setSession(data.token, data.user);
      if (data.user.must_change_password) {
        setPendingUser(data.user);
      } else {
        setUsername(data.user.name || data.user.student_id);
        setLoginId('');
        setLoginPass('');
      }
    } catch (err) {
      // Backend offline — fall back to local name entry so the app still works
      setAuthError('Backend offline. You can continue in offline mode with your name below.');
      enterOfflineMode();
      setUsername('local_user');
    }
    setAuthLoading(false);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPass.length < 4) {
      setPassError('Password must be at least 4 characters.');
      return;
    }
    if (newPass !== confirmPass) {
      setPassError('Passwords do not match.');
      return;
    }
    setPassLoading(true);
    setPassError('');
    try {
      const res = await authFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ new_password: newPass })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPassError(data.error || 'Failed to update password.');
        setPassLoading(false);
        return;
      }
      const user = getUser();
      if (user) setSession(getToken(), { ...user, must_change_password: false });
      setUsername(user?.name || pendingUser?.name || loginId.trim());
      setPendingUser(null);
      setNewPass('');
      setConfirmPass('');
      setLoginId('');
      setLoginPass('');
    } catch (err) {
      setPassError('Network error while updating password.');
    }
    setPassLoading(false);
  };

  const handleLogout = () => {
    clearSession();
    exitOfflineMode();
    setUsername('');
    setPendingUser(null);
    setNewPass('');
    setConfirmPass('');
    setLoginId('');
    setLoginPass('');
  };

  const fetchData = async () => {
    try {
      const qRes = await fetch(`${API_BASE}/api/questions`);
      if (!qRes.ok) throw new Error('API down');
      const qData = await qRes.json();
      
      const sRes = await fetch(`${API_BASE}/api/scores`);
      const sData = await sRes.json();

      setQuestions(qData);
      setScores(sData);
      setApiOnline(true);
    } catch (err) {
      console.warn('Backend API offline. Running in standalone local mode.');
      setApiOnline(false);

      const localQ = localStorage.getItem('vigyansathi_questions');
      if (localQ) {
        setQuestions(JSON.parse(localQ));
      } else {
        setQuestions(LOCAL_MOCK_QUESTIONS);
        localStorage.setItem('vigyansathi_questions', JSON.stringify(LOCAL_MOCK_QUESTIONS));
      }

      const localS = localStorage.getItem('vigyansathi_scores');
      if (localS) {
        setScores(JSON.parse(localS));
      } else {
        setScores([]);
      }
    } finally {
      setApiChecked(true);
    }
  };

  // Fetch broadcasts when online
  const fetchBroadcasts = useCallback(async () => {
    if (!isOnline) return;
    try {
      const res = await fetch(`${API_BASE}/api/broadcast`);
      if (res.ok) {
        const data = await res.json();
        if (data.length > 0 && broadcasts.length > 0 && data[0].id !== broadcasts[0]?.id) {
          setBroadcastNotif(data[0]);
          setHasLiveNotification(true);
          setTimeout(() => setBroadcastNotif(null), 8000);
        }
        setBroadcasts(data);
      }
    } catch (err) {
      // silent
    }
  }, [isOnline, broadcasts]);

  useEffect(() => {
    fetchData();
  }, []);

  // Poll broadcasts every 10 seconds when online
  useEffect(() => {
    if (isOnline) {
      fetchBroadcasts();
      const poll = setInterval(fetchBroadcasts, 10000);
      return () => clearInterval(poll);
    }
  }, [isOnline]);

  // "Play as a Game" launched from the QR quiz scanner -> load quiz into Games
  useEffect(() => {
    const handler = (e) => {
      if (e.detail) setPendingGameQuiz(e.detail);
      setActiveTab('game');
      window.history.pushState({}, '', '/game');
    };
    window.addEventListener(PLAY_AS_GAME_EVENT, handler);
    return () => window.removeEventListener(PLAY_AS_GAME_EVENT, handler);
  }, []);

  const changeTab = (tab) => {
    if (isOfflineMode && !OFFLINE_TABS.includes(tab)) {
      setActiveTab('home');
      window.history.pushState({}, '', '/');
      return;
    }
    setActiveTab(tab);
    if (tab === 'live') {
      setHasLiveNotification(false);
    }
    if (tab === 'admin') {
      window.history.pushState({}, '', '/admin');
    } else if (tab === 'landing') {
      window.history.pushState({}, '', '/landing');
    } else if (tab === 'game') {
      window.history.pushState({}, '', '/game');
    } else {
      window.history.pushState({}, '', '/');
    }
  };

  const handleAddQuestion = async (newQ) => {
    if (apiOnline) {
      try {
        const adminToken = localStorage.getItem('vigyansathi_admin_token');
        const res = await fetch(`${API_BASE}/api/questions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}) },
          body: JSON.stringify(newQ)
        });
        if (res.ok) {
          fetchData();
          return;
        }
      } catch (err) {
        console.error('Failed to add question to API:', err);
      }
    }

    const updatedQs = [...questions, { ...newQ, id: Date.now() }];
    setQuestions(updatedQs);
    localStorage.setItem('vigyansathi_questions', JSON.stringify(updatedQs));
  };

  const handleDeleteQuestion = async (id) => {
    if (apiOnline) {
      try {
        const adminToken = localStorage.getItem('vigyansathi_admin_token');
        const res = await fetch(`${API_BASE}/api/questions/${id}`, {
          method: 'DELETE',
          headers: { ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}) }
        });
        if (res.ok) {
          fetchData();
          return;
        }
      } catch (err) {
        console.error('Failed to delete question from API:', err);
      }
    }

    const updatedQs = questions.filter(q => q.id !== id);
    setQuestions(updatedQs);
    localStorage.setItem('vigyansathi_questions', JSON.stringify(updatedQs));
  };

  const handleAddScore = async (studentName, scoreVal, dateStr) => {
    const scoreItem = { student: studentName, score: scoreVal, date: dateStr };
    
    if (apiOnline) {
      try {
        const res = await authFetch(`/api/scores`, {
          method: 'POST',
          body: JSON.stringify(scoreItem)
        });
        if (res.ok) {
          fetchData();
          return;
        }
      } catch (err) {
        console.error('Failed to log score to API:', err);
      }
    }

    const updatedScores = [{ ...scoreItem, id: Date.now() }, ...scores];
    setScores(updatedScores);
    localStorage.setItem('vigyansathi_scores', JSON.stringify(updatedScores));
  };

  const repairAndParseJSON = (str) => {
    if (!str || typeof str !== 'string') throw new Error('Empty AI response');
    let cleaned = str.replace(/```json/gi, '').replace(/```/gi, '').trim();
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');
    if (firstBracket !== -1 && lastBracket > firstBracket) {
      cleaned = cleaned.substring(firstBracket, lastBracket + 1);
    }
    cleaned = cleaned.replace(/,\s*([\]\}])/g, '$1');

    try {
      return JSON.parse(cleaned);
    } catch (e1) {
      const objMatches = cleaned.match(/\{[^{}]*?"question"[^{}]*?\}/gs);
      if (objMatches && objMatches.length > 0) {
        const parsedObjs = [];
        for (const objStr of objMatches) {
          try {
            const sanitized = objStr.replace(/,\s*([\]\}])/g, '$1');
            const item = JSON.parse(sanitized);
            if (item.question && Array.isArray(item.options)) {
              parsedObjs.push(item);
            }
          } catch (e2) {}
        }
        if (parsedObjs.length > 0) return parsedObjs;
      }
      throw new Error('AI generated response could not be parsed as valid JSON questions. Please try again.');
    }
  };

  const handleGenerateAI = async ({ subject, classLevel, topic, count, onProgress }) => {
    const requestedCount = count || 5;
    const promptText = `Nepal Class ${classLevel || '11'} ${subject || 'Physics'} CDC syllabus. Topic: ${topic || 'General Science'}. Generate EXACTLY ${requestedCount} multiple choice questions. Return ONLY a valid JSON array of objects with keys: "question" (string), "options" (array of 4 strings), and "correct" (integer 0-3).`;

    if (onProgress) onProgress(`Generating ${requestedCount} questions via Cloudflare Workers AI...`);

    const res = await fetch(`${API_BASE}/api/ai/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: promptText, count: requestedCount, subject, classLevel, topic })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error || errData?.message || `AI Generation Error: ${res.status}`);
    }

    const data = await res.json();
    const rawResponse = data.response || data.result || '';

    const parsedQuestions = repairAndParseJSON(rawResponse);

    if (!Array.isArray(parsedQuestions) || parsedQuestions.length === 0) {
      throw new Error('Invalid format returned by AI generator');
    }

    const validQuestions = parsedQuestions
      .filter(q => q && q.question && Array.isArray(q.options) && q.options.length === 4)
      .map(q => ({
        question: q.question,
        options: q.options,
        correct: typeof q.correct === 'number' ? q.correct : 0
      }));

    if (validQuestions.length === 0) {
      throw new Error('No valid MCQ questions parsed from AI output.');
    }

    return validQuestions;
  };

  return (
    <div className="app-container">
      {/* BROADCAST NOTIFICATION TOAST */}
      {broadcastNotif && (
        <div className="broadcast-toast" onClick={() => { setBroadcastNotif(null); changeTab('live'); }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.1rem' }}>📢</span>
            <div>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--accent-amber)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>New Broadcast</div>
              <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', margin: '2px 0 0 0', lineHeight: 1.3 }}>{broadcastNotif.message}</p>
            </div>
          </div>
        </div>
      )}

      {/* FIRST-VISIT AUTH GATE: Student ID + Password (duck onboarding) */}
      {!username && activeTab !== 'landing' && (
        <div className="modal-backdrop" style={{ zIndex: 3000 }}>
          <div className="glass-card" style={{ maxWidth: '440px', padding: '32px 32px 40px 32px', textAlign: 'center', margin: '0 16px', borderRadius: '24px', boxShadow: 'var(--glass-shadow)', border: '1px solid var(--glass-border)' }}>
            <div style={{
              width: '120px', height: '120px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 12px auto'
            }}>
              <Lottie animationData={duckHelloData} loop={true} style={{ width: '120px', height: '120px' }} />
            </div>

            {pendingUser ? (
              <>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 10px 0', letterSpacing: '-0.02em' }}>
                  Set Your New Password
                </h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0 0 24px 0', lineHeight: 1.5 }}>
                  You're signed in as <strong style={{ color: 'var(--accent-blue)' }}>{pendingUser.name}</strong>. Please create a new password to continue.
                </p>

                <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'left' }}>
                  <div>
                    <label style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '6px', letterSpacing: '0.04em' }}>New Password</label>
                    <input
                      type="password"
                      placeholder="At least 4 characters"
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      className="input-dark"
                      style={{ padding: '12px 16px', fontSize: '0.95rem' }}
                      autoFocus
                      required
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '6px', letterSpacing: '0.04em' }}>Confirm New Password</label>
                    <input
                      type="password"
                      placeholder="Re-enter new password"
                      value={confirmPass}
                      onChange={(e) => setConfirmPass(e.target.value)}
                      className="input-dark"
                      style={{ padding: '12px 16px', fontSize: '0.95rem' }}
                      required
                    />
                  </div>

                  {passError && <p style={{ fontSize: '0.8rem', color: 'var(--accent-rose)', margin: 0, textAlign: 'center' }}>{passError}</p>}

                  <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '14px', marginTop: '4px', fontSize: '0.95rem', borderRadius: '14px' }}>
                    {passLoading ? 'Updating...' : <><KeyRound size={16} /> Set Password & Continue</>}
                  </button>
                </form>
              </>
            ) : showOfflineName ? (
              <>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 10px 0', letterSpacing: '-0.02em' }}>
                  Welcome to VigyanSathi!
                </h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0 0 24px 0', lineHeight: 1.5 }}>
                  Offline mode: enter your name to continue. (Your teacher's Student ID + password is required online.)
                </p>

                <form onSubmit={handleNameSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'left' }}>
                  <div>
                    <label style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '6px', letterSpacing: '0.04em' }}>Your Student Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Hemanta"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="input-dark"
                      style={{ padding: '12px 16px', fontSize: '0.95rem' }}
                      autoFocus
                      required
                    />
                  </div>

                  <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '14px', marginTop: '4px', fontSize: '0.95rem', borderRadius: '14px' }}>
                    Start Exploring Labs <ArrowRight size={18} />
                  </button>

                  <button type="button" onClick={() => setShowOfflineName(false)} style={{ background: 'none', border: 'none', color: 'var(--accent-blue)', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                    ← Back to Student ID login
                  </button>
                </form>
              </>
            ) : (
              <>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 10px 0', letterSpacing: '-0.02em' }}>
                  Welcome to VigyanSathi!
                </h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0 0 24px 0', lineHeight: 1.5 }}>
                  Sign in with the <strong style={{ color: 'var(--accent-blue)' }}>Student ID</strong> and <strong style={{ color: 'var(--accent-blue)' }}>password</strong> issued by your teacher.
                </p>

                <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'left' }}>
                  <div>
                    <label style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '6px', letterSpacing: '0.04em' }}>Student ID</label>
                    <input
                      type="text"
                      placeholder="e.g. STU0001"
                      value={loginId}
                      onChange={(e) => setLoginId(e.target.value)}
                      className="input-dark"
                      style={{ padding: '12px 16px', fontSize: '0.95rem' }}
                      autoFocus
                      required
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '6px', letterSpacing: '0.04em' }}>Password</label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={loginPass}
                      onChange={(e) => setLoginPass(e.target.value)}
                      className="input-dark"
                      style={{ padding: '12px 16px', fontSize: '0.95rem' }}
                      required
                    />
                  </div>

                  {authError && <p style={{ fontSize: '0.8rem', color: 'var(--accent-rose)', margin: 0, textAlign: 'center' }}>{authError}</p>}

                  <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '14px', marginTop: '4px', fontSize: '0.95rem', borderRadius: '14px' }}>
                    {authLoading ? 'Signing in...' : <>Sign In & Explore Labs <ArrowRight size={18} /></>}
                  </button>
                </form>

                <div style={{ marginTop: '18px', paddingTop: '16px', borderTop: '1px solid var(--glass-border)' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Offline mode? </span>
                  <button onClick={() => { setAuthError(''); setShowOfflineName(true); }} style={{ background: 'none', border: 'none', color: 'var(--accent-blue)', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                    Use your name instead
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={changeTab} 
        username={username || 'Student'}
        scores={scores}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        offlineMode={isOfflineMode}
      />

      <div className="main-wrapper">
        {activeTab !== 'landing' && (
          <Header 
            username={username || 'Student'} 
            searchQuery={searchQuery}
            onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
            onSearchChange={(q) => {
              setSearchQuery(q);
              if (activeTab !== 'simulation') changeTab('simulation');
            }}
            theme={theme}
            onToggleTheme={toggleTheme}
            isOnline={!isOfflineMode}
          />
        )}

        <main className="main-content">
          {isOfflineMode && activeTab === 'home' && (
            <OfflineModePage setActiveTab={changeTab} onExit={exitOfflineMode} />
          )}

          {activeTab === 'home' && !isOfflineMode && (
            <Home 
              setActiveTab={changeTab} 
              username={username || 'Student'} 
              scores={scores} 
              questions={questions}
            />
          )}

          {activeTab === 'landing' && !isOfflineMode && (
            <Landing setActiveTab={changeTab} theme={theme} onToggleTheme={toggleTheme} />
          )}

          {activeTab === 'quiz' && !isOfflineMode && (
            <Quiz 
              questions={questions}
              scores={scores}
              onAddQuestion={handleAddQuestion}
              onDeleteQuestion={handleDeleteQuestion}
              onAddScore={handleAddScore}
              username={username || 'Student'}
              onGenerateAI={handleGenerateAI}
            />
          )}

          {activeTab === 'qr' && (
            <OfflineQR username={username || 'Student'} offline={isOfflineMode} />
          )}

          {activeTab === 'game' && (
            <Games
              username={username || 'Student'}
              offline={isOfflineMode}
              initialQuestions={pendingGameQuiz?.questions}
              initialMeta={pendingGameQuiz?.meta}
              onClearExternal={() => {
                setPendingGameQuiz(null);
                clearPendingGameQuiz();
              }}
            />
          )}

          {activeTab === 'resources' && !isOfflineMode && (
            <Resources isOnline={isOnline} />
          )}

          {activeTab === 'simulation' && (
            <Simulation searchQuery={searchQuery} />
          )}

          {activeTab === 'live' && !isOfflineMode && (
            <LiveHub
              username={username || 'Student'}
              isOnline={isOnline}
              broadcasts={broadcasts}
            />
          )}

          {activeTab === 'profile' && !isOfflineMode && (
            <Profile 
              username={username || 'Student'} 
              setUsername={setUsername}
              scores={scores}
              onLogout={handleLogout}
            />
          )}

          {activeTab === 'admin' && !isOfflineMode && (
            <Admin 
              questions={questions}
              scores={scores}
              onAddQuestion={handleAddQuestion}
              onDeleteQuestion={handleDeleteQuestion}
              onGenerateAI={handleGenerateAI}
              isOnline={isOnline}
            />
          )}
        </main>
      </div>

      <FloatingNavbar activeTab={activeTab} setActiveTab={changeTab} hasLiveNotification={hasLiveNotification} offlineMode={isOfflineMode} />
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("VigyanSathi App Error:", error, errorInfo);
  }

  handleReset = () => {
    try {
      localStorage.removeItem('vigyansathi_questions');
      localStorage.removeItem('vigyansathi_scores');
    } catch (e) {}
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '24px', textAlign: 'center', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '12px' }}>VigyanSathi Laboratory</h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '20px', maxWidth: '420px', lineHeight: 1.5 }}>
            Application state encountered a temporary issue. Click below to recover and refresh the app.
          </p>
          <button onClick={this.handleReset} className="btn-primary" style={{ padding: '12px 24px' }}>
            Reload & Recover Dashboard
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function Root() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
