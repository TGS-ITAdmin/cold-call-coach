# Cold Call Coach — AI Voice Role Play Trainer

Local-first practice tool for cold callers: live voice roleplay against an AI
customer, call recording, transcript, and evaluation against your Med Spa QA
scorecard. Built from your Conversation Library, Objection Handling Library,
and Quality Evaluation Form. Runs on Google Gemini's free API tier.

## What's in this repo

```
index.html        The entire app (UI, logic, and your imported scenarios/
                   objections/scorecard data — all embedded, no database).
api/chat.js        A Vercel serverless function. Holds your Gemini API key
                   server-side and proxies chat + evaluation requests to it.
                   The browser never sees the key.
package.json       Minimal project metadata.
.env.example       Template for the one environment variable you need.
```

Everything a trainee does — recordings, transcripts, evaluations, progress —
is stored in that trainee's own browser (IndexedDB). Nothing is stored on
the server. The server's only job is to safely relay two kinds of requests
to Gemini: "what does the AI customer say next" and "grade this completed
call against the scorecard."

## Deploy in 5 minutes

### 1. Get a free Gemini API key
Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey), sign
in with a Google account, and click **Create API Key**. No credit card
required. This uses Gemini's free tier (currently `gemini-2.5-flash`) —
generous for a small team testing, but it is rate-limited (requests per
minute and per day). If your team hits limits during heavy testing, Google
AI Studio shows your current quota and lets you enable billing later without
changing any code here.

### 2. Push this folder to GitHub
```bash
cd cold-call-coach
git init
git add .
git commit -m "Initial commit — Cold Call Coach"
git branch -M main
git remote add origin https://github.com/<your-org>/cold-call-coach.git
git push -u origin main
```

### 3. Import into Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import the GitHub repo.
2. Framework preset: choose **Other** (this is a static file + one
   serverless function — no build step needed).
3. Before deploying, add the environment variable:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** the key from step 1
   - Apply it to Production (and Preview, if you want PR previews to work too).
4. Click **Deploy**.

Vercel gives you an HTTPS URL immediately (e.g. `cold-call-coach.vercel.app`)
— HTTPS is required for microphone access, so this matters, not just cosmetic.

### 4. Share the link with your team
Send teammates the Vercel URL directly. No login is built into the app
itself, so anyone with the link can use it. If you want to restrict access,
the simplest option is Vercel's built-in **Password Protection** (Project
Settings → Deployment Protection) or **Vercel Authentication** to require
your team to sign into your Vercel org.

## Things worth knowing before your team tests it

- **Free tier limits.** Gemini's free tier caps requests per minute and per
  day (roughly 10-15 requests/minute, a few hundred/day on Flash, as of
  mid-2026 — check [ai.google.dev/pricing](https://ai.google.dev/pricing) for
  current numbers). Each turn of a call and each evaluation is one request.
  A handful of testers doing a few calls each should stay comfortably within
  it; a larger rollout may need Google billing enabled on the same key.
- **Browser support:** live voice calls need Chrome (desktop is most
  reliable) — Safari and Firefox don't support the Web Speech API this
  relies on for speech-to-text.
- **Data doesn't sync between testers.** Each person's calls, recordings,
  and progress dashboard live only in their own browser's local storage. If
  someone clears browser data or switches devices, that history is gone —
  there's a download button for transcripts/audio if they want to keep them.
- **Recorded audio is mic-only.** It captures the trainee's voice, not the
  AI's synthesized replies — full duplex recording of a synthesized voice
  isn't something browsers expose directly.
- **Free tier data use:** Google's free tier may use prompts/responses to
  improve their products (unlike paid tiers). If that matters for your
  training content, review [Gemini API terms](https://ai.google.dev/gemini-api/terms)
  before wider rollout.
- **Updating scenarios/objections/scorecard later:** the in-app Admin tab
  lets you re-upload new `.docx`/`.pdf` files without touching any code —
  changes are re-parsed in the browser and stored locally for that device
  only (they don't propagate to other testers automatically, since there's
  no shared server database in this version).

## Local testing before you deploy
```bash
npm i -g vercel
vercel dev
```
This runs the same serverless function locally at `http://localhost:3000`,
reading `GEMINI_API_KEY` from a `.env.local` file (copy `.env.example` to
`.env.local` and fill in your key).

## Switching back to Anthropic's Claude later
If the free tier's rate limits become a problem, swapping back to Claude is
a small change: replace `api/chat.js` with a version that calls
`https://api.anthropic.com/v1/messages` (headers: `x-api-key`,
`anthropic-version: 2023-06-01`) and set an `ANTHROPIC_API_KEY` environment
variable instead. `index.html` doesn't need to change either way, since it
just calls `/api/chat` and expects `{content: [{type:'text', text: '...'}]}`
back — that's what both proxy versions return.
