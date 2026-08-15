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
6. Do NOT include markdown fences, intro text, or commentary. Raw JSON array only.`
      };

      try {
        let aiResponse;
        try {
          aiResponse = await env.AI.run('@cf/meta/llama-3-8b-instruct', {
            messages: [systemMessage, { role: 'user', content: prompt }],
            max_tokens: 5000,
          });
        } catch (e1) {
          aiResponse = await env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
            messages: [systemMessage, { role: 'user', content: prompt }],
            max_tokens: 5000,
          });
        }

        const responseText = aiResponse.response || (typeof aiResponse === 'string' ? aiResponse : '');
        let parsed = repairAndParseJSON(responseText);

        const validQuestions = (parsed || [])
          .filter(q => q && q.question && Array.isArray(q.options) && q.options.length === 3)
          .map(q => ({
            question: q.question,
            options: q.options,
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

    return new Response(JSON.stringify({ error: 'Not found. Use /game?topic=...&subject=...' }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  },
};