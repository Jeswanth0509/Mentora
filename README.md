# MENTORA

**Understand deeply. Learn intelligently.**

MENTORA is an AI-powered learning app built for the Edvinci AI Hackathon 2026 (problem statement PS-01). It turns your own study material into a tutor that asks understanding-based questions, grades your written answers against the source, and shows exactly which pages the feedback comes from.

## Current status: Session 3 of 5 (source-grounded AI tutor)

| Route | Screen | Data |
| --- | --- | --- |
| `/dashboard` | Overview, recent materials, weak-topic summary | Material count and recent materials are real; other figures are labelled demonstration data |
| `/library` | Upload PDF, paste text, view extracted text, delete | Real |
| `/tutor` | Choose material, topic, question type, difficulty and language; answer; get evaluation | Real (Gemini, grounded in your material) |
| `/progress` | Weak topics | Demonstration data (real tracking comes in Session 4) |

**Not built yet:** answer history and real weak-topic tracking, OCR for scanned PDFs, authentication, cloud storage.

> **Storage note:** documents, extracted text and generated questions are plain local files (`server/data`, `server/uploads`). This is single-user prototype storage, not production-grade.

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
| `npm test` | All backend tests. Gemini is mocked, so no key and no paid calls |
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
- Server-side rules apply after the model answers: scores must be whole numbers from 0 to 10; an answer with no correct point is capped at 3; an answer with a misconception is capped at 7; invalid or malformed replies are rejected (one retry only).

## API

Responses are `{ "data": ... }` or `{ "error": { "code", "message" } }`.

| Method and path | Purpose |
| --- | --- |
| `GET /api/health` | Health check |
| `GET /api/materials`, `POST /api/materials/upload`, `POST /api/materials/text`, `GET /api/materials/:id`, `DELETE /api/materials/:id` | Material management (Session 2) |
| `GET /api/tutor/status` | Whether AI is configured and which model (never the key) |
| `GET /api/tutor/topics/:materialId` | Topic suggestions taken from the material |
| `POST /api/tutor/questions` | `{ materialId, topic, questionType, difficulty, language }` → question or insufficient evidence |
| `POST /api/tutor/evaluate` | `{ questionId, answer }` → evaluation or insufficient evidence |

Question types: `explain`, `why`, `what_if`, `find_mistake`, `apply`. Difficulties: `easy`, `medium`, `hard`. Languages: `en`, `hi`. Limits: topic 120 characters, answer 4,000 characters.

## Current limitations

- Retrieval is keyword-based. A topic worded very differently from the material (or typed in Hindi for English notes) may be reported as not covered.
- Scanned PDFs are rejected (no OCR). Columns and tables may extract in an odd order.
- Answer history is not stored yet, so weak topics are still demonstration data.
- Quality depends on the Gemini model. Evaluations are grounded and validated but can still be imperfect.
- Single-user local storage with no authentication.

See `docs/PRODUCT_SPEC.md` and `docs/SESSION_LOG.md`.
