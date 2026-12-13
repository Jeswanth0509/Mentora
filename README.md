# MENTORA

**Understand deeply. Learn intelligently.**

MENTORA turns a student's own study material into a tutor that checks real understanding. Built for the Edvinci Build with AI hackathon (PS-01: AI for Learning).

You upload a PDF or paste notes. MENTORA asks questions that test understanding, grades your written answers against *your* material, shows exactly which pages the feedback comes from, tells you honestly when something is not in the material, and tracks the topics that need more practice.

## Main features

- **Study material:** PDF upload (20 MB, validated, text extracted page by page) or pasted notes. Persistent library with a text viewer and deletion.
- **Understanding-based questions:** explain, why, what if, find the mistake, apply; three difficulty levels; English or Hindi.
- **Source-grounded evaluation:** score out of 10, correct points, missing points, misconceptions, unsupported claims, improvement tip, and source passages with real PDF page numbers. A point only earns credit if it cites evidence the server can verify.
- **Honest about gaps:** a topic the material does not cover returns "insufficient evidence" (no AI call, no invented answer).
- **Weak topics and targeted practice:** a topic is flagged after at least two answers averaging 5/10 or lower, or two low scores in a row, with a plain-language reason. *Practice this topic* opens a fresh question on the same material and topic.
- **Progress:** answers evaluated, average score, topics practised, score trend (3+ answers) and recent activity, all from stored evaluations. No demonstration data anywhere.

## Technology stack

Frontend: React 19, Vite, TypeScript, React Router, Tailwind CSS v4, lucide-react.
Backend: Node.js 22+, Express 5, TypeScript (run with `tsx`), multer, `pdfjs-dist`, `@google/genai` (official Google Gen AI SDK).
Storage: local JSON and PDF files (no database). Tests: Node's built-in test runner.

## Architecture

```
Browser (React)  ──/api──▶  Express server (one Node process)
                              ├─ routes/        materials, tutor, analytics
                              ├─ services/
                              │    pdfExtractor      pdfjs-dist, page by page
                              │    textChunker       ~900-char overlapping chunks, one page each
                              │    retrievalService  BM25 keyword ranking, one material at a time
                              │    geminiService     the ONLY place that talks to Gemini
                              │    tutorService      prompts, validation, source checking, score guards
                              │    analyticsService  weak-topic rule, summaries
                              │    *Storage          atomic JSON/file storage
                              └─ serves the built React app in production
Storage folder: data/{materials,questions,attempts}.json, data/texts/*.json, uploads/*.pdf
```

How a question and an answer flow:

1. The server retrieves at most 5 passages from the selected material for the topic. If most of the topic's key terms are not in them, it returns *insufficient evidence* without calling Gemini.
2. Gemini writes a question from those passages. Expected concepts and evidence stay on the server.
3. The browser sends only a question id and the answer. The server asks Gemini to grade against the stored evidence, then validates the reply: whole-number score 0-10, every cited passage id must exist in the stored evidence, points without a verified source are discarded, and score caps apply (no verified correct point: at most 3; a verified misconception: at most 7).
4. A successful evaluation is saved as a learning attempt (scores and counts only, not your answer text), which feeds Weak Topics and Progress.

Uploaded documents and answers are treated as untrusted data (escaped and delimited in the prompt). The Gemini key exists only on the server.

## Local setup (macOS)

Requires Node.js 22 or newer.

```bash
npm install
cp server/.env.example server/.env     # then edit server/.env
npm run dev                            # API on :8787, frontend on :5173
```

Open http://localhost:5173. Create a Gemini key at https://aistudio.google.com/apikey and put it in `server/.env` (this file is git-ignored and never shipped):

```
GEMINI_API_KEY=<your key>
GEMINI_MODEL=gemini-3.8-flash
```

Without a key the library still works and the tutor page explains that AI is not configured. `GEMINI_MODEL` is optional; the default is `gemini-3.8-flash`. To change the model, edit it in `server/.env` and restart. Never use a `VITE_` prefix for the key.

### Environment variables

`server/.env.example` lists every variable with comments. The important ones:

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Gemini key (secret, server only). Required in production. |
| `GEMINI_MODEL` | Model id (default `gemini-3.8-flash`). |
| `MENTORA_STORAGE_DIR` | One folder for all data and uploads. Point it at a persistent disk when deployed. |
| `PORT` | Server port (hosts set it; default 8787). |
| `NODE_ENV=production` | Serve the built frontend and validate configuration at startup. |
| `RATE_LIMIT_PER_MINUTE`, `TRUST_PROXY` | Limiter for uploads/AI calls (default 60 and 1 in production). |
| `MENTORA_ALLOW_NO_AI` | `1` allows production to start without a key. |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Frontend and backend together (development) |
| `npm run dev:web` / `npm run dev:server` | One side only |
| `npm run build` | Type-check frontend and backend, build the frontend into `dist/` |
| `npm start` | Production server (serves `dist/` and the API on one port) |
| `npm test` | All backend tests (124). Gemini is mocked: no key, no paid calls |
| `npm run test:gemini` | One minimal **real** Gemini request (skips if no key) |
| `npm run lint` | Oxlint |
| `npm run typecheck:server` | Type-check the backend |
| `npm run sample:pdf` | Create two 10-page sample PDFs and a sample text file in `sample-output/` |

## Production build and deployment

```bash
npm run build
npm start        # http://localhost:8787 (set PORT / GEMINI_API_KEY / MENTORA_STORAGE_DIR as needed)
```

`render.yaml` and **`DEPLOYMENT.md`** describe deploying as one Node web service (for example on Render), including the persistent-disk requirement, secrets, environment variables and a free-tier warning. Nothing has been deployed by me.

## Testing

- `npm test` runs the automated suites: materials and PDF upload (Session 2), retrieval and tutor (3), analytics and weak topics (4), the five judge scenarios, production behaviour (static serving, startup checks, rate limiting) and browser error messages.
- `docs/ACCEPTANCE_TESTS.md` lists the five hackathon judge tests with steps, expected results, what is automated and what still needs a manual browser run with a real key.
- Not covered by automation: the React screens in a real browser and the quality of real Gemini output (including Hindi).

## Demonstration

See **`DEMO_GUIDE.md`**: a 3-5 minute script, sample material (`npm run sample:pdf`), expected outcomes and an honest fallback if the AI is unavailable.

## Known limitations

- Retrieval is keyword-based (BM25, no embeddings). A topic worded very differently from the material, or typed in Hindi for English notes, may be reported as not covered.
- Scanned PDFs are rejected (no OCR); columns and tables may extract in an odd order.
- Grading comes from Gemini and can be imperfect; validation prevents unsupported credit but cannot judge whether a cited passage truly supports a point.
- Hindi is supported for questions and feedback; interface labels stay in English, and Hindi wording quality has not been reviewed by a Hindi speaker.
- Single shared library, **no authentication**. On a public URL anyone can use your Gemini quota (a per-IP limiter helps but is not a substitute) and see all materials.
- Local file storage for one instance: it needs a persistent disk when deployed and is not suited to multiple instances.
- Analytics exist only for answers evaluated since Session 4.
- The React screens have not been verified in a real browser by me; mobile layouts in particular need a manual check.
- No Content-Security-Policy header is set (basic security headers are). Fonts load from Google Fonts with system-font fallback.

## More documentation

`DEPLOYMENT.md`, `DEMO_GUIDE.md`, `docs/PRODUCT_SPEC.md`, `docs/ACCEPTANCE_TESTS.md`, `docs/SESSION_LOG.md`.
