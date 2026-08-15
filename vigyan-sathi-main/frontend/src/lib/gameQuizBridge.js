const STORAGE_KEY = 'vigyansathi_pending_game_quiz';
const PLAY_AS_GAME_EVENT = 'vigyansathi:playAsGame';

const LETTERS = ['A', 'B', 'C', 'D'];

const convertToGameQuestions = (quizData) => {
  if (!quizData || !Array.isArray(quizData.questions)) return [];
  return quizData.questions.map((q) => ({
    question: q.question,
    options: [q.optionA, q.optionB, q.optionC, q.optionD],
    correct: LETTERS.indexOf(q.correctAnswer),
  }));
};

const buildPayload = (quizData) => ({
  questions: convertToGameQuestions(quizData),
  meta: {
    title: quizData.title || 'QR Science Quiz',
    subject: quizData.subject || 'Science',
    type: quizData.type || 'quickquiz',
    count: quizData.questions.length,
  },
});

const storePendingGameQuiz = (quizData) => {
  const payload = buildPayload(quizData);
  if (payload.questions.length === 0) return null;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(PLAY_AS_GAME_EVENT, { detail: payload }));
  return payload;
};

const getPendingGameQuiz = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const payload = JSON.parse(raw);
    if (!payload || !Array.isArray(payload.questions) || payload.questions.length === 0) return null;
    return payload;
  } catch {
    return null;
  }
};

const clearPendingGameQuiz = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch { /* ignore */ }
};

export { storePendingGameQuiz, getPendingGameQuiz, clearPendingGameQuiz, convertToGameQuestions, PLAY_AS_GAME_EVENT };