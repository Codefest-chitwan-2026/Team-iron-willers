const GAME_API_BASE = import.meta.env.VITE_GAME_API_URL || 'http://localhost:8790';

const fetchGameQuestions = async ({ topic, subject, count = 5 }) => {
  const params = new URLSearchParams();
  if (topic) params.set('topic', topic);
  if (subject) params.set('subject', subject);
  if (count) params.set('count', count);

  const res = await fetch(`${GAME_API_BASE}/game?${params.toString()}`);
  if (!res.ok) throw new Error(`Game API error: ${res.status}`);
  const data = await res.json();

  if (data.ok && Array.isArray(data.questions) && data.questions.length > 0) {
    return data.questions;
  }
  if (Array.isArray(data.questions) && data.questions.length > 0) {
    return data.questions;
  }
  throw new Error(data.error || 'No questions returned by the game API');
};

const fetchOneWordQuestions = async ({ topic, subject, count = 5 }) => {
  const params = new URLSearchParams();
  if (topic) params.set('topic', topic);
  if (subject) params.set('subject', subject);
  if (count) params.set('count', count);

  const res = await fetch(`${GAME_API_BASE}/oneword?${params.toString()}`);
  if (!res.ok) throw new Error(`Game API error: ${res.status}`);
  const data = await res.json();

  if (Array.isArray(data.questions) && data.questions.length > 0) {
    return data.questions;
  }
  throw new Error(data.error || 'No one-word questions returned by the game API');
};

const GAME_SUBJECTS = ['Physics', 'Chemistry', 'Biology', 'Mathematics', 'Computer Science', 'General Science'];

export { GAME_API_BASE, fetchGameQuestions, fetchOneWordQuestions, GAME_SUBJECTS };