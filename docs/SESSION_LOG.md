# Session log

## Session 1 of 5: Frontend foundation

### Work completed
- Scaffolded Vite + React + TypeScript; configured Tailwind v4 via `@tailwindcss/vite`.
- Built four routes (`/dashboard`, `/library`, `/tutor`, `/progress`) plus a redirect from `/` and a 404 page.
- Responsive layout: desktop sidebar, mobile top bar with drawer.
- Reusable components under `src/components/{layout,dashboard,library,tutor,progress,common}`.
- Demonstration data kept in `src/data/sampleData.ts` and labelled in the UI.
- Docs: README, `.env.example`, product spec, this log.

### Files changed
All files are new. Main areas: `src/`, `docs/`, `README.md`, `.env.example`, `.gitignore`, `vite.config.ts`, `index.html`, `public/favicon.svg`.

### Commands executed
`npm create vite@latest mentora -- --template react-ts`, `npm install`, `npm install react-router-dom lucide-react tailwindcss @tailwindcss/vite`, `npm run build`, `npm run lint`, `git init`, `zip`.

### Tests performed
- `npm run build` (TypeScript + Vite): passed.
- `npm run lint`: passed.
- Dev server started and each route returned HTTP 200.
- Not performed: visual check in a real browser, responsive layouts at real device sizes, browser console check. Please check these manually.

### Known limitations
- No PDF parsing, AI, backend, persistence or authentication (by design).
- Library additions and deletions reset on refresh.
- Hindi question text is hand-written sample text.
- Git repository initialised and files staged, but the initial commit was not created because no Git identity was configured. Run `git config user.name` / `user.email`, then `git commit -m "chore: initialize MENTORA frontend foundation"`.
- Inter is loaded from Google Fonts; offline it falls back to system fonts.

### Next session (2)
Backend skeleton, server-side Gemini key handling, PDF text extraction, connect the Library to real processing.

## Session 2 of 5: Backend and document ingestion

### Work completed
- Express 5 + TypeScript backend in `server/` (health, upload, text, list, detail, delete), CORS for the local frontend, centralised JSON error handling, env-based port.
- PDF text extraction per page with `pdfjs-dist`; validation by extension, MIME type and `%PDF-` signature; 20 MB limit; OCR-needed PDFs rejected clearly; partially empty PDFs marked "partial".
- Local persistence: metadata index (`materials.json`, atomic writes, corruption-safe), extracted text (`texts/<id>.json`), originals (`uploads/<id>.pdf`). Server-generated UUID ids only; ids validated before any path is built.
- Frontend: Library connected to the API (real upload with progress, text saving, list, delete via backend, detail modal with page numbers, loading/empty/error states, no silent fallback to demo data). Dashboard shows the real material count and recent materials. Learning Session and Weak Topics still use labelled demonstration data.
- Scripts: `dev` (both), `dev:web`, `dev:server`, `start:server`, `build`, `lint`, `typecheck:server`, `test`. Vite proxies `/api` to the backend.
- Docs updated: README, `.env.example`, `.gitignore`, PRODUCT_SPEC, this log.

### Files changed
New: `server/` (src, tests, data/uploads placeholders), `src/api/materials.ts`, `src/hooks/useMaterials.ts`, `src/components/common/ErrorNotice.tsx`, `src/components/library/MaterialDetailModal.tsx`.
Modified: `src/pages/{LibraryPage,DashboardPage}.tsx`, `src/components/library/{UploadDropzone,TextInputPanel,MaterialList}.tsx`, `src/components/dashboard/RecentMaterials.tsx`, `src/components/common/StatusBadge.tsx`, `src/types/index.ts`, `src/data/sampleData.ts` (demo materials removed), `src/utils/format.ts`, `vite.config.ts`, `package.json`, `tsconfig.json`, `.gitignore`, `.env.example`, docs.

### Dependencies added
Runtime: `express`, `cors`, `multer`, `pdfjs-dist`. Dev: `tsx`, `concurrently`, `@types/express`, `@types/cors`, `@types/multer`.

### Tests performed
See the final report for exact results. Automated: 15 backend tests (`npm test`) covering health, PDF upload, text and page preservation, invalid and oversized files, image-only PDF, pasted text and validation, detail, list, path traversal, delete, restart persistence, corrupted index. Manual (real processes): upload through the Vite proxy, genuine backend restart, proxy error when the API is down. `npm run build`, `npm run lint`, `npm run typecheck:server`.
Not performed: any check in a real browser (no browser was available), so the Library UI interactions (progress bar, modal, toasts) and responsive layouts are untested.

### Known limitations
- No OCR; scanned PDFs are rejected. Layout-heavy PDFs (columns, tables) may extract in imperfect reading order.
- Single-user local file storage, no authentication, no file locking across multiple server processes.
- Password-protected PDFs are rejected.
- Uploaded files are held in memory during processing (fine at the 20 MB limit).
- Git commit not created (no Git identity configured in the build environment).

### Next session (3)
Server-side Gemini client using `GEMINI_API_KEY`, retrieval over stored page text, grounded question generation (four categories, English and Hindi), out-of-scope handling groundwork.

## Session 3 of 5: Source-grounded AI tutor

### Work completed
- Gemini integration in the backend only (`@google/genai` 3.9, default model `gemini-3.8-flash`, configurable via `GEMINI_MODEL`). Key read from `server/.env` (root `.env` as fallback), never logged or sent to the browser. Timeouts, bounded retries (one retry only when the model's JSON fails validation), and safe error mapping (not configured, quota, rejected key, unknown model, timeout, provider error).
- Retrieval: `textChunker.ts` (about 900-character overlapping chunks, PDF chunks stay within one page), `retrievalService.ts` (deterministic BM25 with light stemming, evidence-sufficiency check, topic suggestions from the material).
- `POST /api/tutor/questions`, `POST /api/tutor/evaluate`, `GET /api/tutor/topics/:materialId`, `GET /api/tutor/status`. Questions stored server-side (`questions.json`, capped at 300, removed when their material is deleted).
- Validation and guards on model output; source references mapped by the server; prompt-injection hardening; insufficient-evidence responses.
- Frontend: Learning Session rebuilt around the real workflow (material, topic with suggestions, type, difficulty, language, generate, answer, evaluation with sources). Loading, disabled, error-with-retry, empty and insufficient-evidence states. Demonstration questions and fake feedback removed.
- Docs, `server/.env.example`, `.gitignore` updated. `npm run test:gemini` added for one real request.

### Files changed
New: `server/src/services/{geminiService,textChunker,retrievalService,tutorService,questionStorage}.ts`, `server/src/routes/tutor.ts`, `server/src/types/tutor.ts`, `server/tests/{tutor,retrieval}.test.ts`, `server/tests/gemini.live.ts`, `server/.env.example`, `src/api/{client,tutor}.ts`, `src/components/tutor/{SetupPanel,QuestionCard,EvaluationResult,SourceList,Stepper,labels}`.
Modified: `server/src/{app,config,index}.ts`, `server/src/routes/materials.ts`, `server/src/services/materialStorage.ts`, `src/pages/TutorPage.tsx`, `src/api/materials.ts`, `src/types/index.ts`, `src/data/sampleData.ts`, topic links in Progress/Dashboard, `package.json`, `.gitignore`, `.env.example`, README and docs.
Removed: `src/components/tutor/{SourcePanel,FeedbackPlaceholder}.tsx` (demonstration-only).

### Dependencies added
`@google/genai`.

### Tests performed
See the final report for exact numbers. Automated and mocked (`npm test`): materials API (Session 2), chunking and retrieval, question generation, evaluation, validation, injection resistance, and the real Gemini SDK exercised against a local fake HTTP endpoint. No real Gemini call is made in `npm test`.
Real Gemini: NOT run in the build environment because `server/.env` was not present there. Run `npm run test:gemini` on your machine.
Not performed: any check in a real browser (the Learning Session UI, responsive layout and console were not exercised visually).

### Known limitations
- Real Gemini behaviour (answer quality, latency, exact model availability for your key) is unverified by me; the first real run may need a `GEMINI_MODEL` change.
- Keyword retrieval; no embeddings. Hindi topics against English material will often report "not covered".
- No answer history yet; Weak Topics remains demonstration data.
- Git commit not created (no Git identity in the build environment).

### Next session (4)
Store answer history per material and topic, compute real weak-topic and understanding data from evaluations, targeted practice from weak topics, connect the Dashboard and Weak Topics pages to real data.

## Session 4 of 5: Weak-topic tracking and targeted practice

### Work completed
- `AttemptStorage` (`attempts.json`, atomic writes, corruption-safe, duplicate-proof by question id) and recording inside the existing evaluation pipeline, after a fully validated evaluation only. No answer text stored.
- `AnalyticsService` with a pure `classifyTopic` rule, topic grouping per material, summaries, activity and series. Thresholds centralised in `analyticsConfig`.
- Read-only endpoints: `/api/analytics/summary`, `/topics`, `/weak-topics`, `/materials/:materialId`, `/activity`. `POST /api/tutor/evaluate` additionally returns `attemptRecorded` and `topicProgress` (backward compatible).
- Material deletion also removes that material's attempts.
- Frontend: real Weak Topics page (`/weak-topics`, new route) and Progress page (`/progress`, new sidebar item), real Dashboard, targeted practice mode in the Learning Session (auto-selects material and topic, auto-generates a fresh question, difficulty control, saved-progress note). Demonstration data and its labels removed.
- Docs updated.

### Files changed
New: `server/src/services/{attemptStorage,analyticsService}.ts`, `server/src/routes/analytics.ts`, `server/src/types/analytics.ts`, `server/tests/analytics.test.ts`, `src/api/analytics.ts`, `src/hooks/useApiData.ts`, `src/utils/practice.ts`, `src/pages/WeakTopicsPage.tsx`, `src/components/progress/{ActivityList,ScoreTrendChart,labels}`, `src/components/tutor/{DifficultyToggle,ProgressNote}.tsx`.
Modified: `server/src/{app,config}.ts`, `server/src/services/tutorService.ts`, `src/App.tsx`, `src/pages/{Dashboard,Progress,Tutor,Library}Page.tsx`, `src/components/progress/TopicCard.tsx`, `src/components/dashboard/WeakTopicsSummary.tsx`, `src/components/tutor/SetupPanel.tsx`, `src/components/layout/navItems.ts`, `src/types/index.ts`, `src/utils/format.ts`, docs.
Deleted: `src/data/sampleData.ts`, `src/components/common/DemoBadge.tsx` (demonstration-only).

### Dependencies added
None.

### Tests performed
`npm test`: 79 tests in 12 suites, all passed (55 from Sessions 2 and 3, 24 new). New tests cover attempt recording, no recording on failure or insufficient evidence, duplicate and concurrent submissions, forged scores ignored, restart persistence, deletion, the weak-topic rule, separation of materials, the practice link helper, and an end-to-end flow with a mocked Gemini (two wrong answers flag a topic, practice answers update it). `npm run build`, `npm run lint` (0 warnings, 0 errors) and `npm run typecheck:server` passed. Real server and Vite proxy checked for the new endpoints and all five pages (HTTP 200).
Not performed: any real Gemini call (no key in the build environment) and any browser testing. The full workflow with actual Gemini and the UI screens still need to be checked on the developer's machine.

### Known limitations
- Analytics only include answers evaluated after this update.
- Topics are free text; different wordings of one idea are separate topics.
- A topic with average exactly 5/10 stays flagged even if the latest answer was good; the reason text acknowledges the improvement, and one more good answer clears it.
- Grades come from the AI and can be imperfect, which feeds into the weak-topic status.
- No browser-level testing yet. Git commit not created (no Git identity in the build environment).

### Next session (5)
Polish and hardening: real-browser pass on every screen and mobile, Hindi quality review, error and empty-state review, demo script and sample data for the presentation, performance and latency tuning, final README and submission checklist.

## Session 4 fix: evaluation source validation

### The bug
In `tutorService.evaluate`, passage ids cited by the model were filtered against the question's stored evidence, but a point whose ids were all invalid was still kept, with an empty `sources` list. The score cap ("no correct point means at most 3/10") only checked whether `correctPoints` was empty, so one unsourced "correct point" disabled the cap and could earn unsupported credit. It also inflated the saved attempt's `correctPointCount`. Separately, the list was truncated to 8 items before any filtering, so padding with invalid points could push valid ones out.

### The fix (`server/src/services/tutorService.ts`)
- Correct points are kept only if they have at least one server-verified source reference; others are discarded. Filtering happens before the length cap.
- The score caps and the saved attempt use only the validated lists.
- Misconceptions need a verified source too. Without one, the student's statement is shown under "unsupported claims" (unverified), with no correction presented as fact, and it does not trigger the misconception cap.
- Missing points keep their verified references only. They are gaps, not claims of credit, and cannot change the score.
- The system prompt now tells the model that unsourced points are discarded. Client-supplied evidence and scores are still ignored.

### Regression tests (10 added to `server/tests/tutor.test.ts`)
Valid id earns credit; invented-only ids earn none; no ids or non-string ids earn none; valid and invalid mixed keeps only valid references; invalid-only points cannot bypass the cap (even three of them with a model score of 10); padding cannot push out valid points; unsourced misconception is not shown as an error; sourced misconception is kept and still caps; missing points show only verified references; forged client evidence and scores are ignored. With the old behaviour temporarily restored, 5 of these fail.

### Remaining limitations
- A valid id only proves the cited passage exists in the question's evidence, not that it truly supports the specific point. Semantic support is still the model's judgement.
- Missing points may legitimately show no references.
- A point discarded for lacking a source is not shown to the student, which can occasionally withhold credit for a genuinely correct idea the model failed to cite. The score explanation is the model's own text and may not mention this.

## Session 5 of 5: Final integration, deployment readiness, hackathon preparation

### Audit findings and fixes
- **Frontend retry bug:** after a failed evaluation, "Try again" resubmitted the old answer text even if the student had edited it. It now calls the current submit/generate function.
- **Misleading timeout message:** a slow AI response (90 s client timeout) was shown as "can't reach the server". It now says the request is taking longer than expected. Network errors now also mention that the server may be starting up, instead of assuming `npm run dev`.
- **Production gaps** (not bugs in development, but blockers for deployment): no way to serve the built frontend, no configurable single storage folder, no startup validation, no limiter on a public AI endpoint, no graceful shutdown, `tsx` only a dev dependency. All added (see below).
- Reviewed with no defect found: PDF upload and validation, page-number preservation, source validation, weak-topic rules, deletion of material, questions and attempts, persistence across restarts (verified with a real process restart), secrets handling (no key patterns in the built frontend; a fake key never appeared in logs, API responses or the bundle), `npm audit --omit=dev` (0 vulnerabilities).

### Work completed
- Static serving of `dist/` with SPA fallback and cache headers; API paths stay JSON.
- `MENTORA_STORAGE_DIR`; startup configuration checks and writable-storage check; refuses to start on errors.
- Rate limiter, trust-proxy setting, security headers, SIGTERM/SIGINT handling.
- `npm start` (production), `sample:pdf`, `engines` (Node >= 22); `tsx` moved to dependencies.
- `render.yaml`, `DEPLOYMENT.md`, `DEMO_GUIDE.md`, `docs/ACCEPTANCE_TESTS.md`, `server/.env.example` updated, README rewritten.
- Tests: `acceptance.test.ts` (8), `production.test.ts` (22), `clientErrors.test.ts` (5).

### Files
New: `render.yaml`, `DEPLOYMENT.md`, `DEMO_GUIDE.md`, `docs/ACCEPTANCE_TESTS.md`, `scripts/{sampleMaterial,makeSamplePdf}.ts`, `server/src/startupChecks.ts`, `server/src/middleware/rateLimit.ts`, `server/tests/{acceptance,production,clientErrors}.test.ts`.
Modified: `server/src/{app,config,index}.ts`, `server/src/services/geminiService.ts` (message only), `server/tsconfig.json`, `src/api/client.ts`, `src/pages/TutorPage.tsx`, `package.json` and lockfile, `server/.env.example`, `.gitignore`, `README.md`, `docs/PRODUCT_SPEC.md`.

### Tests performed
`npm test`: 124 tests, 124 passed. `npm run build`, `npm run lint` (0 warnings, 0 errors) and `npm run typecheck:server` passed. Real-process production smoke test (server started as the host would, real sample PDFs, real restart, real deletion) passed.
Not performed: any browser test, any live Gemini call, any deployment.

### Known limitations
See the README. Main ones: no authentication, keyword retrieval, manual browser and live-Gemini verification still pending, local-file storage needs a persistent disk.
