/**
 * backend-ai-game — Game quiz generator worker
 *
 * Hosts a Cloudflare Workers AI endpoint that generates MCQ questions for games.
 * GET /game?topic=...&subject=...&count=...
 *
 * Deploy on a separate Cloudflare account, then point the frontend at it
 * via VITE_GAME_API_URL (default: http://localhost:8790).
 */

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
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
    throw new Error('AI generated response could not be parsed as valid JSON questions.');
  }
};

const AI_MODELS = ['@cf/meta/llama-3.2-3b-instruct', '@cf/meta/llama-3.1-8b-instruct'];

const extractAIResponseText = (aiResponse) => {
  if (!aiResponse) return '';
  if (typeof aiResponse === 'string') return aiResponse;
  if (typeof aiResponse.response === 'string' && aiResponse.response.trim()) return aiResponse.response;
  const res = aiResponse.result;
  if (res) {
    if (typeof res === 'string' && res.trim()) return res;
    if (typeof res.response === 'string' && res.response.trim()) return res.response;
  }
  if (typeof aiResponse.output === 'string' && aiResponse.output.trim()) return aiResponse.output;
  if (Array.isArray(aiResponse.outputs) && aiResponse.outputs[0] && typeof aiResponse.outputs[0].text === 'string' && aiResponse.outputs[0].text.trim()) return aiResponse.outputs[0].text;
  return '';
};

const runAIQuestions = async (env, messages) => {
  let lastErr = null;
  for (const model of AI_MODELS) {
    try {
      const aiResponse = await env.AI.run(model, { messages, max_tokens: 5000 });
      const text = extractAIResponseText(aiResponse);
      if (text) return text;
      lastErr = new Error(`Empty AI response from ${model}`);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('Empty AI response');
};

const fallbackQuestions = (subject, topic) => {
  const s = subject || 'Science';
  const t = topic || 'General';
  return [
    {
      question: `Which of the following best describes "${t}" in ${s}?`,
      options: ['The correct scientific definition', 'An unrelated everyday term', 'A historical myth'],
      correct: 0,
    },
    {
      question: `What is the SI unit most relevant to ${t} in ${s}?`,
      options: ['Kilogram / Meter / Second', 'Ampere / Mole / Kelvin', 'None of the above'],
      correct: 2,
    },
    {
      question: `In ${s}, which statement about "${t}" is TRUE?`,
      options: ['It follows known scientific laws', 'It is purely random', 'It cannot be studied'],
      correct: 0,
    },
    {
      question: `How is "${t}" typically measured in ${s}?`,
      options: ['By observation and instruments', 'By guessing', 'By belief alone'],
      correct: 0,
    },
    {
      question: `Which branch of ${s} studies "${t}" most directly?`,
      options: ['The correct branch', 'History', 'Geography'],
      correct: 0,
    },
  ];
};

const fallbackOneWordQuestions = (subject, topic) => {
  void subject;
  void topic;
  return [
    { question: 'What is the SI unit of force?', answer: 'newton', options: ['Joule', 'Pascal', 'Watt'] },
    { question: 'Which planet is known as the Red Planet?', answer: 'mars', options: ['Venus', 'Jupiter', 'Saturn'] },
    { question: "Which gas makes up about 78% of Earth's atmosphere?", answer: 'nitrogen', options: ['Oxygen', 'Carbon dioxide', 'Hydrogen'] },
    { question: 'What is the unit of electric current?', answer: 'ampere', options: ['Volt', 'Ohm', 'Watt'] },
    { question: 'What is the speed of an object in a specific direction called?', answer: 'velocity', options: ['Acceleration', 'Momentum', 'Distance'] },
  ];
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (url.pathname === '/game' || url.pathname === '/api/game') {
      const topic = (url.searchParams.get('topic') || '').trim();
      const subject = (url.searchParams.get('subject') || '').trim();
      const count = parseInt(url.searchParams.get('count') || '5', 10) || 5;

      const prompt = `Nepal Class 11/12 ${subject || 'Science'} CDC syllabus. Topic: ${topic || 'General Science'}. Generate EXACTLY ${count} multiple choice questions for a game. Each question MUST have exactly 3 options. Return ONLY a valid JSON array of objects with keys: "question" (string), "options" (array of exactly 3 strings), and "correct" (integer 0, 1, or 2 — the index of the right answer).`;

      const systemMessage = {
        role: 'system',
        content: `You are an expert science quiz generator for Nepal CDC Class 11 & 12 syllabus.
CRITICAL RULES:
1. Output EXACTLY ${count} complete questions. Do NOT stop early.
2. Return ONLY a valid JSON array of objects.
3. Keys MUST be: "question", "options", "correct".
4. "options" MUST be an array of EXACTLY 3 option strings.
5. "correct" MUST be an integer 0, 1, or 2.
6. Do NOT include markdown fences, intro text, or commentary. Raw JSON array only.
QUALITY RULES (very important):
7. Every question MUST be a concrete, factual, curriculum-based question with ONE unambiguous correct answer (e.g. "What is the SI unit of force?"). Prefer formulas, definitions, units, laws, named processes, and specific quantities.
8. The 3 options MUST be distinct, plausible, and similar in kind to the correct answer (same unit, same type of term). Shuffle the correct answer among the options randomly.
9. NEVER write vague, opinion, or self-referential questions such as "What is this topic about?", "What did you learn?", "Which answer is correct?", or questions whose answer is the question itself. NEVER reuse the exact wording of the question inside an option.
10. Do NOT number questions or start with "1.", "Q1", etc.`
      };

      try {
        const responseText = await runAIQuestions(env, [systemMessage, { role: 'user', content: prompt }]);
        let parsed = repairAndParseJSON(responseText);

        const cleanOpt = (s) => String(s || '').trim();
        const isGoodQ = (q) => {
          if (!q || typeof q.question !== 'string') return false;
          const question = q.question.trim();
          if (question.length < 8) return false;
          const opts = Array.isArray(q.options) && q.options.length === 3 ? q.options.map(cleanOpt) : [];
          if (opts.some(o => !o || o.length < 1)) return false;
          if (new Set(opts.map(o => o.toLowerCase())).size !== opts.length) return false;
          if (opts.some(o => o.length > 3 && question.toLowerCase().includes(o.toLowerCase()))) return false;
          return true;
        };

        const validQuestions = (parsed || [])
          .filter(isGoodQ)
          .map(q => ({
            question: q.question.replace(/\s+/g, ' ').trim(),
            options: q.options.map(cleanOpt),
            correct: (typeof q.correct === 'number' && q.correct >= 0 && q.correct <= 2) ? q.correct : 0,
          }));

        if (validQuestions.length === 0) {
          return new Response(JSON.stringify({
            ok: false,
            error: 'AI returned no valid 3-option questions. Try again.',
            questions: fallbackQuestions(subject, topic),
          }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        return new Response(JSON.stringify({ ok: true, questions: validQuestions, count: validQuestions.length }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      } catch (aiErr) {
        return new Response(JSON.stringify({
          ok: false,
          error: `Cloudflare Workers AI error: ${aiErr.message}`,
          questions: fallbackQuestions(subject, topic),
        }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    if (url.pathname === '/oneword' || url.pathname === '/api/oneword') {
      const topic = (url.searchParams.get('topic') || '').trim();
      const subject = (url.searchParams.get('subject') || '').trim();
      const count = parseInt(url.searchParams.get('count') || '5', 10) || 5;

      const prompt = `Nepal Class 11/12 ${subject || 'Science'} CDC syllabus. Topic: ${topic || 'General Science'}. Generate EXACTLY ${count} ONE-WORD answer questions for an arcade meteor quiz game. The player types the answer. Each question MUST be a proper question sentence whose answer is exactly ONE word (e.g. "What is the SI unit of force?" -> answer "newton"). Also give exactly 3 short distractor words. Return ONLY a valid JSON array of objects with keys: "question" (string), "answer" (string, ONE word only), and "options" (array of exactly 3 short distractor words that DO NOT include the answer).`;

      const systemMessage = {
        role: 'system',
        content: `You are an expert science quiz generator for Nepal CDC Class 11 & 12 syllabus.
CRITICAL RULES:
1. Output EXACTLY ${count} complete questions. Do NOT stop early.
2. Each "question" MUST be a proper, complete question sentence (e.g. "What is the SI unit of force?").
3. The "answer" MUST be a SINGLE WORD only. NO spaces, NO numbers, NO punctuation, NO symbols. Good examples: "newton", "oxygen", "mitochondria", "friction". The answer must NEVER repeat a key word from the question.
4. "options" MUST be an array of EXACTLY 3 short distractor words, all different from the answer.
5. Return ONLY a valid JSON array of objects with keys "question", "answer", "options".
6. Do NOT include markdown fences, intro text, or commentary. Raw JSON array only.
QUALITY RULES (very important):
7. Every question MUST be a concrete, factual, curriculum-based question with a SINGLE correct one-word answer (named formula, unit, law, element, process, or structure). Examples: "What is the SI unit of force?" -> "newton"; "Which gas do plants absorb during photosynthesis?" -> "carbon".
8. The 3 distractors MUST be plausible, related science words of the same type (never random letters or numbers), all different from the answer.
9. NEVER write vague, opinion, or self-referential questions such as "What is this topic about?" or questions whose answer is the question itself.
10. Do NOT number questions or start with "1.", "Q1", etc.`
      };

      try {
        const responseText = await runAIQuestions(env, [systemMessage, { role: 'user', content: prompt }]);
        let parsed = repairAndParseJSON(responseText);

        const cleanWord = (s) => String(s || '')
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        const isSingleWord = (w) => {
          if (!w || w.length < 2 || w.length > 24) return false;
          if (!/[a-z]/.test(w)) return false;
          if (w.includes('?')) return false;
          return w.split(/\s+/).length === 1;
        };

        const seenAnswers = new Set();
        const validQuestions = [];
        for (const q of (parsed || [])) {
          if (!q || typeof q.question !== 'string' || !q.question.trim()) continue;
          const answer = cleanWord(q.answer);
          if (!isSingleWord(answer) || seenAnswers.has(answer)) continue;
          seenAnswers.add(answer);
          validQuestions.push({
            question: q.question.replace(/\s+/g, ' ').trim(),
            answer,
            options: Array.isArray(q.options)
              ? q.options.map(cleanWord).filter(w => isSingleWord(w) && w !== answer).slice(0, 3)
              : [],
          });
        }

        // Top up with built-in single-word questions so the player always gets a full set
        const fb = fallbackOneWordQuestions(subject, topic);
        for (let i = 0; i < fb.length && validQuestions.length < count; i++) {
          if (!seenAnswers.has(fb[i].answer)) {
            seenAnswers.add(fb[i].answer);
            validQuestions.push(fb[i]);
          }
        }

        if (validQuestions.length === 0) {
          return new Response(JSON.stringify({
            ok: false,
            error: 'AI returned no valid one-word questions. Try again.',
            questions: fallbackOneWordQuestions(subject, topic),
          }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        return new Response(JSON.stringify({ ok: true, questions: validQuestions, count: validQuestions.length }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      } catch (aiErr) {
        return new Response(JSON.stringify({
          ok: false,
          error: `Cloudflare Workers AI error: ${aiErr.message}`,
          questions: fallbackOneWordQuestions(subject, topic),
        }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    return new Response(JSON.stringify({ error: 'Not found. Use /game?topic=...&subject=... or /oneword?topic=...&subject=...' }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  },
};