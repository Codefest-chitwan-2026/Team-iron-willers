# 🧪 VigyanSathi — Interactive Science & Maths Portal (Nepal Class 11 & 12)

**VigyanSathi** is a hackathon-built interactive learning platform for Nepal's CDC Class 11 & 12
science syllabus. It combines **3D simulations (virtual labs)**, **AI-generated quizzes**,
**arcade quiz games** (including an endless Space Ship runner), **live classroom chat**, teacher
**broadcasts**, **timed quiz competitions**, **study resources**, and **offline QR quiz sharing** —
all running serverless on the Cloudflare stack.

> Built for the VigyanSathi hackathon · Cloudflare Workers + D1 SQLite + Workers AI · Nepal CDC Class 11 & 12 syllabus.

---

## 🚀 Deployment URLs

| Service | URL |
|---|---|
| **Frontend (app)** | `https://vigyansathi.hemantabhattarai.com.np/` |
| **Main REST API (Worker)** | `https://vigyansathi-backend.bhattaraihemanta60.workers.dev` |
| **Swagger / API Docs** | `https://vigyansathi-backend.bhattaraihemanta60.workers.dev/docs` |
| **OpenAPI spec (JSON)** | `https://vigyansathi-backend.bhattaraihemanta60.workers.dev/openapi.json` |
| **Game AI API (Worker)** | `https://delicate-hall-ef4d.kadariyaniwas.workers.dev` |
| **Image hosting (chat attachments)** | `https://image-hosting.hemantabhattarai.com.np` |

> These URLs are wired into the frontend via `frontend/.env`:
> `VITE_API_BASE_URL` (main REST API) and `VITE_GAME_API_URL` (game AI worker).

---

## ✨ Features

### 🎮 Quiz Games (`/game`)
Four fully 3D arcade games built on **Three.js**, each playable with AI-generated or built-in MCQs:

1. **Rabbit Hop — 3D** — hop the rabbit into the correct 3D tunnel to win a carrot; the wrong tunnel ends the run.
2. **Meteor Fire** — pick/type the correct answer before a meteor crashes; a correct answer blows it to pieces.
3. **Save the Man** — answer correctly to winch the hanging man up to the save point, away from the HCl vat.
4. **Space Ship — Endless Runner** 🚀
   - Ride the route of the **correct answer** past each MCQ.
   - Start with a **fleet of 4 ships** — a correct route **doubles** your fleet, a wrong route **halves** it.
   - The run only ends when your fleet reaches **0 ships**.
   - **∞ Infinite mode** (Space Ship only): select *∞ Infinite (Endless)* in the question-count dropdown —
     fresh questions are fetched automatically from the AI Game API so the run never ends.
   - Collect **drones** (+1 ship, +1 bullet) and shoot **stones** (2 bullets each; a stone that reaches you costs a ship).

### 🔬 3D Simulations / Virtual Labs 
20+ interactive labs across Physics, Chemistry and Maths, built with Three.js, Matter.js and Canvas
engines. All are **lazily loaded** so the heavy engine code is code-split out of the initial bundle.

- **Physics:** Simple Pendulum, Projectile Motion, Spring-Mass System, Wave Interference, Ohm's Law,
  Charges & Fields, Convex Lens Ray
- **Chemistry:** Gas Laws (piston), Charles's Law, Build an Atom, Molecular Shapes, NaCl Crystal Lattice,
  pH Lab, Electrolysis
- **Maths:** 3D Coordinates, Vector Playground, Unit Circle, Derivative Explorer, Complex Numbers,
  Lissajous Curves, Function Plotter

### 🧠 AI Quiz 
- Manual MCQ question bank (add/delete questions).
- **AI question generator** powered by Cloudflare Workers AI — pick subject, class level & topic.
- Take a quiz, get an instant score, and download an **official PDF evaluation report**.

### 📢 Live Classroom 
- Real-time **group chat** with image attachments and reply threading.
- Teacher **broadcast announcements** with notification toasts (polled every 10s).
- **Timed quiz competitions** with leaderboards.

### 🛠 Admin Panel (`/admin`)
- Create **Student / Admin accounts** (auto-generated Student IDs + default passwords, forced password change).
- Manage users, questions, broadcasts, competitions, and study resources.
- **Export students as CSV (Excel) or Word (.doc)**.
- Full Swagger API docs are served at `/docs`.

### 📴 Offline Mode & QR Quizzes
- Full **offline mode** (works without the backend) with a local question bank stored in `localStorage`.
- **QR quiz sharing** — teachers generate a quiz QR code; students scan it (with `html5-qrcode`) and
  "Play as a Game" instantly via the game bridge.

---

## 📁 Project Structure

```
vigyan-sathi-main/
├── README.md
├── .gitignore
│
├── frontend/                          # React 19 + Vite 8 SPA (Cloudflare Workers static assets)
│   ├── .env                           # VITE_API_BASE_URL + VITE_GAME_API_URL
│   ├── package.json
│   ├── vite.config.js
│   ├── wrangler.jsonc                 # Cloudflare Worker config (SPA not_found handling)
│   ├── scripts/
│   │   └── generate-asset-manifest.mjs  # Build step that writes dist/assets-manifest.json (precache URLs)
│   ├── public/                        # favicon, manifest.json, sw.js, icons
│   ├── index.html
│   └── src/
│       ├── main.jsx                   # React entry
│       ├── App.jsx                    # Root app: auth gate, routing, offline detection, ErrorBoundary
│       ├── App.css / index.css        # Global styles + theme (light/dark)
│       ├── lib/
│       │   ├── api.js                 # Main REST API client (auth token, fetch helpers)
│       │   ├── gameApi.js             # Game AI API client (fetchGameQuestions, fetchOneWordQuestions)
│       │   └── gameQuizBridge.js      # Bridges a QR-scanned quiz into the Games screen
│       ├── components/                # Header, Sidebar, FloatingNavbar, Modal, Lottie stickers...
│       ├── screens/
│       │   ├── Home.jsx               # Dashboard
│       │   ├── LandingPage (landing/) # Public marketing/landing page
│       │   ├── Quiz.jsx               # AI quiz, question bank, PDF report
│       │   ├── Games.jsx              # Game menu + controllers (incl. Space Ship endless loop)
│       │   ├── RabbitHop3D.jsx        # 3D game #1
│       │   ├── MeteorDefense3D.jsx    # 3D game #2
│       │   ├── SaveTheMan3D.jsx       # 3D game #3
│       │   ├── AlienFleet3D.jsx       # 3D game #4 (Space Ship runner scene)
│       │   ├── Admin.jsx              # Admin panel (users, questions, exports)
│       │   ├── LiveHub.jsx / GroupChat.jsx / Chatroom.jsx
│       │   ├── QuizCompetition.jsx    # Timed competitions + leaderboard
│       │   ├── QuickQuiz.jsx          # QR quiz creator
│       │   ├── OfflineQR.jsx / OfflineModePage.jsx
│       │   ├── Profile.jsx / Resources.jsx
│       │   └── ...
│       ├── simulations/
│       │   ├── index.js / Dispatcher.jsx / registry.js   # lazy-load simulation registry
│       │   ├── engines/               # InteractiveCanvas, MatterEngine, ParticleEngine, PlotEngine, ThreeEngine
│       │   ├── physics/  chemistry/   maths/             # 20+ individual labs
│       ├── lottie/                    # Lottie animations (duck mascot etc.)
│       └── assets/                    # static images
│
├── backend/                           # Main REST API — Cloudflare Worker + D1 SQLite
│   ├── package.json
│   ├── schema.sql                     # D1 schema (questions, scores, chat, broadcasts,
│   │                                  #   competitions, competition_submissions, resources, settings, users)
│   └── src/
│       └── index.js                   # Worker: all REST endpoints + Swagger UI + JWT auth + PDF generator
│
└── backend-ai-game/                   # Game quiz generator — Cloudflare Workers AI
    ├── package.json
    └── worker.js                      # GET /game and /oneword AI question endpoints
```

---

## 🧩 Tech Stack

| Layer | Tech |
|---|---|
| Frontend | **React 19**, **Vite 8**, **Three.js**, **Matter.js**, **lucide-react**, **lottie-react**, **qrcode**, **html5-qrcode** |
| Hosting | **Cloudflare Workers** (static assets, SPA fallback) |
| Backend | **Cloudflare Workers** (JavaScript) |
| Database | **Cloudflare D1** (SQLite) |
| AI | **Cloudflare Workers AI** (`@cf/meta/llama-3.1-8b-instruct`, `llama-3.2-3b-instruct`, `llama-3-8b-instruct`) |
| Auth | JWT (HS256, HMAC-SHA256) + PBKDF2 password hashing |
| Docs | Inline **Swagger UI** (OpenAPI 3.0.3) |

---

## 🛠 Local Development

### 1. Frontend

```bash
cd frontend
npm install
npm run dev            # Vite dev server
```

### 2. Main backend (Worker + D1)

```bash
cd backend
npm install
# set up D1 locally (create schema.sql tables in a local D1 / remote D1 binding)
npm run dev            # wrangler dev (defaults to :8787)
```

### 3. Game AI worker

```bash
cd backend-ai-game
npm install
npm run dev            # wrangler dev on port 8790
```

> The frontend reads API URLs from `frontend/.env`. Defaults for local dev:
> `VITE_API_BASE_URL=http://localhost:8787`, `VITE_GAME_API_URL=http://localhost:8790`.

### Build & Deploy

```bash
cd frontend
npm run build          # vite build + asset-manifest generation
npm run deploy         # build + wrangler deploy

cd backend
npm run deploy         # wrangler deploy

cd backend-ai-game
npm run deploy         # wrangler deploy
```

### Lint / check

```bash
npx oxlint            # frontend (Oxc linter, config in .oxlintrc.json)
node --check worker.js  # backend-ai-game syntax check
```

---

## 🔌 API Documentation

### Main REST API — `https://vigyansathi-backend.bhattaraihemanta60.workers.dev`

Interactive Swagger UI: **`/docs`** (or `/swagger`). Raw OpenAPI spec: **`/openapi.json`**.

Authentication uses a `Bearer <JWT>` header. Default admin is auto-created on first run:
`admin / admin123` (password change forced on first login).

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| **Auth** |
| POST | `/api/auth/bootstrap` | – | Create the default admin (only when no users exist) |
| POST | `/api/auth/login` | – | Login with `student_id` + `password` → JWT + user |
| POST | `/api/auth/change-password` | Student | Change own password |
| GET | `/api/auth/me` | Student | Get current user from token |
| POST | `/api/auth/register` | Admin | Create student/admin account (auto ID + default password) |
| GET | `/api/auth/users` | Admin | List all users |
| DELETE | `/api/auth/users/{id}` | Admin | Delete a user |
| GET | `/api/auth/export?format=csv\|doc` | Admin | Export student roster (Excel CSV or Word) |
| **Questions** |
| GET | `/api/questions` | – | List all MCQs |
| POST | `/api/questions` | Admin | Add an MCQ `{question, options[], correct}` |
| DELETE | `/api/questions/{id}` | Admin | Delete an MCQ |
| **Scores** |
| GET | `/api/scores` | – | List all score attempts |
| POST | `/api/scores` | Student | Log a score `{student, score, date}` |
| DELETE | `/api/scores` | Admin | Reset/clear all scores |
| **Chat** |
| GET | `/api/chat` | – | Last 100 chat messages |
| POST | `/api/chat` | Student | Post message `{username, message, image?, reply_to?}` |
| DELETE | `/api/chat` | Admin | Clear all chat + broadcasts |
| **Broadcasts** |
| GET | `/api/broadcast` | – | Recent announcements (max 20) |
| POST | `/api/broadcast` | Admin | Send broadcast `{message, type: info\|quiz\|alert}` |
| DELETE | `/api/broadcast/{id}` | Admin | Delete a broadcast |
| **Competitions** |
| GET | `/api/competitions` | – | All competition history |
| POST | `/api/competition` | Admin | Create + activate a timed competition `{title, questions, timer_seconds?}` |
| DELETE | `/api/competition/{id}` | Admin | Delete a competition |
| GET | `/api/competition/active` | – | Currently active competition (or `null`) |
| POST | `/api/competition/submit` | Student | Submit `{competition_id, student, score}` |
| GET | `/api/competition/leaderboard?id=` | – | Leaderboard (top 50, optional competition filter) |
| **Resources** |
| GET | `/api/resources?category=&class_level=` | – | Study materials (optional filters) |
| POST | `/api/resources` | Admin | Add resource `{title, description?, link, category, class_level?, subject?}` |
| DELETE | `/api/resources/{id}` | Admin | Delete a resource |
| **AI & Reports** |
| POST | `/api/ai/generate` | – | Generate MCQs via Workers AI `{prompt?, count?, subject?, classLevel?, topic?, model?}` |
| POST | `/api/quiz/report-pdf` | – | Generate downloadable PDF evaluation report `{report[] , studentName?, score?, total?, percentage?, ...}` |

**Response shapes**

```jsonc
// POST /api/auth/login
{ "token": "<jwt>", "user": { "id":1, "student_id":"STU0001", "name":"...", "role":"student", "class_level":"11", "section":"A", "must_change_password":false } }

// GET /api/questions
[ { "id":1, "question":"What is the SI unit of Force?", "options":["Newton","Pascal","Joule","Watt"], "correct":0 } ]
```

---

### Game AI API — `https://delicate-hall-ef4d.kadariyaniwas.workers.dev`

Generates MCQ questions for the games using Cloudflare Workers AI (Nepal CDC Class 11/12 syllabus).

#### `GET /game?topic=&subject=&count=`

Generates `count` (default 5) three-option MCQs. If AI output is invalid it falls back to
built-in questions so the games always work.

```bash
curl "https://delicate-hall-ef4d.kadariyaniwas.workers.dev/game?topic=Newton%27s%20Laws&subject=Physics&count=5"
```

```jsonc
// 200 OK
{
  "ok": true,
  "questions": [
    { "question": "What is the SI unit of force?", "options": ["Joule", "Newton", "Pascal"], "correct": 1 },
    ...
  ],
  "count": 5
}

// On AI failure — still 200 with a fallback set
{ "ok": false, "error": "...", "questions": [ ...built-in fallback... ] }
```

#### `GET /oneword?topic=&subject=&count=`

Generates `count` **one-word answer** questions for the Meteor arcade game (player types the answer),
with 3 distractor words and a built-in fallback bank.

```jsonc
// 200 OK
{
  "ok": true,
  "questions": [
    { "question": "What is the SI unit of force?", "answer": "newton", "options": ["joule", "pascal", "watt"] },
    ...
  ],
  "count": 5
}
```

> CORS is fully open (`Access-Control-Allow-Origin: *`) so the frontend can call it from any origin.

---

## 🗄 Database Schema (Cloudflare D1)

Defined in `backend/schema.sql`. Main tables:

- **users** — `id`, `student_id` (unique), `name`, `role` (student/admin), `class_level`, `section`, `password_hash`, `salt`, `must_change_password`, `created_at`
- **questions** — `id`, `question`, `options` (JSON array), `correct`
- **scores** — `id`, `student`, `score`, `date`
- **chat_messages** — `id`, `username`, `message`, `image`, `reply_to`, `timestamp`
- **broadcasts** — `id`, `message`, `type` (info/quiz/alert), `created_at`
- **competitions** — `id`, `title`, `questions` (JSON), `timer_seconds`, `created_at`, `is_active`
- **competition_submissions** — `id`, `competition_id`, `student`, `score`, `submitted_at`
- **resources** — `id`, `title`, `description`, `link`, `category`, `class_level`, `subject`, `created_at`
- **settings** — `key`, `value`

---

## 🗝 Auth Model

- Passwords are hashed with **PBKDF2-HMAC-SHA256** (100,000 iterations) + random salt.
- Sessions use **JWT (HS256)** signed with `JWT_SECRET` (fallback `dev-secret`).
- Student/Admin IDs are auto-generated (`STU0001`, `ADM0001`) with 8-char default passwords;
  `must_change_password` forces a password change on first login.

---

## 🤝 Acknowledgements

- **Cloudflare** — Workers, D1, Workers AI, static asset hosting.
- **Three.js / Matter.js** communities — 3D & physics engines.
- Nepal **CDC Class 11 & 12** syllabus — the curriculum that drives all content.

**Made by Iron Willers**
