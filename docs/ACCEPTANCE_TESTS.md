# Hackathon judge acceptance tests

Status key: **Automated (mocked AI)** = verified by `npm test` with Gemini replaced by a test double, real PDFs, real retrieval and storage. **Manual** = needs a person with a browser and a real Gemini key. I did **not** perform any manual browser test or any live Gemini call while preparing this file; those rows are marked *not yet run*.

Preparation for all manual tests: `npm run sample:pdf` (creates `sample-output/operating-systems-notes.pdf` and `database-notes.pdf`, 10 pages each), `npm run dev`, open http://localhost:5173.

## TEST 1: Upload a sample PDF and answer five generated questions

**Steps**
1. My Library → Choose PDF → `operating-systems-notes.pdf`. Wait for "Text extracted", 10 pages.
2. Learning Session → select it. For each of five topics (deadlock, CPU scheduling, synchronization, page fault, disk scheduling): choose the topic, Generate question, write an answer, Submit.
3. Open Progress and Dashboard.

**Expected**
- Each of the five questions appears with a "Based on: Page N" chip.
- Each answer returns a score out of 10, correct/missing points, source passages, and "Saved to your progress."
- Progress shows 5 answers evaluated and an average; the score trend chart appears (needs 3+ answers); Dashboard shows 5 answers and recent activity.

| Aspect | Status |
| --- | --- |
| Upload, extraction, five question/answer cycles, five recorded attempts, correct pages, summary and activity (mocked AI) | **Automated, passing** (`acceptance.test.ts`, TEST 1) |
| Question quality and grading with real Gemini; UI behaviour in a browser | **Manual: not yet run** |

## TEST 2: A different 10-20 page PDF; questions relate to its content; correct page numbers

**Steps**
1. Upload `database-notes.pdf` (10 pages) as a second material.
2. Select it. Generate questions for: normalization (expect page 3), two-phase locking (5), B-plus tree index (6), write-ahead logging recovery (8), replication sharding (10).
3. For each, compare the "Based on" page and the source passages after answering with the PDF's page.

**Expected:** every question is about the chosen topic from *this* document (no operating-systems content), and the cited page matches the page that contains the topic.

| Aspect | Status |
| --- | --- |
| Page numbers per topic, passages sent to the model come only from this document, excerpts shown after evaluation are that page (mocked AI) | **Automated, passing** (TEST 2) |
| Question relevance and wording with real Gemini | **Manual: not yet run** |
| Your own 10-20 page PDF (real-world layout, columns, fonts) | **Manual: not yet run** |

## TEST 3: A question outside the uploaded material

**Steps:** select `operating-systems-notes.pdf`, enter the topic **quantum entanglement** (also try "how to bake sourdough bread"), Generate question.

**Expected:** an amber "Not enough evidence in this material" message, suggested topics taken from the document, no question, no score, nothing added to progress. The AI is not called.

| Aspect | Status |
| --- | --- |
| Insufficient-evidence result, no AI call, no attempt recorded, topic present only in the other material is also refused, model-reported insufficiency respected | **Automated, passing** (TEST 3) |
| Real-process check (production server, no AI key): out-of-material request returned `insufficient_evidence` | **Done in this session** (via the real server over HTTP) |
| What it looks like in the browser | **Manual: not yet run** |

Known edge: retrieval is keyword-based. A topic that *is* in the material but worded very differently (or typed in Hindi for English notes) may be reported as not covered; this errs on the side of refusing.

## TEST 4: Change the language

**Steps:** Learning Session → language **English** → topic deadlock → Generate question → answer → Submit. Repeat with **हिन्दी**.

**Expected:** with Hindi selected the question, learning goal and all evaluation text (explanation, points, improvement tip, encouragement) are in Hindi; with English they are in English. Interface labels stay in English.

| Aspect | Status |
| --- | --- |
| The selected language is sent for both the question and the evaluation, the stored question keeps its language, unsupported languages are rejected (mocked AI) | **Automated, passing** (TEST 4) |
| That Gemini actually writes correct Hindi and English output | **Manual: not yet run** (a Hindi reader should check it) |

## TEST 5: Two incorrect answers on one topic; Weak Topics; targeted practice

**Steps**
1. Topic *disk scheduling*: generate a question, give a clearly wrong answer; generate another, wrong again.
2. Open Weak Topics. Click **Practice this topic**.
3. Answer the new question correctly. Check the "Saved to your progress" note, then Weak Topics and Progress.

**Expected**
- After one wrong answer the topic is *not* flagged ("not enough practice yet" if listed).
- After two it appears under "Needs more practice" with average, answers, latest score and a plain-language reason.
- Practice opens the Learning Session on the same material and topic and generates a fresh question automatically.
- After a good answer the analytics update (answers 3, trend "Improving"; the topic leaves the list once the rule no longer holds).

| Aspect | Status |
| --- | --- |
| Weak-topic rule, listing, reason text, fresh question per practice, practice link carries material and topic, analytics update (mocked AI) | **Automated, passing** (TEST 5, plus `analytics.test.ts`) |
| Auto-start of practice in the browser, Weak Topics and Progress screens, real Gemini scores being low enough to trigger the rule | **Manual: not yet run** |

## Results of the automated run (this session)

`npm test`: 124 tests, 124 passed, 0 failed. Of these, `acceptance.test.ts` is 8 tests covering the five scenarios above.

## Manual checklist (tick when you have done it)

- [ ] TEST 1 with real Gemini in a browser
- [ ] TEST 2 with `database-notes.pdf` and with one of your own 10-20 page PDFs
- [ ] TEST 3 in the browser
- [ ] TEST 4: Hindi output read by someone who reads Hindi
- [ ] TEST 5 end to end, including the click on **Practice this topic**
- [ ] Mobile width: sidebar menu, Library, Learning Session, Weak Topics
- [ ] Deployed URL: `/api/health`, upload, one question, then a restart and a persistence check
