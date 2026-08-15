CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question TEXT NOT NULL,
  options TEXT NOT NULL, -- JSON array of strings
  correct INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student TEXT NOT NULL,
  score INTEGER NOT NULL,
  date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL,
  message TEXT DEFAULT '',
  image TEXT DEFAULT NULL, -- URL from image hosting service
  reply_to INTEGER DEFAULT NULL,
  timestamp TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS broadcasts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'info', -- info, quiz, alert
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS competitions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  questions TEXT NOT NULL, -- JSON array of question objects
  timer_seconds INTEGER DEFAULT 600,
  created_at TEXT NOT NULL,
  is_active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS competition_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  competition_id INTEGER NOT NULL,
  student TEXT NOT NULL,
  score INTEGER NOT NULL,
  submitted_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS resources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  link TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'books', -- books, notes, practice, pastyear, unit, reference, guides, videos
  class_level TEXT DEFAULT '11', -- 11, 12, both
  subject TEXT DEFAULT 'physics',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student', -- student, admin
  class_level TEXT DEFAULT '',
  section TEXT DEFAULT '',
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  must_change_password INTEGER DEFAULT 1,
  created_at TEXT NOT NULL
);

-- Seed data for starting questions
INSERT INTO questions (question, options, correct) VALUES 
('What is the SI unit of Force?', '["Newton", "Pascal", "Joule", "Watt"]', 0),
('Light travels fastest in which medium?', '["Water", "Glass", "Vacuum", "Diamond"]', 2),
('What is the acceleration due to gravity on Earth?', '["8.8 m/s²", "9.8 m/s²", "10.8 m/s²", "12.0 m/s²"]', 1),
('Which law of motion states that for every action there is an equal and opposite reaction?', '["Newton''s First Law", "Newton''s Second Law", "Newton''s Third Law", "Law of Gravitation"]', 2);
