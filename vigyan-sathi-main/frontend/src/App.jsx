import React, { useState, useEffect, useCallback } from 'react';
import { User, Sparkles, ArrowRight } from 'lucide-react';
import LottieRaw from 'lottie-react';
import duckHelloAnimation from '../public/lottie/duck-hello.json';
const Lottie = LottieRaw.default || LottieRaw;
const duckHelloData = duckHelloAnimation.default || duckHelloAnimation;
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import FloatingNavbar from './components/FloatingNavbar';
import Home from './screens/Home';
import Landing from './screens/Landing';
import Quiz from './screens/Quiz';
import Simulation from './simulations';
import Profile from './screens/Profile';
import Admin from './screens/Admin';
import LiveHub from './screens/LiveHub';
import Resources from './screens/Resources';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';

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
    return 'home';
  });

  const [username, setUsernameState] = useState(() => {
    return localStorage.getItem('vigyansathi_username') || '';
  });

  const [nameInput, setNameInput] = useState('');

       // Default to LIGHT mode

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('vigyansathi_theme') || 'light';
  });

  const [questions, setQuestions] = useState([]);
  const [scores, setScores] = useState([]);
  const [apiOnline, setApiOnline] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

     // Online/Offline detection

  const [isOnline, setIsOnline] = useState(navigator.onLine);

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
    setUsername(nameInput.trim());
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
    }
  };
 
    // fetch broadcasts when online
   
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
      // nothing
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

  const changeTab = (tab) => {
    setActiveTab(tab);
    if (tab === 'live') {
      setHasLiveNotification(false);
    }
    if (tab === 'admin') {
      window.history.pushState({}, '', '/admin');
    } else if (tab === 'landing') {
      window.history.pushState({}, '', '/landing');
    } else {
      window.history.pushState({}, '', '/');
    }
  };

  const handleAddQuestion = async (newQ) => {
    if (apiOnline) {
      try {
        const res = await fetch(`${API_BASE}/api/questions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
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
        const res = await fetch(`${API_BASE}/api/questions/${id}`, {
          method: 'DELETE'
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
        const res = await fetch(`${API_BASE}/api/scores`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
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

      {!username && (
        <div className="modal-backdrop" style={{ zIndex: 3000 }}>
          <div className="glass-card" style={{ maxWidth: '440px', padding: '32px 32px 40px 32px', textAlign: 'center', margin: '0 16px', borderRadius: '24px', boxShadow: 'var(--glass-shadow)', border: '1px solid var(--glass-border)' }}>
            <div style={{
              width: '120px', height: '120px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 12px auto'
            }}>
              <Lottie animationData={duckHelloData} loop={true} style={{ width: '120px', height: '120px' }} />
            </div>

            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 10px 0', letterSpacing: '-0.02em' }}>
              Welcome to VigyanSathi!
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0 0 24px 0', lineHeight: 1.5 }}>
              Enter your name to personalize your science laboratory, 3D simulations, and quiz leaderboards.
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
            </form>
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
      />

      <div className="main-wrapper">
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
          isOnline={isOnline}
        />

        <main className="main-content">
          {activeTab === 'home' && (
            <Home 
              setActiveTab={changeTab} 
              username={username || 'Student'} 
              scores={scores} 
              questions={questions}
            />
          )}

          {activeTab === 'landing' && (
            <Landing setActiveTab={changeTab} />
          )}

          {activeTab === 'quiz' && (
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

          {activeTab === 'resources' && (
            <Resources isOnline={isOnline} />
          )}

          {activeTab === 'simulation' && (
            <Simulation searchQuery={searchQuery} />
          )}

          {activeTab === 'live' && (
            <LiveHub
              username={username || 'Student'}
              isOnline={isOnline}
              broadcasts={broadcasts}
            />
          )}

          {activeTab === 'profile' && (
            <Profile 
              username={username || 'Student'} 
              setUsername={setUsername}
              scores={scores}
            />
          )}

          {activeTab === 'admin' && (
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

      <FloatingNavbar activeTab={activeTab} setActiveTab={changeTab} hasLiveNotification={hasLiveNotification} />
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
