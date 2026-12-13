# MENTORA demo guide (3 to 5 minutes)

**One sentence:** MENTORA turns a student's own study material into a tutor that asks questions that test understanding, grades free-text answers against the source with page references, admits when the material does not cover something, and tracks weak topics.

## Before you present (10 minutes, ideally the day before and again an hour before)

1. Start the app (`npm run dev` locally, or open your deployed URL) and check `/api/health`.
2. Confirm the AI is configured: open **Learning Session**. If you see a yellow "AI tutor is not configured" banner, fix the key first.
3. Create the sample material: `npm run sample:pdf`. It writes three files to `sample-output/`:
   - `operating-systems-notes.pdf` (10 pages: processes, CPU scheduling, synchronization, **deadlock (p. 4)**, memory, paging, **page faults (p. 7)**, file systems, disk scheduling, interrupts)
   - `database-notes.pdf` (10 pages: relational model ... **normalization (p. 3)** ... **indexing (p. 6)** ... sharding)
   - `operating-systems-notes.txt` (for the "Paste text" option)
   You can use your own 10-20 page PDF instead. Pick topics that clearly appear on a few pages.
4. Upload both PDFs in **My Library** so the demo does not wait on uploads. Open one to show the extracted text with page numbers.
5. **Do one full dry run** with the real AI, including two deliberately wrong answers on a topic, so you know the Gemini model answers within a few seconds. Then use a *different* topic on stage so the Weak Topics demo starts clean (or delete the material and re-upload for a clean slate).
6. On a hosted free-tier service, open the URL a few minutes before to wake it up. Do not redeploy after uploading material unless you have a persistent disk (see `DEPLOYMENT.md`).

## The sequence

### 1. The problem and the library (30 s)
*Say:* "Students read notes but never find out if they truly understand them."
*Do:* Show **My Library**. Point at the two PDFs, their page counts and the "Text extracted" status. Click one material to show the text split by page.
*Expected:* a list with real file names and page counts; the detail window shows "Page 1", "Page 2" ... .

### 2. Understanding-based question (45 s)
*Do:* **Learning Session** → select *operating-systems-notes.pdf* → topic **deadlock** (or click a suggested topic chip) → type *Why does this happen?* → difficulty *Medium* → language *English* → **Generate question**.
*Expected:* after a few seconds a "why/explain" style question about deadlock and a "Based on: Page 4" chip. Say: "The question comes from the retrieved passages, and the page reference is added by the server, not invented by the AI." The expected answer is not shown.

### 3. Evaluation with sources (60 s)
*Do:* Write a decent but incomplete answer (for example: "Deadlock happens when processes wait for each other in a circle, so none can continue") and **Submit answer**.
*Expected:* a score out of 10, "What you got right", "What is missing" (for example the other conditions), any misconceptions, how to improve, and **Source passages** with the real page. Say: "A point only gets credit if it cites a passage the server can verify."
Also point at "Saved to your progress."

### 4. Out-of-material detection (30 s)
*Do:* Click **Change topic or settings**, type **quantum entanglement** (or "French Revolution"), **Generate question**.
*Expected:* an amber "Not enough evidence in this material" message listing topics that are in the material. No question is invented. Say: "It refuses to answer from general knowledge. This check happens before the AI is even called."

### 5. Language switching (30 s)
*Do:* Switch the language selector to **हिन्दी**, topic **page fault**, **Generate question**, then answer in Hindi or English and submit.
*Expected:* the question and the feedback are in Hindi. Say: "English and Hindi are supported; the interface labels stay in English." (Hindi wording quality depends on the model; glance at it before presenting if you speak Hindi.)

### 6. Weak topic and targeted practice (60 to 90 s)
*Do:* Pick a topic (for example **disk scheduling**), generate two questions in a row and give two clearly wrong answers ("It is about printers"). Open **Weak Topics**.
*Expected:* the topic appears under "Needs more practice" with average score, answers, latest score, and the reason ("your average over 2 answers is ..."). Click **Practice this topic**.
*Expected:* the Learning Session opens on the same material and topic and generates a fresh question automatically. Answer it well. The "Saved to your progress" note shows the updated topic status. Open **Progress** to show the answers evaluated, average and recent activity (the trend chart appears from 3 answers).
*Say:* "Weak topics are only flagged after at least two answers, and the app tells you why."

### 7. Close (15 s)
"Answers are grounded in the student's own material, claims need verified sources, the AI is only ever called from the server, and every number you saw comes from stored, evaluated answers."

## What can vary live

- Gemini decides the score. A deliberately wrong answer should score 5 or lower, but if the AI is generous the topic will not be flagged. The rule is: at least two answers averaging 5/10 or lower, or two low scores in a row. Make wrong answers clearly wrong.
- Question wording differs on every run.
- Latency: a question or evaluation usually takes a few seconds; the interface shows progress text. If it exceeds about 90 seconds you get a "taking longer than expected" message with a retry button.

## If Gemini is unavailable (honest fallback)

Never present mocked or pre-recorded output as a live AI response. If the AI fails during the demo:

1. **Say so.** The app itself shows a clear message ("The AI service is busy...", "...rejected the key", "...not configured"). Tell the audience the AI service is temporarily unavailable.
2. **Retry once** with the retry button. A "Too many requests" message means the per-IP limit tripped; wait a minute.
3. **Switch model if the model is the problem:** change `GEMINI_MODEL` (for example to `gemini-3.5-flash-lite`) in the environment and restart. Keep a second API key ready.
4. **Continue with the parts that do not need the AI, which are real:**
   - Library: upload and page-by-page extraction.
   - Out-of-material detection: it is a local keyword check, so it works without Gemini and you can show it live.
   - **Weak Topics / Progress / Dashboard** with data from your earlier *real* dry run. Say clearly: "These are answers evaluated earlier today."
5. If you want to show tests, run `npm test` and state that it uses a **mocked** AI, so it proves the plumbing (page numbers, validation, weak-topic rule) and not live AI quality.
6. If you show earlier real results (screenshots or a recording), label them as recorded earlier.
