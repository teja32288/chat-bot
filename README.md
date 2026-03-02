# Gemini Chat Backend

Minimal Express backend for your chat UI, using Gemini API safely from server-side code.

## 1) Setup

1. Copy `.env.example` to `.env`
2. Put your API key in `.env`:

```env
GEMINI_API_KEY=your_real_key
PORT=3000
```

3. Install and run:

```bash
npm install
npm run dev
```

Open: `http://localhost:3000`

## 2) API Endpoint

`POST /chat`

Request body:

```json
{
  "convo_id": "default",
  "message": "Hello",
  "model": "gemini-2.5-flash",
  "system": "You are a helpful assistant",
  "files_context": "optional extra context"
}
```

Response:

```json
{
  "reply": "...",
  "convo_id": "default",
  "model": "gemini-2.5-flash"
}
```

## 3) Notes

- Conversation history is stored in memory by `convo_id`.
- API key is never exposed to the browser.
- Restarting the server clears in-memory conversation history.

## 4) Deploy on Vercel

This repo is prepared for Vercel with:
- `api/chat.js` (serverless Gemini API)
- `api/health.js`
- `vercel.json` rewrites (`/chat` -> `/api/chat`, `/health` -> `/api/health`)

### Deploy steps

1. Login and deploy:

```bash
npx vercel
```

2. In Vercel project settings, add environment variable:

- `GEMINI_API_KEY` = your real key

3. Redeploy to production:

```bash
npx vercel --prod
```

After deploy, open your Vercel URL and the frontend will keep calling `/chat` normally.
