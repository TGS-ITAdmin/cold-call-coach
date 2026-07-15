// Vercel serverless function — proxies chat/evaluation requests to Google's
// Gemini API (free tier). The API key lives only in this server-side
// environment variable, never in the browser.
//
// The frontend (app.js) was written against Anthropic's response shape
// ({ content: [{ type: 'text', text: '...' }] }), so this function translates
// in both directions: Anthropic-style request in, Gemini request out,
// Gemini response in, Anthropic-shaped response out. That means app.js
// doesn't need to know or care which model is actually running underneath.

const GEMINI_MODEL = 'gemini-2.5-flash'; // free-tier model as of mid-2026

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'Server is missing the GEMINI_API_KEY environment variable. Set it in your Vercel project settings.' });
    return;
  }

  try {
    const { system, messages, max_tokens } = req.body || {};
    if (!messages) {
      res.status(400).json({ error: 'Missing "messages" in request body' });
      return;
    }

    // Translate Anthropic-style {role:'user'|'assistant', content:'...'}
    // into Gemini-style {role:'user'|'model', parts:[{text:'...'}]}.
    const contents = messages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: typeof m.content === 'string' ? m.content : JSON.stringify(m.content) }]
    }));

    const body = {
      contents,
      generationConfig: {
        maxOutputTokens: max_tokens || 1000,
        temperature: 1.0
      }
    };
    if (system) {
      body.system_instruction = { parts: [{ text: system }] };
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
    const geminiResp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify(body)
    });

    const data = await geminiResp.json();

    if (!geminiResp.ok) {
      res.status(geminiResp.status).json(data);
      return;
    }

    const candidate = data.candidates && data.candidates[0];
    const text = candidate && candidate.content && candidate.content.parts
      ? candidate.content.parts.map(p => p.text || '').join('')
      : '';

    if (!text) {
      // Common cause: the safety filters blocked the response (finishReason SAFETY/RECITATION/etc).
      res.status(502).json({ error: 'Gemini returned no usable text', finishReason: candidate && candidate.finishReason, raw: data });
      return;
    }

    // Return in the Anthropic-shaped format the frontend expects.
    res.status(200).json({ content: [{ type: 'text', text }] });
  } catch (err) {
    res.status(500).json({ error: String(err && err.message ? err.message : err) });
  }
}
