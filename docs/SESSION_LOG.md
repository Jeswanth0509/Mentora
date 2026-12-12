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
