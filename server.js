import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 3000);
const apiKey = process.env.GEMINI_API_KEY;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (!apiKey) {
  console.warn('Missing GEMINI_API_KEY. Add it to your .env file.');
}

app.use(express.json({ limit: '1mb' }));
app.use(express.static(__dirname));

const conversations = new Map();

function getTextFromGeminiResponse(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .map((part) => part?.text || '')
    .join('')
    .trim();
}

app.post('/chat', async (req, res) => {
  try {
    if (!apiKey) {
      return res.status(500).json({ error: 'Server is missing GEMINI_API_KEY' });
    }

    const {
      convo_id = 'default',
      message,
      model = 'gemini-2.5-flash',
      system = '',
      files_context = ''
    } = req.body || {};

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

    const body = {
      contents: nextContents
    };

    if (system && typeof system === 'string' && system.trim()) {
      body.systemInstruction = {
        parts: [{ text: system.trim() }]
      };
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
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

    return res.json({ reply, convo_id, model });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Unexpected server error' });
  }
});

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
