# MENTORA product spec

## Objective
Turn any study material into a tutor that checks real understanding (PS-01, Edvinci AI Hackathon 2026).

## Target audience
Students, university learners and working professionals.

## Six mandatory requirements
1. Upload PDF or paste plain-text study material.
2. Generate questions that test actual understanding.
3. Evaluate free-text answers with scores, correct points, missing points and source references.
4. Track weak topics and provide targeted practice.
5. Detect questions outside the uploaded material and say so honestly.
6. Support at least two languages for questions and feedback.

## Screens
- **Dashboard** (`/dashboard`): greeting, activity stats, recent materials, weak topics, Start Learning and Upload Material actions.
- **My Library** (`/library`): PDF dropzone, text input, material list with status, delete with confirmation.
- **Learning Session** (`/tutor`): topic, question and category, answer box, language selector, progress, source panel, feedback area.
- **Weak Topics** (`/progress`): topics ranked by understanding, attempt counts, practice action.

## Roadmap
| Session | Goal |
| --- | --- |
| 1 | Frontend foundation with demo data (done) |
| 2 | Express backend, local persistence, PDF and text ingestion, connected Library (done) |
| 3 | Gemini via backend, lightweight retrieval, grounded question generation and evaluation with source references (done) |
| 4 | Learning-attempt storage, real weak-topic detection, targeted practice, real Progress and Dashboard (done) |
| 5 | Final integration, production readiness, deployment configuration, acceptance tests, demo guide (done; manual browser verification still pending) |

## Guardrails
- Never expose or commit an API key; Gemini is called server-side only.
- Never present demo data or placeholder feedback as real results.
- Say plainly when a question is not covered by the uploaded material.
- Label anything not yet connected as such.
- Keep scope per session; avoid over-engineering.

## Session 2 additions

- **Ingestion:** PDFs (max 20 MB) are validated by extension, MIME type and file signature, then text is extracted per page and stored with page numbers. Pasted text (max 500,000 characters) is stored as-is.
- **Honesty about limits:** scanned or image-only PDFs are rejected with a clear message (no OCR yet); PDFs with some empty pages are marked "Partly extracted".
- **Storage:** local files only (`server/data` metadata and text, `server/uploads` original PDFs). Single-user prototype storage, not production-grade, no authentication.
- **Data shape for Session 3:** each material has `text` plus `pages: [{ pageNumber, text }]` (null for pasted text) so questions and feedback can cite page numbers. No chunking or embeddings yet.

## Session 3 additions

- **AI tutor:** pick a material, topic, question type (explain, why, what if, find the mistake, apply), difficulty and language (English or Hindi); get one understanding-based question; write an answer; receive a score out of 10, verdict, correct points, missing points, misconceptions, unsupported claims, an improvement tip and source references with PDF page numbers.
- **Grounding:** all questions and grades come from passages retrieved from the selected material only (BM25 keyword retrieval on the server, no embeddings). Expected concepts and evidence stay on the server; the browser sends only a question id and the answer.
- **Honesty:** if the material does not cover the topic, or the model cannot support a reliable answer, MENTORA says so and suggests topics found in the material. It never answers from general knowledge.
- **Safety:** uploaded documents and student answers are treated as untrusted data and escaped inside delimited prompt blocks; the model's JSON is validated; scores are capped by server rules; source references are mapped by the server so page numbers cannot be invented.
- **Privacy:** the Gemini key lives only in `server/.env`. Student answers are not stored or logged.
- **Known gaps:** keyword retrieval can miss paraphrased topics; no answer history yet; Hindi output quality depends on the model and has not been reviewed by a Hindi speaker.

## Session 4 additions

- **Learning attempts:** each successfully evaluated answer is stored (ids, topic, question type, difficulty, language, score, verdict, point counts, timestamp). Answer text is not stored. Failed or insufficient-evidence evaluations are never recorded; a question is recorded once.
- **Weak-topic rule (configurable in one place):** needs more practice when a topic has at least 2 answers with an average of 5/10 or lower, or its latest 2 answers in a row scored 5/10 or lower. One answer is "not enough practice yet". Topics from different materials are never merged. No "mastery" claims.
- **Weak Topics page** (`/weak-topics`): topics needing practice with average, answers, latest score, trend, material, last practised date, a plain-language reason and a Practice button; empty, loading, error and "not enough data" states.
- **Targeted practice:** reuses the existing question and evaluation endpoints. Opens the Learning Session on the right material and topic with a fresh grounded question; saves the attempt; shows the updated topic status; difficulty can be changed; honest "not covered" message when evidence is missing.
- **Progress page** (`/progress`): evaluated answers, average score, topics practised, topics needing practice, a score-trend chart (plain SVG, only with at least 3 answers) and recent activity.
- **Dashboard:** real material count, answers evaluated, average score, topics needing practice and recent activity. The demonstration data and the streak were removed.
- **Responsible design:** supportive wording ("Needs more practice", "Going well"); reasons are explained; improvement is acknowledged without inventing achievements; deleting a material deletes its learning records.
- **Security:** analytics are computed on the server from stored records; the browser cannot create attempts or scores; no answer text is stored or logged.

## Session 5 additions

- **Production mode:** one Node service serves the built React app and the API (`npm run build`, `npm start`). Startup validates configuration (Gemini key, port, built frontend, writable storage) and refuses to start with a clear message instead of failing later.
- **Deployment-ready storage:** `MENTORA_STORAGE_DIR` points all data and uploads at a persistent disk. No machine-specific paths.
- **Abuse protection for public URLs:** in-memory per-IP limiter on uploads and AI calls, basic security headers, graceful shutdown.
- **Documentation:** `DEPLOYMENT.md` (including honest persistent-storage and free-tier notes), `DEMO_GUIDE.md` (3-5 minute script and honest fallback), `docs/ACCEPTANCE_TESTS.md` (the five judge tests, automated vs manual).
- **Demo material:** `npm run sample:pdf` creates two original 10-page PDFs and a sample text file.
- **Bug fixes found in the audit:** retrying a failed evaluation now uses the current answer text; a slow AI response is reported as a timeout rather than "server not reachable"; error text no longer assumes a local dev server.
