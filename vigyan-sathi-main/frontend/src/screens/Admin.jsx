import React, { useState, useEffect } from 'react';
import { Plus, Trash2, ShieldCheck, Database, Award, Sparkles, Loader, CheckCircle, Lock, LogOut, Settings, QrCode, Key, Eye, EyeOff, Megaphone, Trophy, Send, BarChart3, Medal, ChevronDown, ChevronUp, FolderOpen, BookOpen, FileText, Video, ExternalLink, MessageSquare, RotateCcw, Users, Download, FileSpreadsheet, FileText as FileDoc } from 'lucide-react';
import { QuizBuilder } from './QuickQuiz';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import { API_BASE } from '../lib/api';

const RESOURCE_CATEGORIES = [
  { id: 'books', name: 'Books' },
  { id: 'notes', name: 'Notes' },
  { id: 'practice', name: 'Practice Questions' },
  { id: 'pastyear', name: 'Past Year Questions' },
  { id: 'unit', name: 'Unit Questions' },
  { id: 'reference', name: 'Reference Materials' },
  { id: 'guides', name: 'Study Guides' },
  { id: 'videos', name: 'Video Lectures' },
];

const Admin = ({ questions = [], scores = [], onAddQuestion, onDeleteQuestion, onGenerateAI, isOnline = false }) => {
  // Auth state (server-side JWT)
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return !!localStorage.getItem('vigyansathi_admin_token');
  });
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const adminToken = localStorage.getItem('vigyansathi_admin_token') || '';
  const adminHeaders = (extra = {}) => ({
    'Content-Type': 'application/json',
    ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
    ...extra,
  });

  const [activeSubTab, setActiveSubTab] = useState('questions');
  
  // Question Form
  const [newQuestion, setNewQuestion] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [optionD, setOptionD] = useState('');
  const [correctOption, setCorrectOption] = useState(0);
  const [formMsg, setFormMsg] = useState('');

  // AI Generator Form
  const [aiSubject, setAiSubject] = useState('physics');
  const [aiClass, setAiClass] = useState('11');
  const [aiTopic, setAiTopic] = useState('');
  const [aiCount, setAiCount] = useState(5);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiSuccess, setAiSuccess] = useState('');
  const [streamingStatus, setStreamingStatus] = useState('');

  // Settings state
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState('');
  const [dbApiKey, setDbApiKey] = useState(localStorage.getItem('openrouter_api_key') || '');

  useEffect(() => {
    fetch(`${API_BASE}/api/settings/openrouter_key`)
      .then(res => res.json())
      .then(data => {
        if (data && data.apiKey !== undefined) {
          setDbApiKey(data.apiKey);
          if (data.apiKey) localStorage.setItem('openrouter_api_key', data.apiKey);
        }
      })
      .catch(() => {});
  }, []);

  const currentApiKey = dbApiKey || localStorage.getItem('openrouter_api_key') || '';

  const handleSaveApiKey = async () => {
    if (!apiKeyInput.trim()) {
      setSettingsMsg('Please enter an API key.');
      return;
    }
    const key = apiKeyInput.trim();
    localStorage.setItem('openrouter_api_key', key);
    setDbApiKey(key);
    try {
      await fetch(`${API_BASE}/api/settings/openrouter_key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: key })
      });
      setSettingsMsg('API key saved to D1 SQLite Database!');
    } catch (e) {
      setSettingsMsg('Saved locally (offline mode).');
    }
    setApiKeyInput('');
    setTimeout(() => setSettingsMsg(''), 3500);
  };

  const handleClearApiKey = async () => {
    localStorage.removeItem('openrouter_api_key');
    setDbApiKey('');
    try {
      await fetch(`${API_BASE}/api/settings/openrouter_key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: '' })
      });
      setSettingsMsg('API key cleared from D1 Database.');
    } catch (e) {
      setSettingsMsg('API key cleared locally.');
    }
    setTimeout(() => setSettingsMsg(''), 3500);
  };

  // Chat Clear state & handler
  const [chatClearLoading, setChatClearLoading] = useState(false);
  const [chatClearMsg, setChatClearMsg] = useState('');

  // Delete confirmation state (driven by the animated duckdelete Modal)
  const [deleteTarget, setDeleteTarget] = useState(null);

  const confirmDelete = () => {
    const target = deleteTarget;
    setDeleteTarget(null);
    target?.onConfirm?.();
  };

  const handleClearAllChat = async () => {
    setChatClearLoading(true);
    setChatClearMsg('');
    try {
      const res = await fetch(`${API_BASE}/api/chat`, { method: 'DELETE', headers: adminHeaders() });
      if (res.ok) {
        setChatClearMsg('All chat messages, quiz alerts, and announcements cleared successfully!');
        fetchAdminBroadcasts();
      } else {
        setChatClearMsg('Failed to clear chat & announcements.');
      }
    } catch (e) {
      setChatClearMsg('Error connecting to backend server.');
    }
    setChatClearLoading(false);
    setTimeout(() => setChatClearMsg(''), 4000);
  };

  // Score Reset state & handler
  const [scoresResetLoading, setScoresResetLoading] = useState(false);
  const [scoresResetMsg, setScoresResetMsg] = useState('');

  const handleResetAllScores = async () => {
    setScoresResetLoading(true);
    setScoresResetMsg('');
    try {
      const res = await fetch(`${API_BASE}/api/scores`, { method: 'DELETE', headers: adminHeaders() });
      if (res.ok) {
        localStorage.removeItem('vigyansathi_scores');
        setScoresResetMsg('All student quiz scores reset successfully!');
      } else {
        setScoresResetMsg('Failed to reset quiz scores.');
      }
    } catch (e) {
      localStorage.removeItem('vigyansathi_scores');
      setScoresResetMsg('Cleared local quiz scores.');
    }
    setScoresResetLoading(false);
    setTimeout(() => setScoresResetMsg(''), 4000);
  };

  // Broadcast state
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcastType, setBroadcastType] = useState('info');
  const [broadcastLoading, setBroadcastLoading] = useState(false);
  const [broadcastResult, setBroadcastResult] = useState('');
  const [broadcastList, setBroadcastList] = useState([]);

  // Competition state
  const [compTitle, setCompTitle] = useState('');
  const [compTimer, setCompTimer] = useState(10);
  const [compLoading, setCompLoading] = useState(false);
  const [compResult, setCompResult] = useState('');
  const [competitionList, setCompetitionList] = useState([]);
  const [expandedCompId, setExpandedCompId] = useState(null);
  const [leaderboardData, setLeaderboardData] = useState({});
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  // Resources state
  const [resTitle, setResTitle] = useState('');
  const [resDesc, setResDesc] = useState('');
  const [resLink, setResLink] = useState('');
  const [resCategory, setResCategory] = useState('books');
  const [resClass, setResClass] = useState('11');
  const [resSubject, setResSubject] = useState('physics');
  const [resLoading, setResLoading] = useState(false);
  const [resResult, setResResult] = useState('');
  const [resourcesList, setResourcesList] = useState([]);

  // Students / Accounts state
  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState('11');
  const [studentSection, setStudentSection] = useState('A');
  const [studentRole, setStudentRole] = useState('student');
  const [regLoading, setRegLoading] = useState(false);
  const [regResult, setRegResult] = useState('');
  const [createdAccount, setCreatedAccount] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);

  const fetchAdminUsers = async () => {
    if (!isOnline) return;
    setUsersLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/users`, { headers: adminHeaders() });
      if (res.ok) setUsersList(await res.json());
    } catch (e) {}
    setUsersLoading(false);
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchAdminBroadcasts();
      fetchAdminCompetitions();
      fetchAdminResources();
      fetchAdminUsers();
    }
  }, [isAuthenticated, activeSubTab]);

  const handleRegisterUser = async (e) => {
    e.preventDefault();
    if (!studentName.trim()) {
      setRegResult('Please enter the student name.');
      return;
    }
    setRegLoading(true);
    setRegResult('');
    setCreatedAccount(null);
    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({
          name: studentName.trim(),
          role: studentRole,
          class_level: studentRole === 'student' ? studentClass : '',
          section: studentRole === 'student' ? studentSection : ''
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setCreatedAccount(data);
        setRegResult(`✅ ${data.role === 'admin' ? 'Admin' : 'Student'} account created!`);
        setStudentName('');
        fetchAdminUsers();
      } else {
        setRegResult(`❌ ${data.error || 'Failed to create account.'}`);
      }
    } catch (err) {
      setRegResult('❌ Network error while creating account.');
    }
    setRegLoading(false);
    setTimeout(() => setRegResult(''), 6000);
  };

  const handleDeleteUser = async (id) => {
    if (!isOnline) return;
    try {
      await fetch(`${API_BASE}/api/auth/users/${id}`, { method: 'DELETE', headers: adminHeaders() });
      fetchAdminUsers();
    } catch (e) {}
  };

  const handleExport = (format) => {
    if (!isOnline) return;
    const token = adminToken;
    fetch(`${API_BASE}/api/auth/export?format=${format}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        if (!res.ok) throw new Error('export failed');
        return res.blob();
      })
      .then(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = format === 'doc' ? 'VigyanSathi-Students.doc' : 'VigyanSathi-Students.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      })
      .catch(() => {});
  };

  const fetchAdminBroadcasts = async () => {
    if (!isOnline) return;
    try {
      const res = await fetch(`${API_BASE}/api/broadcast`, { headers: adminHeaders() });
      if (res.ok) setBroadcastList(await res.json());
    } catch (e) {}
  };

  const fetchAdminCompetitions = async () => {
    if (!isOnline) return;
    try {
      const res = await fetch(`${API_BASE}/api/competitions`, { headers: adminHeaders() });
      if (res.ok) setCompetitionList(await res.json());
    } catch (e) {}
  };

  const fetchAdminResources = async () => {
    if (!isOnline) return;
    try {
      const res = await fetch(`${API_BASE}/api/resources`, { headers: adminHeaders() });
      if (res.ok) setResourcesList(await res.json());
    } catch (e) {}
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginUser.trim() || !loginPass) {
      setAuthError('Please enter your Admin ID and password.');
      return;
    }
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ student_id: loginUser.trim(), password: loginPass })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || 'Invalid Admin ID or Password.');
        setAuthLoading(false);
        return;
      }
      if (data.user.role !== 'admin') {
        setAuthError('This account is not an Admin account.');
        setAuthLoading(false);
        return;
      }
      localStorage.setItem('vigyansathi_admin_token', data.token);
      setIsAuthenticated(true);
      setAuthError('');
    } catch (err) {
      setAuthError('Cannot reach backend server. Please ensure the API is online.');
    }
    setAuthLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('vigyansathi_admin_token');
    setIsAuthenticated(false);
    setLoginUser('');
    setLoginPass('');
  };

  const handleSubmitQuestion = (e) => {
    e.preventDefault();
    if (!newQuestion.trim() || !optionA.trim() || !optionB.trim() || !optionC.trim() || !optionD.trim()) {
      setFormMsg('Please fill out all fields.');
      return;
    }
    onAddQuestion({
      question: newQuestion.trim(),
      options: [optionA, optionB, optionC, optionD].map(o => o.trim()),
      correct: correctOption
    });
    setNewQuestion(''); setOptionA(''); setOptionB(''); setOptionC(''); setOptionD(''); setCorrectOption(0);
    setFormMsg('Question added successfully to SQLite Database!');
    setTimeout(() => setFormMsg(''), 3000);
  };

  // AI Preview & Filter state
  const [aiPreviewList, setAiPreviewList] = useState([]);
  const [selectedAiIndices, setSelectedAiIndices] = useState([]);
  const [publishLoading, setPublishLoading] = useState(false);

  const handleAIGenerate = async () => {
    if (!aiTopic.trim()) {
      setAiError('Please enter a topic focus before generating questions.');
      return;
    }
    setAiLoading(true); setAiError(''); setAiSuccess(''); setStreamingStatus('Connecting to AI generator...');
    setAiPreviewList([]); setSelectedAiIndices([]);
    try {
      const generated = await onGenerateAI({
        subject: aiSubject, classLevel: aiClass, topic: aiTopic.trim(), count: aiCount,
        onProgress: (status) => setStreamingStatus(status)
      });
      if (generated && generated.length > 0) {
        setAiPreviewList(generated);
        setSelectedAiIndices(generated.map((_, idx) => idx));
        setAiSuccess(`Generated ${generated.length} questions! Review and select which ones to add below.`);
      } else {
        setAiError('No valid questions generated by AI.');
      }
    } catch (err) {
      setAiError(err.message || 'AI Generation failed');
    }
    setAiLoading(false);
    setStreamingStatus('');
  };

  const handleToggleSelectAiQuestion = (index) => {
    if (selectedAiIndices.includes(index)) {
      setSelectedAiIndices(selectedAiIndices.filter(i => i !== index));
    } else {
      setSelectedAiIndices([...selectedAiIndices, index]);
    }
  };

  const handleToggleSelectAllAi = () => {
    if (selectedAiIndices.length === aiPreviewList.length) {
      setSelectedAiIndices([]);
    } else {
      setSelectedAiIndices(aiPreviewList.map((_, idx) => idx));
    }
  };

  const handlePublishSelectedAIQuestions = async () => {
    if (selectedAiIndices.length === 0) return;
    setPublishLoading(true);
    let addedCount = 0;
    for (const idx of selectedAiIndices) {
      const q = aiPreviewList[idx];
      if (q) {
        await onAddQuestion(q);
        addedCount++;
      }
    }
    setAiSuccess(`Successfully published ${addedCount} question(s) to the Student Question Bank!`);
    setAiPreviewList([]);
    setSelectedAiIndices([]);
    setPublishLoading(false);
  };

  const handleAddResource = async (e) => {
    e.preventDefault();
    if (!resTitle.trim() || !resLink.trim()) {
      setResResult('Title and Link are required.');
      return;
    }
    setResLoading(true);
    setResResult('');
    try {
      const res = await fetch(`${API_BASE}/api/resources`, {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({
          title: resTitle.trim(),
          description: resDesc.trim(),
          link: resLink.trim(),
          category: resCategory,
          class_level: resClass,
          subject: resSubject
        })
      });
      if (res.ok) {
        setResResult('✅ Resource material added successfully!');
        setResTitle(''); setResDesc(''); setResLink('');
        fetchAdminResources();
      } else {
        setResResult('Failed to add resource.');
      }
    } catch (e) {
      setResResult('Network error while adding resource.');
    }
    setResLoading(false);
    setTimeout(() => setResResult(''), 5000);
  };

  const handleDeleteResource = async (id) => {
    if (!isOnline) return;
    try {
      await fetch(`${API_BASE}/api/resources/${id}`, { method: 'DELETE', headers: adminHeaders() });
      fetchAdminResources();
    } catch (e) {}
  };

  const maskKey = (key) => {
    if (!key) return 'Not set';
    if (key.length <= 8) return '••••••••';
    return key.slice(0, 4) + '••••••••' + key.slice(-4);
  };

  // Broadcast Handler
  const handleBroadcast = async () => {
    if (!broadcastMsg.trim()) return;
    if (!isOnline) { setBroadcastResult('You must be online to broadcast.'); return; }
    setBroadcastLoading(true);
    setBroadcastResult('');
    try {
      const res = await fetch(`${API_BASE}/api/broadcast`, {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({ message: broadcastMsg.trim(), type: broadcastType })
      });
      if (res.ok) {
        setBroadcastResult('✅ Broadcast sent to all students!');
        setBroadcastMsg('');
        fetchAdminBroadcasts();
      } else {
        setBroadcastResult('Failed to send broadcast.');
      }
    } catch (err) {
      setBroadcastResult('Network error — could not broadcast.');
    }
    setBroadcastLoading(false);
    setTimeout(() => setBroadcastResult(''), 5000);
  };

  const handleDeleteBroadcast = async (id) => {
    if (!isOnline) return;
    try {
      await fetch(`${API_BASE}/api/broadcast/${id}`, { method: 'DELETE', headers: adminHeaders() });
      fetchAdminBroadcasts();
    } catch (err) {}
  };

  // Competition Handler
  const handleCreateCompetition = async () => {
    if (!compTitle.trim() || questions.length === 0) {
      setCompResult('Need a title and at least 1 question in the pool.');
      return;
    }
    if (!isOnline) { setCompResult('You must be online to create a competition.'); return; }
    setCompLoading(true);
    setCompResult('');
    try {
      const res = await fetch(`${API_BASE}/api/competition`, {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({
          title: compTitle.trim(),
          questions: JSON.stringify(questions),
          timer_seconds: compTimer * 60
        })
      });
      if (res.ok) {
        setCompResult('✅ Competition started! Students can now join.');
        setCompTitle('');
        fetchAdminCompetitions();
        try {
          await fetch(`${API_BASE}/api/broadcast`, {
            method: 'POST',
            headers: adminHeaders(),
            body: JSON.stringify({ message: `🏆 New Quiz Competition: "${compTitle.trim()}" — Go to Live Hub > Competition to join now!`, type: 'quiz' })
          });
        } catch (e) { /* silent */ }
      } else {
        setCompResult('Failed to create competition.');
      }
    } catch (err) {
      setCompResult('Network error — could not create competition.');
    }
    setCompLoading(false);
    setTimeout(() => setCompResult(''), 5000);
  };

  const handleDeleteCompetition = async (id) => {
    if (!isOnline) return;
    try {
      await fetch(`${API_BASE}/api/competition/${id}`, { method: 'DELETE', headers: adminHeaders() });
      fetchAdminCompetitions();
    } catch (err) {}
  };

  const toggleLeaderboard = async (compId) => {
    if (expandedCompId === compId) {
      setExpandedCompId(null);
      return;
    }
    setExpandedCompId(compId);
    if (leaderboardData[compId]) return;
    setLeaderboardLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/competition/leaderboard?id=${compId}`, { headers: adminHeaders() });
      if (res.ok) {
        const data = await res.json();
        setLeaderboardData(prev => ({ ...prev, [compId]: data }));
      }
    } catch (err) {}
    setLeaderboardLoading(false);
  };

  // UNAUTHENTICATED: RENDER LOGIN GATE
  if (!isAuthenticated) {
    return (
      <div style={{ maxWidth: '420px', width: '100%', margin: '40px auto 0 auto' }}>
        <div className="glass-card" style={{ padding: '32px 24px', textAlign: 'center' }}>
          <div style={{
            width: '48px', height: '48px', borderRadius: '50%',
            background: 'rgba(37, 99, 235, 0.12)', border: '1px solid var(--accent-blue)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px auto'
          }}>
            <Lock size={20} color="var(--accent-blue)" />
          </div>

          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>Teacher Admin Portal</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 24px 0' }}>Enter your Admin ID and password (server-authenticated via JWT)</p>

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '14px', textAlign: 'left' }}>
            <div>
              <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Admin ID</label>
              <input type="text" placeholder="ADM0001" value={loginUser} onChange={e => setLoginUser(e.target.value)} className="input-dark" />
            </div>

            <div>
              <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Password</label>
              <input type="password" placeholder="••••••••" value={loginPass} onChange={e => setLoginPass(e.target.value)} className="input-dark" />
            </div>

            {authError && <p style={{ fontSize: '0.8rem', color: 'var(--accent-rose)', margin: 0, textAlign: 'center' }}>{authError}</p>}

            <button type="submit" disabled={authLoading} className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', marginTop: '6px' }}>
              {authLoading ? 'Authenticating...' : 'Authenticate Admin'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // AUTHENTICATED: RENDER ADMIN CONTROL PANEL
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px', background: 'var(--card-bg)', border: '1px solid var(--card-border)',
        borderRadius: '16px', flexWrap: 'wrap', gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(37, 99, 235, 0.12)', border: '1px solid var(--accent-blue)' }}>
            <ShieldCheck size={20} color="var(--accent-blue)" />
          </div>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Teacher Admin Control Panel</h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>Authenticated Session</p>
          </div>
        </div>

        <button onClick={handleLogout} className="btn-outline" style={{ padding: '8px 14px' }}>
          <LogOut size={14} /> Logout
        </button>
      </div>

      {/* Sub-tab Pills */}
      <div className="pill-tabs" style={{ flexWrap: 'wrap' }}>
        <button onClick={() => setActiveSubTab('questions')} className={`pill-tab ${activeSubTab === 'questions' ? 'active' : ''}`}>
          <Database size={14} /> Questions ({questions.length})
        </button>
        <button onClick={() => setActiveSubTab('students')} className={`pill-tab ${activeSubTab === 'students' ? 'active' : ''}`}>
          <Users size={14} /> Students & Admins ({usersList.length})
        </button>
        <button onClick={() => setActiveSubTab('resources')} className={`pill-tab ${activeSubTab === 'resources' ? 'active' : ''}`}>
          <FolderOpen size={14} /> Resources ({resourcesList.length})
        </button>
        <button onClick={() => setActiveSubTab('scores')} className={`pill-tab ${activeSubTab === 'scores' ? 'active' : ''}`}>
          <Award size={14} /> Scores ({scores.length})
        </button>
        <button onClick={() => setActiveSubTab('ai')} className={`pill-tab ${activeSubTab === 'ai' ? 'active' : ''}`}>
          <Sparkles size={14} /> Live AI Stream
        </button>
        <button onClick={() => setActiveSubTab('qrquiz')} className={`pill-tab ${activeSubTab === 'qrquiz' ? 'active' : ''}`}>
          <QrCode size={14} /> QR Quiz Builder
        </button>
        <button onClick={() => setActiveSubTab('broadcast')} className={`pill-tab ${activeSubTab === 'broadcast' ? 'active' : ''}`}>
          <Megaphone size={14} /> Broadcast
        </button>
        <button onClick={() => setActiveSubTab('competition')} className={`pill-tab ${activeSubTab === 'competition' ? 'active' : ''}`}>
          <Trophy size={14} /> Competition
        </button>
        <button onClick={() => setActiveSubTab('settings')} className={`pill-tab ${activeSubTab === 'settings' ? 'active' : ''}`}>
          <Settings size={14} /> Settings
        </button>
      </div>

      {/* SUBTAB: QUESTION MANAGEMENT */}
      {activeSubTab === 'questions' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 16px 0' }}>Add New Question</h3>
            <form onSubmit={handleSubmitQuestion} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Question Text</label>
                <textarea rows={3} placeholder="Type question statement..." value={newQuestion} onChange={e => setNewQuestion(e.target.value)} className="input-dark" style={{ resize: 'none', marginTop: '4px' }} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Answer Options</label>
                {['Option A', 'Option B', 'Option C', 'Option D'].map((optName, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input type="radio" name="correctOpt" checked={correctOption === idx} onChange={() => setCorrectOption(idx)} style={{ accentColor: 'var(--accent-blue)', width: '16px', height: '16px' }} />
                    <input type="text" placeholder={optName} value={[optionA, optionB, optionC, optionD][idx]} onChange={e => [setOptionA, setOptionB, setOptionC, setOptionD][idx](e.target.value)} className="input-dark" style={{ padding: '8px 12px' }} />
                  </div>
                ))}
              </div>

              {formMsg && <p style={{ fontSize: '0.8rem', color: 'var(--accent-emerald)', margin: 0, display: 'flex', alignItems: 'center', gap: '4px' }}><CheckCircle size={12} /> {formMsg}</p>}

              <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }}>
                <Plus size={16} /> Save to SQLite Database
              </button>
            </form>
          </div>

          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 16px 0' }}>SQLite Question Pool</h3>
            {questions.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '30px 0' }}>No questions found in database.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '420px', overflowY: 'auto' }}>
                {questions.map((q, idx) => (
                  <div key={q.id || idx} style={{ padding: '12px', background: 'var(--bg-primary)', border: '1px solid var(--card-border)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                    <div>
                      <span style={{ fontSize: '0.7rem', color: 'var(--accent-blue)', fontWeight: 700 }}>#{idx + 1}</span>
                      <p style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)', margin: '2px 0 6px 0' }}>{q.question}</p>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', fontSize: '0.78rem' }}>
                        {q.options.map((opt, oIdx) => (
                          <span key={oIdx} style={{ color: oIdx === q.correct ? 'var(--accent-emerald)' : 'var(--text-secondary)', fontWeight: oIdx === q.correct ? 700 : 400 }}>
                            {String.fromCharCode(65 + oIdx)}. {opt} {oIdx === q.correct ? '✓' : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button onClick={() => setDeleteTarget({ title: 'Delete Question', message: `"${q.question}" will be permanently removed from the SQLite question bank.`, confirmLabel: 'Delete Question', onConfirm: () => onDeleteQuestion(q.id) })} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
                      <Trash2 size={16} color="var(--accent-rose)" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB: STUDENTS & ADMINS (LMS Accounts) */}
      {activeSubTab === 'students' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 16px 0' }}>Add Student / Admin Account</h3>
            <form onSubmit={handleRegisterUser} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Account Type</label>
                <select value={studentRole} onChange={e => setStudentRole(e.target.value)} className="input-dark" style={{ cursor: 'pointer', marginTop: '4px' }}>
                  <option value="student">Student</option>
                  <option value="admin">Admin (Teacher)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Full Name *</label>
                <input type="text" placeholder="e.g. Hemanta Bhattarai" value={studentName} onChange={e => setStudentName(e.target.value)} className="input-dark" style={{ marginTop: '4px' }} required />
              </div>

              {studentRole === 'student' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Class Level</label>
                    <select value={studentClass} onChange={e => setStudentClass(e.target.value)} className="input-dark" style={{ cursor: 'pointer', marginTop: '4px' }}>
                      <option value="11">Class 11</option>
                      <option value="12">Class 12</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Section</label>
                    <select value={studentSection} onChange={e => setStudentSection(e.target.value)} className="input-dark" style={{ cursor: 'pointer', marginTop: '4px' }}>
                      {['A', 'B', 'C', 'D', 'E', 'F'].map(s => <option key={s} value={s}>Section {s}</option>)}
                    </select>
                  </div>
                </div>
              )}

              {regResult && <p style={{ fontSize: '0.8rem', color: regResult.startsWith('✅') ? 'var(--accent-emerald)' : 'var(--accent-rose)', margin: 0 }}>{regResult}</p>}

              <button type="submit" disabled={regLoading} className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }}>
                {regLoading ? <><Loader size={16} className="animate-spin" /> Creating...</> : <><Plus size={16} /> Generate Student ID & Password</>}
              </button>
            </form>

            {/* Generated credentials */}
            {createdAccount && (
              <div style={{ marginTop: '16px', padding: '16px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.08)', border: '1.5px solid var(--accent-emerald)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                  <CheckCircle size={16} color="var(--accent-emerald)" />
                  <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--accent-emerald)' }}>Account Created — Share Credentials</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Student ID</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 800, fontFamily: 'monospace' }}>{createdAccount.student_id}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Default Password</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 800, fontFamily: 'monospace' }}>{createdAccount.default_password}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Role</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{createdAccount.role === 'admin' ? 'Admin' : 'Student'}</span>
                  </div>
                </div>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', margin: '10px 0 0 0', lineHeight: 1.4 }}>
                  The student will be asked to set a new password on first login.
                </p>
              </div>
            )}
          </div>

          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Registered Accounts</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => handleExport('csv')} className="btn-outline" style={{ padding: '6px 12px', fontSize: '0.72rem' }} title="Export to Excel (CSV)">
                  <FileSpreadsheet size={13} /> Excel
                </button>
                <button onClick={() => handleExport('doc')} className="btn-outline" style={{ padding: '6px 12px', fontSize: '0.72rem' }} title="Export to Word (.doc)">
                  <FileDoc size={13} /> Word
                </button>
              </div>
            </div>

            {usersLoading ? (
              <div style={{ textAlign: 'center', padding: '30px 0' }}>
                <Loader size={18} className="animate-spin" color="var(--accent-blue)" />
              </div>
            ) : usersList.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '30px 0' }}>No accounts created yet. Add your first student above.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '460px', overflowY: 'auto' }}>
                {usersList.map(u => (
                  <div key={u.id} style={{ padding: '12px', background: 'var(--bg-primary)', border: '1px solid var(--card-border)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'monospace' }}>{u.student_id}</span>
                        <span style={{ fontSize: '0.62rem', fontWeight: 800, textTransform: 'uppercase', padding: '2px 8px', borderRadius: '10px', background: u.role === 'admin' ? 'rgba(245, 158, 11, 0.12)' : 'rgba(37, 99, 235, 0.12)', color: u.role === 'admin' ? 'var(--accent-amber)' : 'var(--accent-blue)' }}>
                          {u.role}
                        </span>
                        {u.must_change_password === 1 && (
                          <span style={{ fontSize: '0.62rem', fontWeight: 800, textTransform: 'uppercase', padding: '2px 8px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.12)', color: 'var(--accent-emerald)' }}>
                            First login
                          </span>
                        )}
                      </div>
                      <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', margin: '4px 0 2px 0' }}>{u.name}</h4>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {u.role === 'admin' ? 'Teacher / Admin' : `Class ${u.class_level} · Section ${u.section}`} · {u.created_at?.slice(0, 10)}
                      </span>
                    </div>
                    <button onClick={() => setDeleteTarget({ title: 'Delete Account', message: `"${u.name}" (${u.student_id}) will be permanently removed and will no longer be able to sign in.`, confirmLabel: 'Delete Account', onConfirm: () => handleDeleteUser(u.id) })} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }} title="Delete Account">
                      <Trash2 size={16} color="var(--accent-rose)" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB: RESOURCES MANAGEMENT */}
      {activeSubTab === 'resources' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 16px 0' }}>Add Study Resource (PDF / Video)</h3>
            <form onSubmit={handleAddResource} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Material Title *</label>
                <input type="text" placeholder="e.g. CDC Physics Class 11 Textbook PDF" value={resTitle} onChange={e => setResTitle(e.target.value)} className="input-dark" style={{ marginTop: '4px' }} />
              </div>

              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Description</label>
                <textarea rows={2} placeholder="Brief summary of this book or lecture..." value={resDesc} onChange={e => setResDesc(e.target.value)} className="input-dark" style={{ resize: 'none', marginTop: '4px' }} />
              </div>

              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Direct PDF or YouTube Video Link *</label>
                <input type="url" placeholder="https://example.com/book.pdf or https://youtu.be/..." value={resLink} onChange={e => setResLink(e.target.value)} className="input-dark" style={{ marginTop: '4px' }} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Category</label>
                  <select value={resCategory} onChange={e => setResCategory(e.target.value)} className="input-dark" style={{ cursor: 'pointer', marginTop: '4px' }}>
                    {RESOURCE_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Class Level</label>
                  <select value={resClass} onChange={e => setResClass(e.target.value)} className="input-dark" style={{ cursor: 'pointer', marginTop: '4px' }}>
                    <option value="11">Class 11</option>
                    <option value="12">Class 12</option>
                    <option value="both">Both 11 & 12</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Subject</label>
                <select value={resSubject} onChange={e => setResSubject(e.target.value)} className="input-dark" style={{ cursor: 'pointer', marginTop: '4px' }}>
                  <option value="physics">Physics</option>
                  <option value="chemistry">Chemistry</option>
                  <option value="mathematics">Mathematics</option>
                </select>
              </div>

              {resResult && <p style={{ fontSize: '0.8rem', color: resResult.startsWith('✅') ? 'var(--accent-emerald)' : 'var(--accent-rose)', margin: 0 }}>{resResult}</p>}

              <button type="submit" disabled={resLoading} className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }}>
                {resLoading ? <Loader size={16} className="animate-spin" /> : <Plus size={16} />} Add to Resources Portal
              </button>
            </form>
          </div>

          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 16px 0' }}>Manage Added Resources</h3>
            {resourcesList.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '30px 0' }}>No study resources added yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '440px', overflowY: 'auto' }}>
                {resourcesList.map((r) => (
                  <div key={r.id} style={{ padding: '12px', background: 'var(--bg-primary)', border: '1px solid var(--card-border)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                    <div>
                      <span style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--accent-blue)', textTransform: 'uppercase' }}>
                        {r.category} · Class {r.class_level}
                      </span>
                      <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', margin: '2px 0 2px 0' }}>{r.title}</h4>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', wordBreak: 'break-all' }}>{r.link}</span>
                    </div>
                    <button onClick={() => setDeleteTarget({ title: 'Delete Resource', message: `"${r.title}" will be permanently removed from the Academic Library.`, confirmLabel: 'Delete Resource', onConfirm: () => handleDeleteResource(r.id) })} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }} title="Delete Resource">
                      <Trash2 size={16} color="var(--accent-rose)" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB: SCORES LOGS */}
      {activeSubTab === 'scores' && (
        <div className="glass-card" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 16px 0' }}>Student Quiz Attempts Log</h3>
          {scores.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '30px 0' }}>No quiz attempts logged yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {scores.map((log) => (
                <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'var(--bg-primary)', border: '1px solid var(--card-border)', borderRadius: '12px' }}>
                  <div>
                    <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>{log.student}</span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: '12px' }}>{log.date}</span>
                  </div>
                  <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--accent-emerald)' }}>+{log.score} pts</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB: AI GENERATOR */}
      {activeSubTab === 'ai' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '640px', width: '100%', margin: '0 auto' }}>
          <div className="glass-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <Sparkles size={20} color="var(--accent-blue)" />
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Cloudflare Workers AI MCQ Generator</h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Subject</label>
                <select value={aiSubject} onChange={e => setAiSubject(e.target.value)} className="input-dark" style={{ cursor: 'pointer', marginTop: '4px' }}>
                  <option value="physics">Physics</option>
                  <option value="chemistry">Chemistry</option>
                  <option value="mathematics">Mathematics</option>
                  <option value="biology">Biology</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Class Level</label>
                <select value={aiClass} onChange={e => setAiClass(e.target.value)} className="input-dark" style={{ cursor: 'pointer', marginTop: '4px' }}>
                  <option value="11">Class 11</option>
                  <option value="12">Class 12</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                  Topic Focus <span style={{ color: 'var(--accent-rose)' }}>*</span>
                </label>
                <input type="text" placeholder="e.g. Calculus, Derivatives, Optics, Organic Chemistry, Genetics..." value={aiTopic} onChange={e => setAiTopic(e.target.value)} className="input-dark" style={{ marginTop: '4px' }} required />
              </div>

              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Question Count</label>
                <select value={aiCount} onChange={e => setAiCount(parseInt(e.target.value))} className="input-dark" style={{ cursor: 'pointer', marginTop: '4px' }}>
                  {[3, 4, 5, 8, 10, 15].map(n => <option key={n} value={n}>{n} Questions</option>)}
                </select>
              </div>

              {streamingStatus && (
                <div style={{ padding: '10px 14px', background: 'rgba(37, 99, 235, 0.08)', borderRadius: '10px', border: '1px solid rgba(37, 99, 235, 0.2)', fontSize: '0.8rem', color: 'var(--accent-blue)', fontWeight: 600 }}>
                  ⚡ {streamingStatus}
                </div>
              )}

              {aiError && <p style={{ fontSize: '0.8rem', color: 'var(--accent-rose)', margin: 0 }}>{aiError}</p>}
              {aiSuccess && <p style={{ fontSize: '0.8rem', color: 'var(--accent-emerald)', margin: 0, display: 'flex', alignItems: 'center', gap: '4px' }}><CheckCircle size={12} /> {aiSuccess}</p>}

              <button onClick={handleAIGenerate} disabled={aiLoading} className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', marginTop: '8px' }}>
                {aiLoading ? <><Loader size={16} className="animate-spin" /> Generating Questions...</> : <><Sparkles size={16} /> Generate Questions</>}
              </button>
            </div>
          </div>

          {/* AI PREVIEW & FILTER CARD FOR ADMIN */}
          {aiPreviewList.length > 0 && (
            <div className="glass-card" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                    AI Generated Questions Review ({selectedAiIndices.length}/{aiPreviewList.length} Selected)
                  </h4>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>
                    Select questions to publish to the Student Question Bank.
                  </p>
                </div>
                <button onClick={handleToggleSelectAllAi} className="btn-outline" style={{ fontSize: '0.75rem', padding: '6px 12px' }}>
                  {selectedAiIndices.length === aiPreviewList.length ? 'Deselect All' : 'Select All'}
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
                {aiPreviewList.map((q, idx) => {
                  const isSelected = selectedAiIndices.includes(idx);
                  return (
                    <div key={idx} onClick={() => handleToggleSelectAiQuestion(idx)} style={{
                      padding: '16px',
                      borderRadius: '14px',
                      border: isSelected ? '1.5px solid var(--accent-blue)' : '1px solid var(--card-border)',
                      background: isSelected ? 'rgba(37, 99, 235, 0.06)' : 'var(--bg-primary)',
                      cursor: 'pointer',
                      transition: 'all 0.15s'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '10px' }}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectAiQuestion(idx)}
                          style={{ marginTop: '3px', cursor: 'pointer' }}
                        />
                        <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.4 }}>
                          Q{idx + 1}. {q.question}
                        </span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', paddingLeft: '28px' }}>
                        {q.options.map((opt, oIdx) => {
                          const isCorrect = q.correct === oIdx;
                          return (
                            <div key={oIdx} style={{
                              fontSize: '0.78rem',
                              padding: '6px 10px',
                              borderRadius: '8px',
                              border: isCorrect ? '1px solid var(--accent-emerald)' : '1px solid var(--card-border)',
                              background: isCorrect ? 'rgba(16, 185, 129, 0.12)' : 'transparent',
                              color: isCorrect ? 'var(--accent-emerald)' : 'var(--text-secondary)',
                              fontWeight: isCorrect ? 700 : 400
                            }}>
                              <strong>{String.fromCharCode(65 + oIdx)}.</strong> {opt} {isCorrect && '✓'}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                onClick={handlePublishSelectedAIQuestions}
                disabled={selectedAiIndices.length === 0 || publishLoading}
                className="btn-primary"
                style={{ width: '100%', justifyContent: 'center', padding: '12px', background: 'linear-gradient(135deg, #10b981, #059669)', border: 'none' }}
              >
                {publishLoading ? <><Loader size={16} className="animate-spin" /> Publishing...</> : <><Plus size={16} /> Add {selectedAiIndices.length} Selected Question(s) to Student Question Bank</>}
              </button>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB: QR QUIZ BUILDER */}
      {activeSubTab === 'qrquiz' && (
        <QuizBuilder onBack={() => setActiveSubTab('questions')} />
      )}

      {/* SUBTAB: BROADCAST */}
      {activeSubTab === 'broadcast' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(245, 158, 11, 0.12)', border: '1.5px solid var(--accent-amber)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Megaphone size={20} color="var(--accent-amber)" />
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Broadcast to All Students</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0 }}>Message appears in Live Hub chat</p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Message Type</label>
                <select value={broadcastType} onChange={e => setBroadcastType(e.target.value)} className="input-dark" style={{ cursor: 'pointer' }}>
                  <option value="info">📢 Announcement</option>
                  <option value="quiz">🏆 Quiz Alert</option>
                  <option value="alert">🚨 Urgent Alert</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Broadcast Message</label>
                <textarea rows={3} placeholder="Type your announcement message..." value={broadcastMsg} onChange={e => setBroadcastMsg(e.target.value)} className="input-dark" style={{ resize: 'none' }} />
              </div>

              {broadcastResult && (
                <p style={{ fontSize: '0.8rem', color: broadcastResult.startsWith('✅') ? 'var(--accent-emerald)' : 'var(--accent-rose)', margin: 0, fontWeight: 600 }}>{broadcastResult}</p>
              )}

              <button onClick={handleBroadcast} disabled={broadcastLoading || !broadcastMsg.trim()} className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', opacity: !broadcastMsg.trim() ? 0.5 : 1 }}>
                {broadcastLoading ? <><Loader size={16} className="animate-spin" /> Sending...</> : <><Send size={16} /> Send Broadcast</>}
              </button>
            </div>
          </div>

          {/* Broadcast History & Delete */}
          <div className="glass-card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 16px 0' }}>Active & Past Broadcasts</h3>
            {broadcastList.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '30px 0' }}>No broadcasts sent yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '380px', overflowY: 'auto' }}>
                {broadcastList.map((b) => (
                  <div key={b.id} style={{ padding: '12px', background: 'var(--bg-primary)', border: '1px solid var(--card-border)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                    <div>
                      <span style={{ fontSize: '0.65rem', fontWeight: 800, color: b.type === 'alert' ? '#ef4444' : b.type === 'quiz' ? '#2563eb' : '#f59e0b', textTransform: 'uppercase' }}>
                        {b.type}
                      </span>
                      <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', margin: '2px 0 0 0' }}>{b.message}</p>
                    </div>
                    <button onClick={() => setDeleteTarget({ title: 'Delete Broadcast', message: `"${b.message}" will be permanently removed from all students.`, confirmLabel: 'Delete Broadcast', onConfirm: () => handleDeleteBroadcast(b.id) })} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }} title="Delete Broadcast">
                      <Trash2 size={16} color="var(--accent-rose)" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB: COMPETITION */}
      {activeSubTab === 'competition' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(37, 99, 235, 0.12)', border: '1.5px solid var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Trophy size={20} color="var(--accent-blue)" />
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Start Quiz Competition</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0 }}>Uses question pool ({questions.length} questions)</p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Competition Title</label>
                <input type="text" placeholder="e.g. Friday Physics Challenge" value={compTitle} onChange={e => setCompTitle(e.target.value)} className="input-dark" />
              </div>
              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Timer (minutes)</label>
                <input type="number" min="1" max="60" value={compTimer} onChange={e => setCompTimer(+e.target.value)} className="input-dark" />
              </div>

              {compResult && (
                <p style={{ fontSize: '0.8rem', color: compResult.startsWith('✅') ? 'var(--accent-emerald)' : 'var(--accent-rose)', margin: 0, fontWeight: 600 }}>{compResult}</p>
              )}

              <button onClick={handleCreateCompetition} disabled={compLoading || !compTitle.trim() || questions.length === 0} className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', opacity: (!compTitle.trim() || questions.length === 0) ? 0.5 : 1 }}>
                {compLoading ? <><Loader size={16} className="animate-spin" /> Creating...</> : <><Trophy size={16} /> Launch Competition</>}
              </button>
            </div>
          </div>

          {/* Competition List & Delete */}
          <div className="glass-card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 16px 0' }}>Competitions Management</h3>
            {competitionList.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '30px 0' }}>No competitions created yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '380px', overflowY: 'auto' }}>
                {competitionList.map((c) => {
                  const isExpanded = expandedCompId === c.id;
                  const lb = leaderboardData[c.id] || [];
                  return (
                    <div key={c.id} style={{ background: 'var(--bg-primary)', border: '1px solid var(--card-border)', borderRadius: '12px', overflow: 'hidden' }}>
                      <div style={{ padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => toggleLeaderboard(c.id)}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '0.65rem', fontWeight: 800, color: c.is_active ? 'var(--accent-emerald)' : 'var(--text-muted)', textTransform: 'uppercase' }}>
                              {c.is_active ? '● Active' : 'Ended'}
                            </span>
                            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>{c.title}</span>
                          </div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Timer: {Math.floor((c.timer_seconds || 600)/60)} min</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <button onClick={() => toggleLeaderboard(c.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', gap: '3px', color: 'var(--accent-blue)', fontSize: '0.7rem', fontWeight: 700, fontFamily: 'inherit' }} title="View Leaderboard">
                            <BarChart3 size={14} />
                            {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                          </button>
                          <button onClick={() => setDeleteTarget({ title: 'Delete Competition', message: `"${c.title}" and all of its student submissions will be permanently deleted.`, confirmLabel: 'Delete Competition', onConfirm: () => handleDeleteCompetition(c.id) })} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }} title="Delete Competition">
                            <Trash2 size={16} color="var(--accent-rose)" />
                          </button>
                        </div>
                      </div>
                      {isExpanded && (
                        <div style={{ padding: '0 12px 12px 12px', borderTop: '1px solid var(--card-border)' }}>
                          <h4 style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-primary)', margin: '12px 0 8px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Medal size={14} color="var(--accent-amber)" /> Leaderboard
                          </h4>
                          {leaderboardLoading ? (
                            <div style={{ textAlign: 'center', padding: '16px 0' }}>
                              <Loader size={18} className="animate-spin" color="var(--accent-blue)" />
                            </div>
                          ) : lb.length === 0 ? (
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '12px 0' }}>No submissions yet.</p>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              {lb.map((entry, idx) => (
                                <div key={entry.id || idx} style={{
                                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                  padding: '8px 12px', borderRadius: '8px',
                                  background: idx === 0 ? 'rgba(245, 158, 11, 0.08)' : idx === 1 ? 'rgba(156, 163, 175, 0.08)' : idx === 2 ? 'rgba(180, 83, 9, 0.08)' : 'transparent',
                                  border: idx < 3 ? `1px solid ${idx === 0 ? 'rgba(245, 158, 11, 0.2)' : idx === 1 ? 'rgba(156, 163, 175, 0.2)' : 'rgba(180, 83, 9, 0.2)'}` : '1px solid transparent',
                                }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ fontSize: '0.8rem', fontWeight: 800, color: idx === 0 ? '#f59e0b' : idx === 1 ? '#9ca3af' : idx === 2 ? '#b45309' : 'var(--text-muted)', minWidth: '24px', display: 'flex', alignItems: 'center' }}>
                                       {idx === 0 ? <Trophy size={14} color="#f59e0b" /> : idx === 1 ? <Medal size={14} color="#9ca3af" /> : idx === 2 ? <Award size={14} color="#b45309" /> : `#${idx + 1}`}
                                    </span>
                                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>{entry.student}</span>
                                  </div>
                                  <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--accent-emerald)' }}>{entry.score} pts</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB: SETTINGS */}
      {activeSubTab === 'settings' && (
        <div style={{ maxWidth: '540px', width: '100%', margin: '0 auto' }}>
          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <Sparkles size={20} color="var(--accent-amber)" />
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Cloudflare Workers AI Status</h3>
            </div>

            <div style={{ padding: '16px', background: 'rgba(16, 185, 129, 0.08)', border: '1.5px solid var(--accent-emerald)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <CheckCircle size={16} color="var(--accent-emerald)" />
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--accent-emerald)' }}>Workers AI Active (No API Key Required)</span>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                VigyanSathi AI is powered natively by Cloudflare Workers AI model <code style={{ color: 'var(--accent-blue)', fontWeight: 700 }}>@cf/meta/llama-3-8b-instruct</code>. Zero external API keys or configuration needed.
              </p>
            </div>
          </div>

          {/* Classroom Group Chat Moderation */}
          <div className="glass-card" style={{ padding: '24px', marginTop: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <MessageSquare size={20} color="var(--accent-rose)" />
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Classroom Group Chat</h3>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0 0 16px 0', lineHeight: 1.5 }}>
              Delete all messages from the public student group discussion chat room.
            </p>

            {chatClearMsg && (
              <p style={{ fontSize: '0.8rem', color: 'var(--accent-emerald)', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle size={12} /> {chatClearMsg}
              </p>
            )}

            <button
              onClick={() => setDeleteTarget({ title: 'Clear All Chat Messages', message: 'This will permanently delete ALL chat messages, quiz alerts, and announcements. This cannot be undone.', confirmLabel: 'Clear All', onConfirm: handleClearAllChat })}
              disabled={chatClearLoading}
              className="btn-outline"
              style={{ width: '100%', justifyContent: 'center', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)', background: 'rgba(239, 68, 68, 0.08)' }}
            >
              {chatClearLoading ? <Loader size={16} className="animate-spin" /> : <Trash2 size={16} />} Clear All Chat Messages
            </button>
          </div>

          {/* Reset All Quiz Scores Moderation */}
          <div className="glass-card" style={{ padding: '24px', marginTop: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <Award size={20} color="var(--accent-amber)" />
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Reset Student Quiz Scores</h3>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0 0 16px 0', lineHeight: 1.5 }}>
              Reset and delete all student quiz score history from the database and Recent Student Scores leaderboard.
            </p>

            {scoresResetMsg && (
              <p style={{ fontSize: '0.8rem', color: 'var(--accent-emerald)', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle size={12} /> {scoresResetMsg}
              </p>
            )}

            <button
              onClick={() => setDeleteTarget({ title: 'Reset All Student Quiz Scores', message: 'All recorded student quiz scores will be permanently deleted from the database and leaderboard. This cannot be undone.', confirmLabel: 'Reset Scores', onConfirm: handleResetAllScores })}
              disabled={scoresResetLoading}
              className="btn-outline"
              style={{ width: '100%', justifyContent: 'center', color: '#f59e0b', borderColor: 'rgba(245, 158, 11, 0.3)', background: 'rgba(245, 158, 11, 0.08)' }}
            >
              {scoresResetLoading ? <Loader size={16} className="animate-spin" /> : <RotateCcw size={16} />} Reset All Student Quiz Scores
            </button>
          </div>
        </div>
      )}

      {/* Animated Duck Delete Confirmation Dialog */}
      <ConfirmDeleteModal
        open={!!deleteTarget}
        title={deleteTarget?.title}
        message={deleteTarget?.message}
        confirmLabel={deleteTarget?.confirmLabel}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default Admin;
