const conversations = new Map();

function getTextFromGeminiResponse(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .map((part) => part?.text || '')
    .join('')
    .trim();
}

async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }

  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body);
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Server is missing GEMINI_API_KEY' });
    }

    const bodyInput = await parseJsonBody(req);

    const {
      convo_id = 'default',
      message,
      model = 'gemini-2.5-flash',
      system = '',
      files_context = ''
    } = bodyInput || {};

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'message is required' });
    }

    const history = conversations.get(convo_id) || [];

    const prompt = files_context
      ? `Use this context if relevant:\n\n${files_context}\n\nUser message: ${message}`
      : message;

    const nextContents = [
      ...history,
      {
        role: 'user',
        parts: [{ text: prompt }]
      }
    ];

    const requestBody = {
      contents: nextContents
    };

    if (system && typeof system === 'string' && system.trim()) {
      requestBody.systemInstruction = {
        parts: [{ text: system.trim() }]
      };
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      const errMessage = data?.error?.message || 'Gemini API request failed';
      return res.status(geminiRes.status).json({ error: errMessage, details: data });
    }

    const reply = getTextFromGeminiResponse(data) || 'No response text returned by model.';

    conversations.set(convo_id, [
      ...nextContents,
      {
        role: 'model',
        parts: [{ text: reply }]
      }
    ]);

    return res.status(200).json({ reply, convo_id, model });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Unexpected server error' });
  }
}
