# MENTORA

**Understand deeply. Learn intelligently.**

MENTORA is an AI-powered learning app built for the Edvinci AI Hackathon 2026 (problem statement PS-01). It turns your own study material into a tutor that asks understanding-based questions, grades your written answers against the source, and shows exactly which pages the feedback comes from.

## Current status: Session 4 of 5 (weak-topic tracking and targeted practice)

| Route | Screen | Data |
| --- | --- | --- |
| `/dashboard` | Overview, recent materials, topics needing practice, recent activity | Real |
| `/library` | Upload PDF, paste text, view extracted text, delete | Real |
| `/tutor` | Choose material, topic, type, difficulty, language; answer; evaluation; practice mode | Real (Gemini, grounded in your material) |
| `/weak-topics` | Topics that need more practice, with reasons, and a Practice button | Real (from your evaluated answers) |
| `/progress` | Answers evaluated, average score, topics practised, score trend, recent activity | Real (from your evaluated answers) |

Nothing in the app is demonstration data any more. Numbers only appear when they are backed by stored, evaluated answers.

**Not built yet:** OCR for scanned PDFs, authentication, cloud storage, spaced repetition.

> **Storage note:** documents, extracted text, generated questions and learning attempts are plain local files (`server/data`, `server/uploads`). This is single-user prototype storage, not production-grade. Deleting a material also deletes its questions and learning records.

## Tech stack

Frontend: Vite, React 19, TypeScript, React Router, Tailwind CSS v4, lucide-react.
Backend: Node.js 22+, Express 5, TypeScript (run with `tsx`), multer, `pdfjs-dist`, `@google/genai` (official Google Gen AI SDK).

## Setup (macOS)

```bash
npm install
cp server/.env.example server/.env     # then edit server/.env
npm run dev                            # API on :8787, frontend on :5173
```

Open http://localhost:5173.

### Gemini configuration

All AI calls happen in the backend. The browser never sees the key.

1. Create a key at https://aistudio.google.com/apikey.
2. Put it in **`server/.env`** (this file is ignored by Git and excluded from the ZIP):

   ```
   GEMINI_API_KEY=<your key>
   GEMINI_MODEL=gemini-3.8-flash
   ```
3. Restart the backend. The startup log says whether a key was detected (it never prints the key).

`GEMINI_MODEL` is optional. If it is missing, MENTORA uses `gemini-3.8-flash`, the current stable Flash model according to the [Gemini models page](https://ai.google.dev/gemini-api/docs/models). To change the model, set `GEMINI_MODEL` in `server/.env` (for example `gemini-3.6-flash`, or the cheaper `gemini-3.5-flash-lite`) and restart. `gemini-2.5-flash` is deprecated. Without a key the Library still works, and the tutor page explains that AI is not configured.

Never use a `VITE_` prefix for the key and never commit `server/.env`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Frontend and backend together |
| `npm run dev:web` / `npm run dev:server` | One side only |
| `npm run start:server` | Backend without file watching |
| `npm run build` | Type-check (frontend and backend) and build the frontend |
| `npm run lint` | Oxlint |
| `npm run typecheck:server` | Type-check the backend |
| `npm test` | All backend tests (79). Gemini is mocked, so no key and no paid calls |
| `npm run test:gemini` | One minimal **real** Gemini request (skips if no key is configured) |

## How the tutor works

1. **Retrieval (on the server, no embeddings).** The selected material's text is split into chunks of about 900 characters with 150 characters of overlap, ending on sentence or word boundaries. PDF chunks never cross a page boundary, so each carries one exact page number. Pasted text is labelled "Pasted notes". Chunks are ranked for the student's topic with BM25 (a deterministic keyword score, with light stemming). Only that one material is ever searched. At most 5 passages (about 5,000 characters) go to Gemini.
2. **Evidence check.** If fewer than 60% of the topic's key terms appear in the best passages, MENTORA returns "insufficient evidence" without calling Gemini and suggests topics found in the material. It does not answer from general knowledge.
3. **Question.** Gemini receives the passages and writes one question, a learning objective, expected concepts and the ids of the supporting passages. The expected concepts and evidence stay on the server in `server/data/questions.json` (latest 300 questions).
4. **Evaluation.** The browser sends only `questionId` and the answer. The server loads the stored evidence and expected concepts and asks Gemini for a score out of 10, correct points, missing points, misconceptions, unsupported claims, an improvement tip and encouragement. The reply is validated before it is returned.

### How source references work

Gemini only ever cites short passage ids (`P1`, `P2`, ...). The server maps each id to the real label and page number stored when the passage was retrieved ("Page 6" or "Pasted notes") and attaches the excerpt itself. Unknown ids are dropped, so the AI cannot invent a page number or a quotation.

### Hallucination and injection safeguards

- Trusted instructions are kept in the system instruction. Student input and document text are in separate delimited blocks, with `<` and `>` escaped so they cannot close a block, and the model is told they are data, not instructions.
- The model is told to use only the supplied passages and to report insufficient evidence when they are not enough.
- Server-side rules apply after the model answers: scores must be whole numbers from 0 to 10; invalid or malformed replies are rejected (one retry only). Every passage id the model cites is checked against the question's stored evidence. A "correct point" with no verified source is discarded and earns no credit, a misconception without a verified source is shown only as an unverified statement, and then the caps are applied to the validated points: no verified correct point caps the score at 3, a verified misconception caps it at 7.

## Learning attempts and weak topics

**Attempts.** After every *successful* evaluation the server saves one record in `server/data/attempts.json`: material id, question id, topic, question type, difficulty, language, score, verdict, counts of correct points / missing points / misconceptions, and a timestamp. It does **not** store your answer text. Failed requests, abandoned questions and "insufficient evidence" results are never recorded, and a question can only be recorded once (resubmitting it does not add another attempt). The score is the server-validated evaluation result; the browser cannot submit scores or attempts.

**Topics.** Attempts are grouped by material and topic. Spelling variants inside one material ("Page fault", "page faults") are grouped; the same topic name in two different materials is kept separate.

**Weak-topic rule** (all thresholds live in `analyticsConfig` in `server/src/config.ts`):

- Fewer than 2 answers on a topic: *Not enough practice yet*. One low score never flags a topic.
- *Needs more practice* when the topic has at least 2 answers and an average of 5/10 or lower, **or** its most recent 2 answers in a row each scored 5/10 or lower.
- Otherwise: *Going well*. MENTORA never calls a topic "mastered".
- A topic leaves the weak list as soon as the rule no longer holds. If your latest answer is better than the one before, the explanation says so.
- Each topic also shows attempts, average, latest and previous score, trend (improving / steady / dipped recently), recent scores and last practised date, plus a plain-language reason.

**Targeted practice.** *Practice this topic* opens `/tutor?practice=1&material=<id>&topic=<topic>`. The Learning Session selects that material and topic, calls the normal question endpoint for a fresh question (your chosen language, with page references), evaluates your answer with the normal evaluation endpoint, saves the attempt, and shows how the topic now stands. You can change difficulty and ask for another question. If the material does not cover the topic, MENTORA says so instead of inventing a question.

## API

Responses are `{ "data": ... }` or `{ "error": { "code", "message" } }`.

| Method and path | Purpose |
| --- | --- |
| `GET /api/health` | Health check |
| `GET /api/materials`, `POST /api/materials/upload`, `POST /api/materials/text`, `GET /api/materials/:id`, `DELETE /api/materials/:id` | Material management (Session 2) |
| `GET /api/tutor/status` | Whether AI is configured and which model (never the key) |
| `GET /api/tutor/topics/:materialId` | Topic suggestions taken from the material |
| `POST /api/tutor/questions` | `{ materialId, topic, questionType, difficulty, language }` → question or insufficient evidence |
| `POST /api/tutor/evaluate` | `{ questionId, answer }` → evaluation (plus `attemptRecorded` and `topicProgress`) or insufficient evidence |
| `GET /api/analytics/summary` | Totals: answers evaluated, average score, topics practised, topics needing practice |
| `GET /api/analytics/topics` | Every practised topic with status, reason and statistics |
| `GET /api/analytics/weak-topics` | Only topics that need more practice, weakest first |
| `GET /api/analytics/materials/:materialId` | Summary and topics for one material |
| `GET /api/analytics/activity?limit=` | Recent evaluated answers and score series (limit 1 to 50) |

Question types: `explain`, `why`, `what_if`, `find_mistake`, `apply`. Difficulties: `easy`, `medium`, `hard`. Languages: `en`, `hi`. Limits: topic 120 characters, answer 4,000 characters.

## Current limitations

- Retrieval is keyword-based. A topic worded very differently from the material (or typed in Hindi for English notes) may be reported as not covered.
- Scanned PDFs are rejected (no OCR). Columns and tables may extract in an odd order.
- Analytics only reflect answers evaluated since Session 4; earlier answers were not stored.
- Topics are free text, so very different wordings of the same idea are tracked separately.
- Quality depends on the Gemini model. Evaluations are grounded and validated but can still be imperfect.
- Single-user local storage with no authentication.

See `docs/PRODUCT_SPEC.md` and `docs/SESSION_LOG.md`.
