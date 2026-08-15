import React, { useState } from 'react';
import { ChevronRight, Sparkles, Loader, BookOpen, QrCode, Download, X, Swords, CheckCircle, XCircle, AlertTriangle, FileText } from 'lucide-react';
import QRCode from 'qrcode';
import { QuizScanner, compressPayload } from './QuickQuiz';
import LottieRaw from 'lottie-react';
import duckWinAnimation from '../lottie/duckwin.json';
const Lottie = LottieRaw.default || LottieRaw;
const duckWinData = duckWinAnimation.default || duckWinAnimation;

const Quiz = ({ questions = [], scores = [], onAddQuestion, onDeleteQuestion, onAddScore, username, onGenerateAI }) => {
  const [roleTab, setRoleTab] = useState('student');
  
  // Student State
  const [customQuestions, setCustomQuestions] = useState(null);
  const activeQuizQuestions = (customQuestions && customQuestions.length > 0) ? customQuestions : questions;

  const [quizStarted, setQuizStarted] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizFinished, setQuizFinished] = useState(false);
  const [lastQuizResult, setLastQuizResult] = useState(null);
  const [reviewFilter, setReviewFilter] = useState('all');

  // Challenge QR Modal State
  const [challengeQrUrl, setChallengeQrUrl] = useState(null);

  // AI State
  const [aiSubject, setAiSubject] = useState('physics');
  const [aiClass, setAiClass] = useState('11');
  const [aiTopic, setAiTopic] = useState('');
  const [aiCount, setAiCount] = useState(5);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const startQuiz = (overrideQs = null) => {
    const qList = (Array.isArray(overrideQs) && overrideQs.length > 0) ? overrideQs : questions;
    if (qList.length === 0) return;
    if (Array.isArray(overrideQs) && overrideQs.length > 0) {
      setCustomQuestions(overrideQs);
    } else {
      setCustomQuestions(null);
    }
    setQuizStarted(true); setCurrentIdx(0); setSelectedAnswers({}); setQuizFinished(false); setLastQuizResult(null); setChallengeQrUrl(null); setReviewFilter('all'); setRoleTab('student');
  };

  const selectOption = (optIdx) => {
    setSelectedAnswers({ ...selectedAnswers, [currentIdx]: optIdx });
  };

  const handleNext = () => {
    if (currentIdx < activeQuizQuestions.length - 1) setCurrentIdx(currentIdx + 1);
    else submitQuiz();
  };

  const getCorrectIdx = (q) => {
    if (typeof q.correct === 'number') return q.correct;
    if (typeof q.correct === 'string' && !isNaN(parseInt(q.correct, 10))) return parseInt(q.correct, 10);
    if (typeof q.correctAnswer === 'string') {
      const char = q.correctAnswer.trim().toUpperCase();
      if (char === 'A') return 0;
      if (char === 'B') return 1;
      if (char === 'C') return 2;
      if (char === 'D') return 3;
    }
    return 0;
  };

  const submitQuiz = () => {
    let score = 0;
    const report = activeQuizQuestions.map((q, idx) => {
      const studentAns = selectedAnswers[idx];
      const correctIdx = getCorrectIdx(q);
      const isCorrect = studentAns === correctIdx;
      if (isCorrect) score += 1;
      return { ...q, studentAns, correctIdx, isCorrect };
    });
    const scoreVal = score * 10;
    const result = {
      score: scoreVal,
      total: activeQuizQuestions.length * 10,
      correctCount: score,
      wrongCount: activeQuizQuestions.length - score,
      percentage: Math.round((score / activeQuizQuestions.length) * 100),
      report,
      questions: activeQuizQuestions
    };
    setLastQuizResult(result); setQuizFinished(true); setQuizStarted(false); setReviewFilter('all');
    const today = new Date().toISOString().split('T')[0];
    onAddScore(username || 'Anonymous', scoreVal, today);
  };

  const handleGenerateChallengeQR = async () => {
    if (!lastQuizResult) return;
    const challengePayload = {
      type: 'challenge',
      version: '1.0',
      challenger: username || 'Student',
      challengerScore: lastQuizResult.correctCount,
      challengerTotal: activeQuizQuestions.length,
      challengerPercentage: lastQuizResult.percentage,
      questions: activeQuizQuestions.map(q => ({
        question: q.question,
        optionA: q.options[0],
        optionB: q.options[1],
        optionC: q.options[2],
        optionD: q.options[3],
        correctAnswer: String.fromCharCode(65 + q.correct)
      }))
    };

    const compressed = compressPayload(challengePayload);
    if (!compressed) return;

    try {
      const url = await QRCode.toDataURL(compressed, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 400,
        color: { dark: '#000000', light: '#ffffff' }
      });
      setChallengeQrUrl(url);
    } catch (err) {
      console.error('Failed to generate challenge QR', err);
    }
  };

  const handleDownloadPdf = async () => {
    if (!lastQuizResult) return;
    try {
      const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';
      const res = await fetch(`${API_BASE}/api/quiz/report-pdf`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: username || 'Student',
          score: lastQuizResult.score,
          total: lastQuizResult.total,
          percentage: lastQuizResult.percentage,
          correctCount: lastQuizResult.correctCount,
          wrongCount: lastQuizResult.wrongCount,
          report: lastQuizResult.report
        })
      });

      if (!res.ok) throw new Error('PDF generation failed');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `VigyanSathi-Quiz-Report-${(username || 'Student').replace(/\s+/g, '_')}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('PDF download error:', err);
    }
  };

  const handleAIGenerate = async () => {
    if (!aiTopic.trim()) {
      setAiError('Please enter a topic focus before generating questions.');
      return;
    }
    setAiLoading(true); setAiError('');
    try {
      const generated = await onGenerateAI({ subject: aiSubject, classLevel: aiClass, topic: aiTopic.trim(), count: aiCount });
      if (generated && generated.length > 0) {
        startQuiz(generated);
      } else {
        setAiError('No questions generated. Please try again.');
      }
    } catch (err) {
      setAiError(err.message || 'AI generation failed');
    }
    setAiLoading(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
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

      {/* Sleek Pill Tab Switcher */}
      <div className="pill-tabs" style={{ justifyContent: 'center' }}>
        <button onClick={() => { setRoleTab('student'); setQuizStarted(false); setQuizFinished(false); }} className={`pill-tab ${roleTab === 'student' ? 'active' : ''}`}>
          <BookOpen size={14} /> Student Quiz
        </button>
        <button onClick={() => { setRoleTab('qrscan'); setQuizStarted(false); setQuizFinished(false); }} className={`pill-tab ${roleTab === 'qrscan' ? 'active' : ''}`}>
          <QrCode size={14} /> Scan QR Quiz
        </button>
        <button onClick={() => { setRoleTab('ai'); setQuizStarted(false); setQuizFinished(false); }} className={`pill-tab ${roleTab === 'ai' ? 'active' : ''}`}>
          <Sparkles size={14} /> AI Quiz Generator
        </button>
      </div>

      {/* ===== STUDENT VIEW ===== */}
      {roleTab === 'student' && (
        <div style={{ maxWidth: '640px', width: '100%', margin: '0 auto' }}>
          {!quizStarted && !quizFinished && (
            <div className="glass-card" style={{ textAlign: 'center', padding: '36px 24px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>
                {customQuestions ? 'Custom AI Generated Quiz' : 'Ready for your Science Quiz?'}
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 24px 0' }}>{activeQuizQuestions.length} questions available · 10 pts each</p>
              <button disabled={activeQuizQuestions.length === 0} onClick={() => startQuiz(customQuestions)} className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px' }}>
                {activeQuizQuestions.length === 0 ? 'No Questions Available' : (customQuestions ? 'Start Custom AI Quiz Now' : 'Start Quiz Now')}
              </button>
            </div>
          )}

          {quizStarted && !quizFinished && activeQuizQuestions.length > 0 && (
            <div className="glass-card" style={{ padding: '24px' }}>
              {/* Progress Bar */}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 600 }}>
                <span>Question {currentIdx + 1} of {activeQuizQuestions.length}</span>
                <span>{Math.round(((currentIdx + 1) / activeQuizQuestions.length) * 100)}%</span>
              </div>
              <div style={{ width: '100%', height: '4px', background: 'var(--card-border)', borderRadius: '2px', marginBottom: '24px', overflow: 'hidden' }}>
                <div style={{ width: `${((currentIdx + 1) / activeQuizQuestions.length) * 100}%`, height: '100%', background: 'var(--accent-blue)', transition: 'width 0.3s' }} />
              </div>

              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 20px 0', lineHeight: 1.5 }}>
                {activeQuizQuestions[currentIdx].question}
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
                {activeQuizQuestions[currentIdx].options.map((opt, oIdx) => {
                  const sel = selectedAnswers[currentIdx] === oIdx;
                  return (
                    <button key={oIdx} onClick={() => selectOption(oIdx)} style={{
                      width: '100%', textAlign: 'left', padding: '14px 16px', borderRadius: '12px', fontSize: '0.875rem',
                      fontWeight: sel ? 700 : 400, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
                      border: sel ? '1px solid var(--accent-blue)' : '1px solid var(--card-border)',
                      background: sel ? 'rgba(37, 99, 235, 0.12)' : 'var(--bg-primary)',
                      color: sel ? 'var(--accent-blue)' : 'var(--text-primary)',
                    }}>
                      <span style={{ fontWeight: 700, marginRight: '8px' }}>{String.fromCharCode(65 + oIdx)}.</span> {opt}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <button disabled={currentIdx === 0} onClick={() => setCurrentIdx(currentIdx - 1)} className="btn-outline" style={{ opacity: currentIdx === 0 ? 0.3 : 1 }}>Previous</button>
                <button disabled={selectedAnswers[currentIdx] === undefined} onClick={handleNext} className="btn-primary" style={{ opacity: selectedAnswers[currentIdx] === undefined ? 0.3 : 1 }}>
                  {currentIdx === activeQuizQuestions.length - 1 ? 'Submit Quiz' : 'Next'} <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {quizFinished && lastQuizResult && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="glass-card" style={{ textAlign: 'center', padding: '32px 24px' }}>
                <div style={{ width: '140px', height: '140px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 4px auto' }}>
                  <Lottie animationData={duckWinData} loop={true} style={{ width: '140px', height: '140px' }} />
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 12px 0' }}>Quiz Finished!</h3>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '32px', margin: '20px 0' }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Score</div>
                    <div style={{ fontSize: '2.25rem', fontWeight: 900, color: lastQuizResult.percentage >= 60 ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
                      {lastQuizResult.percentage}%
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Points</div>
                    <div style={{ fontSize: '2.25rem', fontWeight: 900, color: 'var(--text-primary)' }}>{lastQuizResult.score}/{lastQuizResult.total}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button onClick={startQuiz} className="btn-outline">Retake Quiz</button>
                  <button onClick={handleDownloadPdf} className="btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <FileText size={16} color="var(--accent-blue)" /> Download PDF Report
                  </button>
                  <button onClick={handleGenerateChallengeQR} className="btn-primary" style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', border: 'none' }}>
                    <Swords size={16} /> Challenge a Friend
                  </button>
                </div>
              </div>

              {/* Detailed Question Breakdown & Answer Review */}
              {lastQuizResult.report && lastQuizResult.report.length > 0 && (
                <div className="glass-card" style={{ padding: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                    <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <BookOpen size={18} color="var(--accent-blue)" /> Detailed Question Review
                    </h4>
                    
                    {/* Filter Switcher Pills */}
                    <div style={{ display: 'flex', gap: '6px', background: 'var(--bg-primary)', padding: '4px', borderRadius: '12px', border: '1px solid var(--card-border)' }}>
                      <button
                        onClick={() => setReviewFilter('all')}
                        style={{
                          padding: '4px 10px', borderRadius: '8px', border: 'none', fontSize: '0.725rem', fontWeight: 700, cursor: 'pointer',
                          background: reviewFilter === 'all' ? 'var(--accent-blue)' : 'transparent',
                          color: reviewFilter === 'all' ? '#fff' : 'var(--text-secondary)'
                        }}
                      >
                        All ({lastQuizResult.report.length})
                      </button>
                      <button
                        onClick={() => setReviewFilter('wrong')}
                        style={{
                          padding: '4px 10px', borderRadius: '8px', border: 'none', fontSize: '0.725rem', fontWeight: 700, cursor: 'pointer',
                          display: 'flex', alignItems: 'center', gap: '4px',
                          background: reviewFilter === 'wrong' ? 'var(--accent-rose)' : 'transparent',
                          color: reviewFilter === 'wrong' ? '#fff' : 'var(--text-secondary)'
                        }}
                      >
                        <AlertTriangle size={12} /> Wrong ({lastQuizResult.wrongCount || 0})
                      </button>
                      <button
                        onClick={() => setReviewFilter('correct')}
                        style={{
                          padding: '4px 10px', borderRadius: '8px', border: 'none', fontSize: '0.725rem', fontWeight: 700, cursor: 'pointer',
                          display: 'flex', alignItems: 'center', gap: '4px',
                          background: reviewFilter === 'correct' ? 'var(--accent-emerald)' : 'transparent',
                          color: reviewFilter === 'correct' ? '#fff' : 'var(--text-secondary)'
                        }}
                      >
                        <CheckCircle size={12} /> Correct ({lastQuizResult.correctCount})
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {lastQuizResult.report
                      .filter(q => {
                        if (reviewFilter === 'wrong') return !q.isCorrect;
                        if (reviewFilter === 'correct') return q.isCorrect;
                        return true;
                      })
                      .map((q, i) => {
                        const correctIdx = q.correctIdx !== undefined ? q.correctIdx : (q.correct !== undefined ? q.correct : 0);

                        return (
                          <div key={i} style={{
                            padding: '16px',
                            background: 'var(--bg-primary)',
                            border: `1.5px solid ${q.isCorrect ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`,
                            borderRadius: '14px',
                            position: 'relative'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px', marginBottom: '12px' }}>
                              <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.4 }}>
                                Q{i + 1}. {q.question}
                              </span>
                              <span style={{
                                padding: '4px 10px',
                                borderRadius: '20px',
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                background: q.isCorrect ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                                color: q.isCorrect ? 'var(--accent-emerald)' : 'var(--accent-rose)',
                                whiteSpace: 'nowrap'
                              }}>
                                {q.isCorrect ? <CheckCircle size={12} /> : <XCircle size={12} />}
                                {q.isCorrect ? 'CORRECT' : 'WRONG ANSWER'}
                              </span>
                            </div>

                            {/* Options Breakdown */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '6px' }}>
                              {q.options.map((opt, oIdx) => {
                                const isUserSelection = q.studentAns === oIdx;
                                const isRightAnswer = correctIdx === oIdx;

                                let borderStyle = '1px solid var(--card-border)';
                                let bgStyle = 'transparent';
                                let textColor = 'var(--text-secondary)';
                                let badgeLabel = null;

                                if (isRightAnswer) {
                                  borderStyle = '1.5px solid var(--accent-emerald)';
                                  bgStyle = 'rgba(16, 185, 129, 0.1)';
                                  textColor = 'var(--accent-emerald)';
                                  badgeLabel = 'Correct Answer';
                                } else if (isUserSelection && !q.isCorrect) {
                                  borderStyle = '1.5px solid var(--accent-rose)';
                                  bgStyle = 'rgba(239, 68, 68, 0.1)';
                                  textColor = 'var(--accent-rose)';
                                  badgeLabel = 'Your Selection';
                                }

                                return (
                                  <div key={oIdx} style={{
                                    padding: '10px 14px',
                                    borderRadius: '10px',
                                    fontSize: '0.825rem',
                                    border: borderStyle,
                                    background: bgStyle,
                                    color: textColor,
                                    fontWeight: (isRightAnswer || isUserSelection) ? 700 : 400,
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                  }}>
                                    <span>
                                      <strong style={{ marginRight: '6px' }}>{String.fromCharCode(65 + oIdx)}.</strong> {opt}
                                    </span>
                                    {badgeLabel && (
                                      <span style={{ fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        {isRightAnswer ? <CheckCircle size={12} /> : <XCircle size={12} />}
                                        {badgeLabel}
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* qr scan view*/}
      {roleTab === 'qrscan' && (
        <QuizScanner onBack={() => setRoleTab('student')} username={username} />
      )}

      {/* ai generate view */}
      {roleTab === 'ai' && (
        <div style={{ maxWidth: '520px', width: '100%', margin: '0 auto' }}>
          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <Sparkles size={20} color="var(--accent-blue)" />
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>AI Quiz Generator</h3>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 20px 0', lineHeight: 1.5 }}>
              Generate quiz questions for Nepal Class 11 & 12 syllabus using AI.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '6px', textTransform: 'uppercase' }}>Subject</label>
                <select value={aiSubject} onChange={(e) => setAiSubject(e.target.value)} className="input-dark" style={{ cursor: 'pointer' }}>
                  <option value="physics">Physics</option>
                  <option value="chemistry">Chemistry</option>
                  <option value="mathematics">Mathematics</option>
                  <option value="biology">Biology</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '6px', textTransform: 'uppercase' }}>Class</label>
                <select value={aiClass} onChange={(e) => setAiClass(e.target.value)} className="input-dark" style={{ cursor: 'pointer' }}>
                  <option value="11">Class 11</option>
                  <option value="12">Class 12</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '6px', textTransform: 'uppercase' }}>
                  Topic <span style={{ color: 'var(--accent-rose)' }}>*</span>
                </label>
                <input type="text" placeholder="e.g. Calculus, Derivatives, Optics, Organic Chemistry, Genetics..." value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} className="input-dark" required />
              </div>

              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '6px', textTransform: 'uppercase' }}>Number of Questions</label>
                <select value={aiCount} onChange={(e) => setAiCount(parseInt(e.target.value))} className="input-dark" style={{ cursor: 'pointer' }}>
                  {[3, 4, 5, 8, 10, 15].map(n => <option key={n} value={n}>{n} questions</option>)}
                </select>
              </div>

              {aiError && <p style={{ fontSize: '0.8rem', color: 'var(--accent-rose)', margin: 0 }}>{aiError}</p>}

              <button onClick={handleAIGenerate} disabled={aiLoading} className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', marginTop: '6px' }}>
                {aiLoading ? <><Loader size={16} className="animate-spin" /> Generating...</> : <><Sparkles size={16} /> Generate with AI</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Quiz;
