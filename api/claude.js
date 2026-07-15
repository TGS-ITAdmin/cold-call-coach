// Vercel serverless function — proxies chat/evaluation requests to Anthropic.
// The API key lives only in this server-side environment variable, never in the browser.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'Server is missing the ANTHROPIC_API_KEY environment variable. Set it in your Vercel project settings.' });
    return;
  }

  try {
    const { system, messages, max_tokens } = req.body || {};
    if (!messages) {
      res.status(400).json({ error: 'Missing "messages" in request body' });
      return;
    }

    const anthropicResp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-5',
        max_tokens: max_tokens || 1000,
        system: system,
        messages: messages
      })
    });

    const data = await anthropicResp.json();

    if (!anthropicResp.ok) {
      res.status(anthropicResp.status).json(data);
      return;
    }

    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: String(err && err.message ? err.message : err) });
  }
}
