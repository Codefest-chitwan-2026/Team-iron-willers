const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "VigyanSathi REST API",
    description: "RESTful Serverless Worker API powering VigyanSathi (Nepal Class 11 & 12 Science Learning Platform). Backend hosted on Cloudflare Workers, D1 SQLite Database & Workers AI.",
    version: "1.0.0",
    contact: {
      name: "Hemanta Bhattarai / VigyanSathi Team",
      url: "https://vigyansathi.hemantabhattarai.com.np/"
    }
  },
  servers: [
    {
      url: "https://vigyansathi-backend.bhattaraihemanta60.workers.dev",
      description: "Production Serverless Worker (Cloudflare Workers)"
    },
    {
      url: "http://localhost:8787",
      description: "Local Development Server"
    }
  ],
  tags: [
    { name: "Questions", description: "MCQ Question Bank Management" },
    { name: "Scores", description: "Student Quiz Attempts & Score History" },
    { name: "Chat", description: "Classroom Group Discussion & Image Attachments" },
    { name: "Broadcasts", description: "Teacher Announcements & Emergency Alerts" },
    { name: "Competitions", description: "Timed Quiz Challenges & Leaderboards" },
    { name: "Resources", description: "Nepal CDC Learning Books, Notes & Solved Papers" },
    { name: "AI & PDF Reports", description: "Cloudflare Workers AI Question Generator & PDF Evaluation Reports" }
  ],
  paths: {
    "/api/questions": {
      get: {
        tags: ["Questions"],
        summary: "Fetch all MCQ questions from question bank",
        responses: {
          "200": {
            description: "List of questions",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "integer" },
                      question: { type: "string" },
                      options: { type: "array", items: { type: "string" } },
                      correct: { type: "integer", description: "Index 0-3" }
                    }
                  }
                }
              }
            }
          }
        }
      },
      post: {
        tags: ["Questions"],
        summary: "Add a new MCQ question to question bank (Admin)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["question", "options", "correct"],
                properties: {
                  question: { type: "string" },
                  options: { type: "array", items: { type: "string" }, example: ["Opt A", "Opt B", "Opt C", "Opt D"] },
                  correct: { type: "integer", example: 0 }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Question created successfully" },
          "400": { description: "Invalid parameters" }
        }
      }
    },
    "/api/questions/{id}": {
      delete: {
        tags: ["Questions"],
        summary: "Delete a question by ID (Admin)",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "integer" } }
        ],
        responses: {
          "200": { description: "Question deleted successfully" },
          "400": { description: "Invalid ID" }
        }
      }
    },
    "/api/scores": {
      get: {
        tags: ["Scores"],
        summary: "Fetch student quiz score attempt logs",
        responses: {
          "200": { description: "List of score logs" }
        }
      },
      post: {
        tags: ["Scores"],
        summary: "Log a student quiz score attempt",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["student", "score", "date"],
                properties: {
                  student: { type: "string" },
                  score: { type: "integer" },
                  date: { type: "string" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Score logged successfully" },
          "400": { description: "Invalid parameters" }
        }
      },
      delete: {
        tags: ["Scores"],
        summary: "Reset / delete all student quiz scores (Admin)",
        responses: {
          "200": { description: "All scores cleared successfully" }
        }
      }
    },
    "/api/chat": {
      get: {
        tags: ["Chat"],
        summary: "Fetch recent classroom chat messages (last 100)",
        responses: {
          "200": { description: "List of chat messages" }
        }
      },
      post: {
        tags: ["Chat"],
        summary: "Post a chat message with optional image URL or reply tag",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["username"],
                properties: {
                  username: { type: "string" },
                  message: { type: "string" },
                  image: { type: "string", description: "Image URL from host" },
                  reply_to: { type: "integer" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Message posted" },
          "400": { description: "Missing message or username" }
        }
      },
      delete: {
        tags: ["Chat"],
        summary: "Clear all classroom group chat messages and announcements (Admin)",
        responses: {
          "200": { description: "All chat and broadcasts deleted" }
        }
      }
    },
    "/api/broadcast": {
      get: {
        tags: ["Broadcasts"],
        summary: "Fetch recent broadcast announcements",
        responses: {
          "200": { description: "List of broadcasts" }
        }
      },
      post: {
        tags: ["Broadcasts"],
        summary: "Send a teacher broadcast notification (Admin)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["message"],
                properties: {
                  message: { type: "string" },
                  type: { type: "string", enum: ["info", "quiz", "alert"], default: "info" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Broadcast sent" }
        }
      }
    },
    "/api/broadcast/{id}": {
      delete: {
        tags: ["Broadcasts"],
        summary: "Delete a broadcast announcement by ID (Admin)",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "integer" } }
        ],
        responses: {
          "200": { description: "Broadcast deleted" }
        }
      }
    },
    "/api/competitions": {
      get: {
        tags: ["Competitions"],
        summary: "Fetch all quiz competitions history (Admin)",
        responses: {
          "200": { description: "List of competitions" }
        }
      }
    },
    "/api/competition": {
      post: {
        tags: ["Competitions"],
        summary: "Create and activate a timed quiz competition (Admin)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["title", "questions"],
                properties: {
                  title: { type: "string" },
                  questions: { type: "string", description: "JSON stringified questions array" },
                  timer_seconds: { type: "integer", default: 600 }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Competition created" }
        }
      }
    },
    "/api/competition/{id}": {
      delete: {
        tags: ["Competitions"],
        summary: "Delete a competition by ID (Admin)",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "integer" } }
        ],
        responses: {
          "200": { description: "Competition deleted" }
        }
      }
    },
    "/api/competition/active": {
      get: {
        tags: ["Competitions"],
        summary: "Fetch currently active quiz competition for students",
        responses: {
          "200": { description: "Active competition object or null" }
        }
      }
    },
    "/api/competition/submit": {
      post: {
        tags: ["Competitions"],
        summary: "Submit student score for an active competition",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["competition_id", "student", "score"],
                properties: {
                  competition_id: { type: "integer" },
                  student: { type: "string" },
                  score: { type: "integer" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Submission recorded" }
        }
      }
    },
    "/api/competition/leaderboard": {
      get: {
        tags: ["Competitions"],
        summary: "Fetch leaderboard entries for a competition",
        parameters: [
          { name: "id", in: "query", required: false, schema: { type: "integer" } }
        ],
        responses: {
          "200": { description: "List of leaderboard entries" }
        }
      }
    },
    "/api/resources": {
      get: {
        tags: ["Resources"],
        summary: "Fetch study resource materials (books, notes, solved questions)",
        parameters: [
          { name: "category", in: "query", required: false, schema: { type: "string" } },
          { name: "class_level", in: "query", required: false, schema: { type: "string" } }
        ],
        responses: {
          "200": { description: "List of resource items" }
        }
      },
      post: {
        tags: ["Resources"],
        summary: "Add a new study resource material (Admin)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["title", "link", "category"],
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                  link: { type: "string" },
                  category: { type: "string" },
                  class_level: { type: "string", default: "11" },
                  subject: { type: "string", default: "physics" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Resource added" }
        }
      }
    },
    "/api/resources/{id}": {
      delete: {
        tags: ["Resources"],
        summary: "Delete a study resource by ID (Admin)",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "integer" } }
        ],
        responses: {
          "200": { description: "Resource deleted" }
        }
      }
    },
    "/api/ai/generate": {
      post: {
        tags: ["AI & PDF Reports"],
        summary: "Generate custom science MCQ questions using Cloudflare Workers AI",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  prompt: { type: "string" },
                  count: { type: "integer", default: 5 },
                  subject: { type: "string", default: "physics" },
                  classLevel: { type: "string", default: "11" },
                  topic: { type: "string" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Generated questions JSON response" }
        }
      }
    },
    "/api/quiz/report-pdf": {
      post: {
        tags: ["AI & PDF Reports"],
        summary: "Generate a downloadable official PDF examination evaluation report",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["report"],
                properties: {
                  studentName: { type: "string" },
                  score: { type: "integer" },
                  total: { type: "integer" },
                  percentage: { type: "integer" },
                  correctCount: { type: "integer" },
                  wrongCount: { type: "integer" },
                  report: { type: "array", items: { type: "object" } }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Binary PDF Document Attachment" }
        }
      }
    }
  }
};

const swaggerHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>VigyanSathi API Documentation</title>
  <link rel="stylesheet" type="text/css" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  <link rel="icon" type="image/png" href="https://unpkg.com/swagger-ui-dist@5/favicon-32x32.png" />
  <style>
    html { box-sizing: border-box; overflow-y: scroll; }
    *, *:before, *:after { box-sizing: inherit; }
    body { margin: 0; background: #fafafa; }
    .topbar { display: none !important; }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js" charset="UTF-8"> </script>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-standalone-preset.js" charset="UTF-8"> </script>
  <script>
    window.onload = function() {
      const ui = SwaggerUIBundle({
        spec: ${JSON.stringify(openApiSpec)},
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [
          SwaggerUIBundle.presets.apis,
          SwaggerUIStandalonePreset
        ],
        plugins: [
          SwaggerUIBundle.plugins.DownloadUrl
        ],
        layout: "StandaloneLayout"
      });
      window.ui = ui;
    };
  </script>
</body>
</html>`;

const b64url = (str) => btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function signJwt(payload, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify(payload));
  const data = `${header}.${body}`;
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${data}.${sigB64}`;
}

async function verifyJwt(token, secret) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const sigBytes = Uint8Array.from(atob(sig.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes, enc.encode(`${header}.${body}`));
    if (!valid) return null;
    return JSON.parse(atob(body.replace(/-/g, '+').replace(/_/g, '/')));
  } catch (e) {
    return null;
  }
}

async function hashPassword(password, salt) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function randomSalt() {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return [...arr].map(b => b.toString(16).padStart(2, '0')).join('');
}

function generateStudentId(prefix, count) {
  return `${prefix}${String(count).padStart(4, '0')}`;
}

function generateDefaultPassword() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let pwd = '';
  for (let i = 0; i < 8; i++) pwd += chars[Math.floor(Math.random() * chars.length)];
  return pwd;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function getAuthUser(request, env) {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return null;
  const payload = await verifyJwt(token, env.JWT_SECRET || 'dev-secret');
  if (!payload || !payload.userId) return null;
  const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(payload.userId).first();
  return user || null;
}

async function requireAdmin(request, env) {
  const user = await getAuthUser(request, env);
  if (!user || user.role !== 'admin') return null;
  return user;
}

export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    };

            // Preflight requests
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    try {
       // swagger api route

      if (path === "/docs" || path === "/swagger" || path === "/docs/") {
        return new Response(swaggerHtml, {
          headers: { "Content-Type": "text/html; charset=utf-8" }
        });
      }

      if (path === "/openapi.json") {
        return new Response(JSON.stringify(openApiSpec, null, 2), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      //auth- Creates default admin (admin/admin123)
      if (path === "/api/auth/bootstrap" && request.method === "POST") {
        const { results } = await env.DB.prepare("SELECT COUNT(*) AS c FROM users").all();
        if ((results[0]?.c || 0) > 0) {
          return new Response(JSON.stringify({ error: "Users already exist" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const salt = randomSalt();
        const hash = await hashPassword('admin123', salt);
        await env.DB.prepare(
          "INSERT INTO users (student_id, name, role, class_level, section, password_hash, salt, must_change_password, created_at) VALUES (?, ?, 'admin', '', '', ?, ?, 1, ?)"
        ).bind('admin', 'Administrator', hash, salt, new Date().toISOString()).run();

        return new Response(JSON.stringify({ success: true, message: "Default admin created (admin / admin123)" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

           // Student/Admin login with Student ID + password

      if (path === "/api/auth/login" && request.method === "POST") {
        const body = await request.json();
        const { student_id, password } = body;

        if (!student_id || !password) {
          return new Response(JSON.stringify({ error: "Student ID and password are required" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }

              // first run bootstrap - if no users exist, auto-create default admin (admin/admin123)

        const count = await env.DB.prepare("SELECT COUNT(*) AS c FROM users").first();
        if ((count?.c || 0) === 0) {
          const bsSalt = randomSalt();
          const bsHash = await hashPassword('admin123', bsSalt);
          await env.DB.prepare(
            "INSERT INTO users (student_id, name, role, class_level, section, password_hash, salt, must_change_password, created_at) VALUES ('admin', 'Administrator', 'admin', '', '', ?, ?, 1, ?)"
          ).bind(bsHash, bsSalt, new Date().toISOString()).run();
        }

        const user = await env.DB.prepare("SELECT * FROM users WHERE student_id = ?").bind(student_id).first();
        if (!user) {
          return new Response(JSON.stringify({ error: "Invalid Student ID or password" }), {
            status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }

        const hash = await hashPassword(password, user.salt);
        if (hash !== user.password_hash) {
          return new Response(JSON.stringify({ error: "Invalid Student ID or password" }), {
            status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }

        const token = await signJwt({ userId: user.id, role: user.role, studentId: user.student_id }, env.JWT_SECRET || 'dev-secret');

        return new Response(JSON.stringify({
          token,
          user: {
            id: user.id,
            student_id: user.student_id,
            name: user.name,
            role: user.role,
            class_level: user.class_level,
            section: user.section,
            must_change_password: user.must_change_password === 1
          }
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

             // Must change default password 

      if (path === "/api/auth/change-password" && request.method === "POST") {
        const user = await getAuthUser(request, env);
        if (!user) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const body = await request.json();
        const { new_password } = body;
        if (!new_password || new_password.length < 4) {
          return new Response(JSON.stringify({ error: "Password must be at least 4 characters" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const salt = randomSalt();
        const hash = await hashPassword(new_password, salt);
        await env.DB.prepare("UPDATE users SET password_hash = ?, salt = ?, must_change_password = 0 WHERE id = ?")
          .bind(hash, salt, user.id).run();

        return new Response(JSON.stringify({ success: true, message: "Password updated successfully" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

            // get Current user info from token

      if (path === "/api/auth/me" && request.method === "GET") {
        const user = await getAuthUser(request, env);
        if (!user) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        return new Response(JSON.stringify({
          id: user.id, student_id: user.student_id, name: user.name, role: user.role,
          class_level: user.class_level, section: user.section,
          must_change_password: user.must_change_password === 1
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

            // Admin adds a student or admin

      if (path === "/api/auth/register" && request.method === "POST") {
        const admin = await requireAdmin(request, env);
        if (!admin) {
          return new Response(JSON.stringify({ error: "Admin access required" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const body = await request.json();
        const { name, role, class_level, section } = body;
        if (!name || !name.trim()) {
          return new Response(JSON.stringify({ error: "Student name is required" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const targetRole = role === 'admin' ? 'admin' : 'student';
        const prefix = targetRole === 'admin' ? 'ADM' : 'STU';

        // Find the next free Student ID. Counting users + 1 collides once a
        // user is deleted, so loop until we hit an ID that does not exist.
        const { results: idResults } = await env.DB.prepare(
          "SELECT student_id FROM users WHERE student_id LIKE ?"
        ).bind(`${prefix}%`).all();
        const usedIds = new Set((idResults || []).map(r => r.student_id));

        let seq = 1;
        let studentId = generateStudentId(prefix, seq);
        while (usedIds.has(studentId)) {
          seq += 1;
          studentId = generateStudentId(prefix, seq);
        }

        const defaultPassword = generateDefaultPassword();
        const salt = randomSalt();
        const hash = await hashPassword(defaultPassword, salt);

        await env.DB.prepare(
          "INSERT INTO users (student_id, name, role, class_level, section, password_hash, salt, must_change_password, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)"
        ).bind(studentId, name.trim(), targetRole, class_level || '', section || '', hash, salt, new Date().toISOString()).run();

        return new Response(JSON.stringify({
          success: true,
          student_id: studentId,
          default_password: defaultPassword,
          role: targetRole,
          must_change_password: true
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

            //Admin lists all users

      if (path === "/api/auth/users" && request.method === "GET") {
        const admin = await requireAdmin(request, env);
        if (!admin) {
          return new Response(JSON.stringify({ error: "Admin access required" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const { results } = await env.DB.prepare(
          "SELECT id, student_id, name, role, class_level, section, must_change_password, created_at FROM users ORDER BY id DESC"
        ).all();
        return new Response(JSON.stringify(results), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

           // Admin deletes a user 

      if (path.startsWith("/api/auth/users/") && request.method === "DELETE") {
        const admin = await requireAdmin(request, env);
        if (!admin) {
          return new Response(JSON.stringify({ error: "Admin access required" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const id = parseInt(path.split("/").pop(), 10);
        if (isNaN(id) || id === admin.id) {
          return new Response(JSON.stringify({ error: "Invalid ID or cannot delete yourself" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(id).run();
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

           // Admin exports student data as CSV (Excel) or Word (.doc)

      if (path === "/api/auth/export" && request.method === "GET") {
        const admin = await requireAdmin(request, env);
        if (!admin) {
          return new Response(JSON.stringify({ error: "Admin access required" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const format = url.searchParams.get("format") || "csv";
        const { results } = await env.DB.prepare(
          "SELECT student_id, name, role, class_level, section, created_at FROM users ORDER BY id ASC"
        ).all();

        if (format === "doc") {
          const rows = results.map(u => `
            <tr>
              <td>${escapeHtml(u.student_id)}</td>
              <td>${escapeHtml(u.name)}</td>
              <td>${escapeHtml(u.role)}</td>
              <td>${escapeHtml(u.class_level)}</td>
              <td>${escapeHtml(u.section)}</td>
              <td>${escapeHtml(u.created_at)}</td>
            </tr>`).join('');
          const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
<head><meta charset="utf-8"><title>VigyanSathi Students</title></head>
<body><h2>VigyanSathi Student Roster</h2>
<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;font-family:Arial">
<tr style="background:#2563eb;color:#fff"><th>Student ID</th><th>Name</th><th>Role</th><th>Class</th><th>Section</th><th>Created</th></tr>
${rows}
</table></body></html>`;
          return new Response(html, {
            headers: {
              ...corsHeaders,
              "Content-Type": "application/msword",
              "Content-Disposition": 'attachment; filename="VigyanSathi-Students.doc"'
            }
          });
        }

                // CSV (opens in Excel)

        const header = "Student ID,Name,Role,Class,Section,Created";
        const lines = results.map(u =>
          [u.student_id, u.name, u.role, u.class_level, u.section, u.created_at].map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',')
        );
        const csv = [header, ...lines].join('\r\n');
        return new Response('\uFEFF' + csv, {
          headers: {
            ...corsHeaders,
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="VigyanSathi-Students.csv"'
          }
        });
      }

             // questions

      if (path === "/api/questions" && request.method === "GET") {
        const { results } = await env.DB.prepare("SELECT * FROM questions").all();
        const parsed = results.map(q => {
          try {
            return { ...q, options: JSON.parse(q.options) };
          } catch (e) {
            return { ...q, options: [] };
          }
        });
        return new Response(JSON.stringify(parsed), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      if (path === "/api/questions" && request.method === "POST") {
        const admin = await requireAdmin(request, env);
        if (!admin) {
          return new Response(JSON.stringify({ error: "Admin access required" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const body = await request.json();
        const { question, options, correct } = body;

        if (!question || !Array.isArray(options) || correct === undefined) {
          return new Response(JSON.stringify({ error: "Invalid parameters" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }

        const optionsStr = JSON.stringify(options);
        const result = await env.DB.prepare(
          "INSERT INTO questions (question, options, correct) VALUES (?, ?, ?)"
        ).bind(question, optionsStr, correct).run();

        return new Response(JSON.stringify({ success: true, id: result.meta.last_row_id }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      if (path.startsWith("/api/questions/") && request.method === "DELETE") {
        const admin = await requireAdmin(request, env);
        if (!admin) {
          return new Response(JSON.stringify({ error: "Admin access required" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const idStr = path.split("/").pop();
        const id = parseInt(idStr, 10);
        if (isNaN(id)) {
          return new Response(JSON.stringify({ error: "Invalid ID" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }

        await env.DB.prepare("DELETE FROM questions WHERE id = ?").bind(id).run();
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

               // scores
      if (path === "/api/scores" && request.method === "GET") {
        const { results } = await env.DB.prepare("SELECT * FROM scores ORDER BY id DESC").all();
        return new Response(JSON.stringify(results), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      if (path === "/api/scores" && request.method === "POST") {
        const user = await getAuthUser(request, env);
        if (!user) {
          return new Response(JSON.stringify({ error: "Authentication required" }), {
            status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const body = await request.json();
        const { student, score, date } = body;

        if (!student || score === undefined || !date) {
          return new Response(JSON.stringify({ error: "Invalid parameters" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }

        const result = await env.DB.prepare(
          "INSERT INTO scores (student, score, date) VALUES (?, ?, ?)"
        ).bind(student, score, date).run();

        return new Response(JSON.stringify({ success: true, id: result.meta.last_row_id }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

             // Reset / Delete all student quiz scores (Admin)

      if (path === "/api/scores" && request.method === "DELETE") {
        const admin = await requireAdmin(request, env);
        if (!admin) {
          return new Response(JSON.stringify({ error: "Admin access required" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        await env.DB.prepare("DELETE FROM scores").run();
        return new Response(JSON.stringify({ success: true, message: "All quiz scores reset successfully" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

            // chat (can fetch last 100 chats)

      if (path === "/api/chat" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT * FROM chat_messages ORDER BY id ASC LIMIT 100"
        ).all();
        return new Response(JSON.stringify(results), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

              // to Post a new chat message
      if (path === "/api/chat" && request.method === "POST") {
        const user = await getAuthUser(request, env);
        if (!user) {
          return new Response(JSON.stringify({ error: "Authentication required" }), {
            status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const body = await request.json();
        const { username, message, image, reply_to } = body;

        if (!username || (!message && !image)) {
          return new Response(JSON.stringify({ error: "Username and message or image required" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }

        const result = await env.DB.prepare(
          "INSERT INTO chat_messages (username, message, image, reply_to, timestamp) VALUES (?, ?, ?, ?, ?)"
        ).bind(
          username,
          message || '',
          image || null,
          reply_to || null,
          new Date().toISOString()
        ).run();

        return new Response(JSON.stringify({ success: true, id: result.meta.last_row_id }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      // for clearing all classroom group chat messages & broadcast announcements (Admin)

      if (path === "/api/chat" && request.method === "DELETE") {
        const admin = await requireAdmin(request, env);
        if (!admin) {
          return new Response(JSON.stringify({ error: "Admin access required" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        await env.DB.prepare("DELETE FROM chat_messages").run();
        await env.DB.prepare("DELETE FROM broadcasts").run();
        return new Response(JSON.stringify({ success: true, message: "All chat messages, quiz alerts, and broadcasts cleared successfully" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

               // broadcast

      if (path === "/api/broadcast" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT * FROM broadcasts ORDER BY id DESC LIMIT 20"
        ).all();
        return new Response(JSON.stringify(results), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

         //Admin posts a broadcast notification

      if (path === "/api/broadcast" && request.method === "POST") {
        const admin = await requireAdmin(request, env);
        if (!admin) {
          return new Response(JSON.stringify({ error: "Admin access required" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const body = await request.json();
        const { message, type } = body;
        if (!message) {
          return new Response(JSON.stringify({ error: "Message is required" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const result = await env.DB.prepare(
          "INSERT INTO broadcasts (message, type, created_at) VALUES (?, ?, ?)"
        ).bind(message, type || 'info', new Date().toISOString()).run();

        return new Response(JSON.stringify({ success: true, id: result.meta.last_row_id }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

           // Delete a broadcast by ID

      if (path.startsWith("/api/broadcast/") && request.method === "DELETE") {
        const admin = await requireAdmin(request, env);
        if (!admin) {
          return new Response(JSON.stringify({ error: "Admin access required" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const idStr = path.split("/").pop();
        const id = parseInt(idStr, 10);
        if (isNaN(id)) {
          return new Response(JSON.stringify({ error: "Invalid ID" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        await env.DB.prepare("DELETE FROM broadcasts WHERE id = ?").bind(id).run();
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

         //competition

      if (path === "/api/competitions" && request.method === "GET") {
        const { results } = await env.DB.prepare("SELECT * FROM competitions ORDER BY id DESC").all();
        return new Response(JSON.stringify(results), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

                 // Delete a competition by id

      if (path.startsWith("/api/competition/") && request.method === "DELETE") {
        const admin = await requireAdmin(request, env);
        if (!admin) {
          return new Response(JSON.stringify({ error: "Admin access required" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const idStr = path.split("/").pop();
        const id = parseInt(idStr, 10);
        if (isNaN(id)) {
          return new Response(JSON.stringify({ error: "Invalid ID" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        await env.DB.prepare("DELETE FROM competitions WHERE id = ?").bind(id).run();
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }
      //for  Admin to create a competition


      if (path === "/api/competition" && request.method === "POST") {
        const admin = await requireAdmin(request, env);
        if (!admin) {
          return new Response(JSON.stringify({ error: "Admin access required" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const body = await request.json();
        const { title, questions, timer_seconds } = body;

        if (!title || !questions) {
          return new Response(JSON.stringify({ error: "Title and questions required" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }

        // Deactivate any currently active competitions

        await env.DB.prepare("UPDATE competitions SET is_active = 0 WHERE is_active = 1").run();

        const result = await env.DB.prepare(
          "INSERT INTO competitions (title, questions, timer_seconds, created_at, is_active) VALUES (?, ?, ?, ?, 1)"
        ).bind(title, questions, timer_seconds || 600, new Date().toISOString()).run();

        return new Response(JSON.stringify({ success: true, id: result.meta.last_row_id }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      //Fetch the currently active competition

      if (path === "/api/competition/active" && request.method === "GET") {
        const row = await env.DB.prepare(
          "SELECT * FROM competitions WHERE is_active = 1 ORDER BY id DESC LIMIT 1"
        ).first();

        if (!row) {
          return new Response(JSON.stringify(null), {
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }

        return new Response(JSON.stringify(row), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

         //Student submits their score

      if (path === "/api/competition/submit" && request.method === "POST") {
        const user = await getAuthUser(request, env);
        if (!user) {
          return new Response(JSON.stringify({ error: "Authentication required" }), {
            status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const body = await request.json();
        const { competition_id, student, score } = body;

        if (!competition_id || !student || score === undefined) {
          return new Response(JSON.stringify({ error: "Missing required fields" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }

        const result = await env.DB.prepare(
          "INSERT INTO competition_submissions (competition_id, student, score, submitted_at) VALUES (?, ?, ?, ?)"
        ).bind(competition_id, student, score, new Date().toISOString()).run();

        return new Response(JSON.stringify({ success: true, id: result.meta.last_row_id }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

          //Fetch leaderboard for a competition

      if (path === "/api/competition/leaderboard" && request.method === "GET") {
        const compId = url.searchParams.get("id");

        let query = "SELECT * FROM competition_submissions";
        let params = [];

        if (compId) {
          query += " WHERE competition_id = ?";
          params.push(parseInt(compId, 10));
        }

        query += " ORDER BY score DESC LIMIT 50";

        const stmt = params.length > 0
          ? env.DB.prepare(query).bind(...params)
          : env.DB.prepare(query);

        const { results } = await stmt.all();
        return new Response(JSON.stringify(results), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

                     // resources
      //  Fetch all resources (optional ?category= and ?class_level= filters)

      if (path === "/api/resources" && request.method === "GET") {
        let query = "SELECT * FROM resources";
        const conditions = [];
        const params = [];
        const cat = url.searchParams.get("category");
        const cls = url.searchParams.get("class_level");
        if (cat) { conditions.push("category = ?"); params.push(cat); }
        if (cls) { conditions.push("(class_level = ? OR class_level = 'both')"); params.push(cls); }
        if (conditions.length > 0) query += " WHERE " + conditions.join(" AND ");
        query += " ORDER BY id DESC";
        const stmt = params.length > 0 ? env.DB.prepare(query).bind(...params) : env.DB.prepare(query);
        const { results } = await stmt.all();
        return new Response(JSON.stringify(results), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      // Admin adds a resource

      if (path === "/api/resources" && request.method === "POST") {
        const admin = await requireAdmin(request, env);
        if (!admin) {
          return new Response(JSON.stringify({ error: "Admin access required" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const body = await request.json();
        const { title, description, link, category, class_level, subject } = body;
        if (!title || !link || !category) {
          return new Response(JSON.stringify({ error: "Title, link, and category required" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const result = await env.DB.prepare(
          "INSERT INTO resources (title, description, link, category, class_level, subject, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
        ).bind(title, description || '', link, category, class_level || '11', subject || 'physics', new Date().toISOString()).run();
        return new Response(JSON.stringify({ success: true, id: result.meta.last_row_id }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      //for Deleting a resource
      if (path.startsWith("/api/resources/") && request.method === "DELETE") {
        const admin = await requireAdmin(request, env);
        if (!admin) {
          return new Response(JSON.stringify({ error: "Admin access required" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const id = parseInt(path.split("/").pop(), 10);
        if (isNaN(id)) {
          return new Response(JSON.stringify({ error: "Invalid ID" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        await env.DB.prepare("DELETE FROM resources WHERE id = ?").bind(id).run();
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

                 // Generate quiz questions using Cloudflare Workers AI (no API key needed)

      if (path === "/api/ai/generate" && request.method === "POST") {
        const body = await request.json();
        const { prompt, count, subject, classLevel, topic, model } = body;

        const targetCount = count || 5;
        const defaultPrompt = prompt || `Nepal Class ${classLevel || '11'} ${subject || 'Physics'} CDC syllabus. Topic: ${topic || 'General Science'}. Generate EXACTLY ${targetCount} multiple choice questions. Return ONLY a valid JSON array of objects with keys: "question" (string), "options" (array of 4 strings), and "correct" (integer 0-3).`;

        const primaryModel = model || '@cf/meta/llama-3-8b-instruct';
        const fallbackModel = '@cf/meta/llama-3.2-3b-instruct';

        const systemMessage = {
          role: 'system',
          content: `You are an expert science quiz question generator for Nepal CDC Class 11 & 12 syllabus. 
CRITICAL RULES:
1. You MUST generate ALL ${targetCount} complete questions. Do NOT stop early. You MUST output EXACTLY ${targetCount} items in the JSON array.
2. Return ONLY a valid JSON array of objects.
3. Use double quotes for all keys: "question", "options", "correct".
4. "question" must be a clean string.
5. "options" must be an array of 4 option strings.
6. "correct" must be an integer from 0 to 3.
7. Do NOT include markdown code fences, intro text, or commentary. Output raw JSON array only.`
        };

        try {
          let aiResponse;
          try {
            aiResponse = await env.AI.run(primaryModel, {
              messages: [systemMessage, { role: 'user', content: defaultPrompt }],
              max_tokens: 5000
            });
          } catch (e1) {

            // Fallback to llama-3.2-3b-instruct if primary model fails

            aiResponse = await env.AI.run(fallbackModel, {
              messages: [systemMessage, { role: 'user', content: defaultPrompt }],
              max_tokens: 5000
            });
          }

          const responseText = aiResponse.response || (typeof aiResponse === 'string' ? aiResponse : '');

          return new Response(JSON.stringify({ response: responseText, count: targetCount }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        } catch (aiErr) {
          return new Response(JSON.stringify({ error: `Cloudflare Workers AI error: ${aiErr.message}` }), {
            status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
      }

      // Generate a downloadable PDF report of quiz results

      if (path === "/api/quiz/report-pdf" && request.method === "POST") {
        const body = await request.json();
        const { studentName, score, total, percentage, correctCount, wrongCount, report } = body;

        if (!report || !Array.isArray(report)) {
          return new Response(JSON.stringify({ error: "report array is required" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }

        const name = studentName || 'Student';
        const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

        const escapePdfText = (str) => {
          if (!str) return '';
          return String(str)
            .replace(/\\/g, '\\\\')
            .replace(/\(/g, '\\(')
            .replace(/\)/g, '\\)')
            .replace(/[^\x20-\x7E]/g, ' ');
        };

        const cleanName = escapePdfText(name);

        // Group question objects into report items
        let reportItems = [];

        report.forEach((q, i) => {
          const correctIdx = q.correctIdx !== undefined ? q.correctIdx : q.correct;
          const studentAns = q.studentAns;
          const letters = ['A', 'B', 'C', 'D'];
          const status = q.isCorrect ? 'CORRECT' : 'INCORRECT';

          reportItems.push({
            type: 'q_title',
            index: i + 1,
            question: q.question,
            isCorrect: q.isCorrect,
            status
          });

          if (q.options && Array.isArray(q.options)) {
            q.options.forEach((opt, oIdx) => {
              const isUserChoice = oIdx === studentAns;
              const isCorrectOpt = oIdx === correctIdx;
              reportItems.push({
                type: 'option',
                letter: letters[oIdx],
                text: opt,
                isUserChoice,
                isCorrectOpt
              });
            });
          }

          const userAnsStr = studentAns !== undefined && studentAns !== null && letters[studentAns] ? letters[studentAns] : 'None';
          const correctAnsStr = correctIdx !== undefined && letters[correctIdx] ? letters[correctIdx] : 'N/A';
          reportItems.push({
            type: 'answer_eval',
            userAnsStr,
            correctAnsStr,
            isCorrect: q.isCorrect
          });
        });

        // seperate items into pages

        const pageStreams = [];
        let currentStream = '';
        let currentY = 742;
        let currentPageNum = 1;

        const startNewPage = () => {
          if (currentStream) {
            pageStreams.push(currentStream);
          }
          currentPageNum++;
          currentStream = '';
          currentY = 742;

          // Page Border Frame

          currentStream += `0.15 0.25 0.5 RG 1 w 30 30 552 732 re S\n`;

          // Continuation Header Banner
          currentStream += `0.08 0.22 0.52 rg 30 720 552 42 re f\n`;
          currentStream += `BT /F2 12 Tf 1 1 1 rg 45 744 Td (VIGYANSATHI - QUIZ EVALUATION REPORT) Tj ET\n`;
          currentStream += `BT /F1 9 Tf 0.85 0.92 1 rg 45 730 Td (Page ${currentPageNum} | Official Student Assessment Document) Tj ET\n`;

          currentY = 700;
        };

        // Initialize First Page
        currentStream += `0.15 0.25 0.5 RG 1 w 30 30 552 732 re S\n`;
        // Top Header Banner Box
        currentStream += `0.08 0.22 0.52 rg 30 710 552 52 re f\n`;
        currentStream += `BT /F2 15 Tf 1 1 1 rg 45 742 Td (VIGYANSATHI - SCIENCE EVALUATION REPORT) Tj ET\n`;
        currentStream += `BT /F1 9 Tf 0.85 0.92 1 rg 45 724 Td (Nepal CDC Class 11 & 12 Syllabus | Official Academic Quiz Report) Tj ET\n`;

        // Student Score Summary Box
        currentStream += `0.95 0.97 1 rg 0.2 0.35 0.65 RG 1 w 40 625 532 72 re b\n`;
        currentStream += `BT /F2 11 Tf 0.1 0.2 0.4 rg 54 678 Td (STUDENT SUMMARY) Tj ET\n`;
        currentStream += `BT /F1 9.5 Tf 0.2 0.2 0.2 rg 54 662 Td (Student: ${cleanName}) Tj ET\n`;
        currentStream += `BT /F1 9.5 Tf 0.2 0.2 0.2 rg 54 646 Td (Date: ${escapePdfText(dateStr)}) Tj ET\n`;

        const scoreColor = percentage >= 60 ? '0.05 0.6 0.35' : '0.85 0.15 0.15';
        currentStream += `BT /F2 12 Tf ${scoreColor} rg 380 662 Td (Score: ${score}/${total} [${percentage}%]) Tj ET\n`;
        currentStream += `BT /F1 9.5 Tf 0.3 0.3 0.3 rg 380 646 Td (Correct: ${correctCount} | Wrong: ${wrongCount || (report.length - correctCount)}) Tj ET\n`;

        currentY = 600;

        // Section Title Line
        currentStream += `0.15 0.25 0.5 RG 1 w 40 ${currentY} m 572 ${currentY} l S\n`;
        currentY -= 16;
        currentStream += `BT /F2 10.5 Tf 0.15 0.25 0.5 rg 40 ${currentY} Td (EXAMINATION QUESTIONS & ANSWER REVIEW) Tj ET\n`;
        currentY -= 20;

        // Render Report Items
        for (const item of reportItems) {
          if (item.type === 'q_title') {
            if (currentY < 100) startNewPage();

            const statusColor = item.isCorrect ? '0.05 0.6 0.35' : '0.85 0.15 0.15';
            const statusBg = item.isCorrect ? '0.92 0.98 0.94' : '0.99 0.93 0.93';

            // Question Header Box
            currentStream += `${statusBg} rg 0.8 0.85 0.9 RG 0.75 w 40 ${currentY - 18} 532 22 re b\n`;

            const qClean = escapePdfText(`Q${item.index}. ${item.question}`);
            const qDisp = qClean.length > 78 ? qClean.substring(0, 75) + '...' : qClean;

            currentStream += `BT /F2 9.5 Tf 0.1 0.1 0.15 rg 48 ${currentY - 13} Td (${qDisp}) Tj ET\n`;
            currentStream += `BT /F2 9 Tf ${statusColor} rg 510 ${currentY - 13} Td [${item.status}] Tj ET\n`;
            currentY -= 26;
          }
          else if (item.type === 'option') {
            if (currentY < 60) startNewPage();

            let optColor = '0.25 0.25 0.3';
            let optPrefix = '';
            if (item.isCorrectOpt && item.isUserChoice) {
              optColor = '0.05 0.55 0.3';
              optPrefix = ' [Correct Choice]';
            } else if (item.isCorrectOpt) {
              optColor = '0.05 0.55 0.3';
              optPrefix = ' [Correct Answer]';
            } else if (item.isUserChoice) {
              optColor = '0.85 0.15 0.15';
              optPrefix = ' [Your Selection]';
            }

            const optClean = escapePdfText(`  ${item.letter}. ${item.text}${optPrefix}`);
            const optDisp = optClean.length > 85 ? optClean.substring(0, 82) + '...' : optClean;

            const fontTag = (item.isCorrectOpt || item.isUserChoice) ? '/F2' : '/F1';
            currentStream += `BT ${fontTag} 9 Tf ${optColor} rg 54 ${currentY} Td (${optDisp}) Tj ET\n`;
            currentY -= 14;
          }
          else if (item.type === 'answer_eval') {
            if (currentY < 60) startNewPage();

            const evalText = escapePdfText(`  >> Evaluation: Your Choice: [${item.userAnsStr}]  |  Correct Answer: [${item.correctAnsStr}]`);
            currentStream += `BT /F1 8.5 Tf 0.4 0.4 0.45 rg 54 ${currentY} Td (${evalText}) Tj ET\n`;
            currentY -= 18;
          }
        }

        if (currentStream) {
          pageStreams.push(currentStream);
        }

        // Add footer bar to all pageStreams
        const totalPdfPages = pageStreams.length;
        for (let p = 0; p < totalPdfPages; p++) {
          let s = pageStreams[p];
          s += `0.7 0.75 0.8 RG 0.75 w 30 46 m 582 46 l S\n`;
          s += `BT /F2 8.5 Tf 0.15 0.25 0.5 rg 40 32 Td (Generated by VigyanSathi) Tj ET\n`;
          s += `BT /F1 8.5 Tf 0.3 0.3 0.4 rg 200 32 Td (https://vigyansathi.hemantabhattarai.com.np/) Tj ET\n`;
          s += `BT /F1 8.5 Tf 0.3 0.3 0.4 rg 515 32 Td (Page ${p + 1} of ${totalPdfPages}) Tj ET\n`;
          pageStreams[p] = s;
        }

        // Assemble PDF Objects
        let currentObjId = 1;
        const catalogObjId = currentObjId++;
        const pagesObjId = currentObjId++;

        const pageObjIds = [];
        for (let p = 0; p < totalPdfPages; p++) pageObjIds.push(currentObjId++);

        const streamObjIds = [];
        for (let p = 0; p < totalPdfPages; p++) streamObjIds.push(currentObjId++);

        const fontF1ObjId = currentObjId++; // Helvetica
        const fontF2ObjId = currentObjId++; // Helvetica-Bold

        const pdfObjects = [];

        pdfObjects.push({
          id: catalogObjId,
          content: `${catalogObjId} 0 obj\n<< /Type /Catalog /Pages ${pagesObjId} 0 R >>\nendobj`
        });

        const kidsRef = pageObjIds.map(id => `${id} 0 R`).join(' ');
        pdfObjects.push({
          id: pagesObjId,
          content: `${pagesObjId} 0 obj\n<< /Type /Pages /Kids [${kidsRef}] /Count ${totalPdfPages} >>\nendobj`
        });

        for (let p = 0; p < totalPdfPages; p++) {
          pdfObjects.push({
            id: pageObjIds[p],
            content: `${pageObjIds[p]} 0 obj\n<< /Type /Page /Parent ${pagesObjId} 0 R /MediaBox [0 0 612 792] /Contents ${streamObjIds[p]} 0 R /Resources << /Font << /F1 ${fontF1ObjId} 0 R /F2 ${fontF2ObjId} 0 R >> >> >>\nendobj`
          });
        }

        for (let p = 0; p < totalPdfPages; p++) {
          const strData = pageStreams[p];
          const streamLen = new TextEncoder().encode(strData).length;
          pdfObjects.push({
            id: streamObjIds[p],
            content: `${streamObjIds[p]} 0 obj\n<< /Length ${streamLen} >>\nstream\n${strData}\nendstream\nendobj`
          });
        }

        pdfObjects.push({
          id: fontF1ObjId,
          content: `${fontF1ObjId} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj`
        });
        pdfObjects.push({
          id: fontF2ObjId,
          content: `${fontF2ObjId} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj`
        });

        pdfObjects.sort((a, b) => a.id - b.id);

        let pdf = '%PDF-1.4\n';
        const offsets = {};
        for (const obj of pdfObjects) {
          offsets[obj.id] = pdf.length;
          pdf += obj.content + '\n';
        }

        const xrefOffset = pdf.length;
        const totalCount = currentObjId;
        pdf += `xref\n0 ${totalCount}\n`;
        pdf += `0000000000 65535 f \n`;
        for (let id = 1; id < totalCount; id++) {
          pdf += `${String(offsets[id] || 0).padStart(10, '0')} 00000 n \n`;
        }
        pdf += `trailer\n<< /Size ${totalCount} /Root ${catalogObjId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

        return new Response(pdf, {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="VigyanSathi-Quiz-Report-${name.replace(/\s+/g, '_')}.pdf"`
          }
        });
      }

              // 404 Route Not Found

      return new Response(JSON.stringify({ error: "Not Found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });

    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }
  }
};
