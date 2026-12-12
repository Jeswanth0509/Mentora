/* eslint-disable @typescript-eslint/no-explicit-any */
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import type { Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, describe, test } from 'node:test'
import { buildPracticeUrl, parsePracticeParams } from '../../src/utils/practice.ts'
import { createApp } from '../src/app.ts'
import { AppError } from '../src/middleware/errorHandler.ts'
import { classifyTopic, topicIdOf, topicKeyOf } from '../src/services/analyticsService.ts'
import type { LlmClient, LlmRequest } from '../src/services/geminiService.ts'
import { MaterialStorage } from '../src/services/materialStorage.ts'
import { makePdf } from './pdfFixture.ts'

let tmp: string
let dataDir: string
let storage: MaterialStorage
let server: Server
let base: string
let calls: LlmRequest[] = []
let handler: (req: LlmRequest) => unknown = () => ({})

const llm: LlmClient = {
  async generateJson(req) {
    calls.push(req)
    const out = handler(req)
    if (out instanceof Error) throw out
    return typeof out === 'string' ? out : JSON.stringify(out)
  },
}
const reset = (h: (req: LlmRequest) => unknown) => {
  calls = []
  handler = h
}
const citedIds = (req: LlmRequest) => [...req.prompt.matchAll(/<passage id="(P\d+)"/g)].map((m) => m[1])

async function start() {
  storage = new MaterialStorage(dataDir, path.join(tmp, 'uploads'))
  await storage.init()
  await new Promise<void>((resolve) => {
    server = createApp(storage, { llm, aiConfigured: () => true }).listen(0, () => resolve())
  })
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
}
const stop = () => new Promise<void>((resolve) => server.close(() => resolve()))
const post = (url: string, body: unknown) => fetch(`${base}${url}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
const get = async (url: string): Promise<any> => (await fetch(`${base}${url}`)).json()

async function uploadPdf(pages: string[], name = 'os.pdf'): Promise<string> {
  const form = new FormData()
  form.append('file', new Blob([new Uint8Array(makePdf(pages))], { type: 'application/pdf' }), name)
  const res = await fetch(`${base}/api/materials/upload`, { method: 'POST', body: form })
  assert.equal(res.status, 201)
  return ((await res.json()) as any).data.id
}
async function addText(title: string, content: string): Promise<string> {
  return ((await (await post('/api/materials/text', { title, content })).json()) as any).data.id
}

const PAGES = [
  'Deadlock needs four conditions: mutual exclusion, hold and wait, no preemption and circular wait.',
  'A page fault occurs when a process accesses a page that is not in physical memory. The operating system loads the page from disk.',
  'CPU scheduling decides which process runs next. Shortest job first minimises waiting time but long jobs can starve.',
]
const okQuestion = (req: LlmRequest) => ({
  sufficient: true,
  question: 'Why does a page fault not crash the program?',
  learningObjective: 'Explain how the OS handles a page fault.',
  expectedConcepts: ['The OS loads the missing page from disk', 'The instruction is restarted afterwards'],
  supportingPassageIds: citedIds(req).slice(0, 1),
})
const evalWith = (score: number, over: Record<string, unknown> = {}) => ({
  sufficientEvidence: true,
  score,
  scoreExplanation: 'Explained.',
  correctPoints: score >= 6 ? [{ point: 'Loads the page from disk', passageIds: ['P1'] }] : [],
  missingPoints: [{ point: 'The instruction is restarted', passageIds: ['P1'] }],
  misconceptions: [],
  unsupportedClaims: [],
  suggestedImprovement: 'Mention the restart.',
  encouragement: 'Keep going.',
  ...over,
})

/** Generates a question on the topic and answers it; the mock grader returns `score`. */
async function answerOnce(materialId: string, topic: string, score: number, answer = 'my private answer text 12345'): Promise<any> {
  reset(okQuestion)
  const q = (await (await post('/api/tutor/questions', { materialId, topic, questionType: 'why', difficulty: 'medium', language: 'en' })).json()) as any
  assert.equal(q.data.status, 'ok')
  reset(() => evalWith(score))
  const res = await post('/api/tutor/evaluate', { questionId: q.data.question.id, answer })
  assert.equal(res.status, 200)
  return { questionId: q.data.question.id, body: ((await res.json()) as any).data }
}

before(async () => {
  tmp = await mkdtemp(path.join(tmpdir(), 'mentora-analytics-'))
  dataDir = path.join(tmp, 'data')
  await start()
})
after(async () => {
  await stop()
  await rm(tmp, { recursive: true, force: true })
})

describe('weak-topic rule (pure)', () => {
  test('one low score is not weak; it is "not enough data"', () => {
    const c = classifyTopic([2])
    assert.equal(c.status, 'insufficient_data')
    assert.equal(c.trend, 'new')
    assert.match(c.reason, /at least 2/)
  })
  test('two low scores on the same topic trigger needs_practice (low average)', () => {
    const c = classifyTopic([3, 4])
    assert.equal(c.status, 'needs_practice')
    assert.equal(c.averageScore, 3.5)
    assert.match(c.reason, /average over 2 answers is 3\.5\/10/)
  })
  test('two consecutive low scores trigger needs_practice even if the overall average is high', () => {
    const c = classifyTopic([10, 10, 9, 4, 5])
    assert.ok(c.averageScore > 5)
    assert.equal(c.consecutiveLowCount, 2)
    assert.equal(c.status, 'needs_practice')
    assert.match(c.reason, /last 2 answers/)
  })
  test('a low score followed by a good one is not weak', () => {
    const c = classifyTopic([4, 9])
    assert.equal(c.status, 'on_track')
    assert.equal(c.consecutiveLowCount, 0)
    assert.equal(c.trend, 'improving')
  })
  test('a high average without two low scores in a row is not weak', () => {
    assert.equal(classifyTopic([4, 9, 4, 9]).status, 'on_track')
  })
  test('improvement moves a topic out of needs_practice once the rule no longer holds', () => {
    assert.equal(classifyTopic([3, 3]).status, 'needs_practice')
    const still = classifyTopic([3, 3, 9]) // average exactly 5.0
    assert.equal(still.status, 'needs_practice')
    assert.equal(still.trend, 'improving')
    assert.match(still.reason, /heading in the right direction/)
    assert.equal(classifyTopic([3, 3, 9, 9]).status, 'on_track')
  })
  test('trend labels', () => {
    assert.equal(classifyTopic([5, 5]).trend, 'steady')
    assert.equal(classifyTopic([8, 6]).trend, 'dipped')
  })
  test('language stays supportive', () => {
    const all = [classifyTopic([1, 1]), classifyTopic([3]), classifyTopic([8, 9])].map((c) => c.reason).join(' ')
    assert.doesNotMatch(all, /fail|poor|bad|weak student|stupid/i)
  })
  test('topic spellings are grouped but materials are not', () => {
    assert.equal(topicKeyOf('Page fault'), topicKeyOf('  page FAULTS '))
    assert.notEqual(topicIdOf('m1', topicKeyOf('deadlock')), topicIdOf('m2', topicKeyOf('deadlock')))
  })
})

describe('practice links', () => {
  test('a practice link carries the material and topic and is parsed back', () => {
    const id = '11111111-1111-4111-8111-111111111111'
    const url = buildPracticeUrl(id, 'Page fault & TLB')
    assert.ok(url.startsWith('/tutor?'))
    const parsed = parsePracticeParams(new URL(url, 'http://x').searchParams)
    assert.deepEqual(parsed, { practice: true, materialId: id, topic: 'Page fault & TLB' })
  })
  test('without material or topic it is not auto-practice', () => {
    assert.equal(parsePracticeParams(new URLSearchParams('topic=deadlock')).practice, false)
    assert.equal(parsePracticeParams(new URLSearchParams('practice=1&material=abc')).practice, false)
    assert.equal(parsePracticeParams(new URLSearchParams('')).topic, '')
  })
})

describe('attempt storage', () => {
  let materialId: string
  before(async () => {
    materialId = await uploadPdf(PAGES, 'attempts.pdf')
  })

  test('analytics start empty and honest', async () => {
    const s = (await get('/api/analytics/summary')).data
    assert.deepEqual(s, { totalAttempts: 0, averageScore: null, topicsPracticed: 0, topicsNeedingPractice: 0, lastPracticedAt: null, canShowTrend: false })
    assert.deepEqual((await get('/api/analytics/weak-topics')).data.topics, [])
    assert.deepEqual((await get('/api/analytics/activity')).data.recent, [])
  })

  test('a successful evaluation records exactly one attempt, without the answer text', async () => {
    const { body } = await answerOnce(materialId, 'page fault', 8, 'SECRET-ANSWER-TEXT-xyz')
    assert.equal(body.attemptRecorded, true)
    assert.equal(body.topicProgress.attempts, 1)
    assert.equal(body.topicProgress.status, 'insufficient_data')
    const s = (await get('/api/analytics/summary')).data
    assert.equal(s.totalAttempts, 1)
    assert.equal(s.averageScore, 8)
    const stored = await readFile(path.join(dataDir, 'attempts.json'), 'utf8')
    assert.doesNotMatch(stored, /SECRET-ANSWER-TEXT/)
    const rec = JSON.parse(stored)[0]
    assert.equal(rec.materialId, materialId)
    assert.equal(rec.score, 8)
    assert.equal(rec.missingPointCount, 1)
    assert.equal(rec.correctPointCount, 1)
    assert.ok(rec.questionId && rec.createdAt && rec.verdict && rec.language === 'en')
    assert.ok(!stored.includes(dataDir), 'no filesystem paths stored')
  })

  test('duplicate submission of the same question does not create another attempt', async () => {
    const { questionId } = await answerOnce(materialId, 'page fault', 7)
    const before = (await get('/api/analytics/summary')).data.totalAttempts
    reset(() => evalWith(2))
    const again = await post('/api/tutor/evaluate', { questionId, answer: 'a second try at it' })
    assert.equal(again.status, 200)
    assert.equal(((await again.json()) as any).data.attemptRecorded, false)
    assert.equal((await get('/api/analytics/summary')).data.totalAttempts, before)
    // concurrent double-submit of a fresh question still records once
    reset(okQuestion)
    const q = ((await (await post('/api/tutor/questions', { materialId, topic: 'page fault', questionType: 'why', difficulty: 'easy', language: 'en' })).json()) as any).data.question
    reset(() => evalWith(6))
    const [a, b] = await Promise.all([post('/api/tutor/evaluate', { questionId: q.id, answer: 'answer one' }), post('/api/tutor/evaluate', { questionId: q.id, answer: 'answer one' })])
    const flags = [((await a.json()) as any).data.attemptRecorded, ((await b.json()) as any).data.attemptRecorded]
    assert.deepEqual(flags.sort(), [false, true])
  })

  test('failed evaluations do not record attempts', async () => {
    const count = async () => (await get('/api/analytics/summary')).data.totalAttempts
    const n0 = await count()
    reset(okQuestion)
    const q = ((await (await post('/api/tutor/questions', { materialId, topic: 'page fault', questionType: 'why', difficulty: 'easy', language: 'en' })).json()) as any).data.question
    const evalReq = () => post('/api/tutor/evaluate', { questionId: q.id, answer: 'a reasonable written answer' })
    reset(() => new AppError(429, 'AI_QUOTA', 'busy'))
    assert.equal((await evalReq()).status, 429)
    reset(() => 'not json')
    assert.equal((await evalReq()).status, 502)
    reset(() => evalWith(11))
    assert.equal((await evalReq()).status, 502)
    assert.equal(await count(), n0)
  })

  test('insufficient-evidence results are not scored attempts', async () => {
    const n0 = (await get('/api/analytics/summary')).data.totalAttempts
    reset(okQuestion)
    const q = ((await (await post('/api/tutor/questions', { materialId, topic: 'page fault', questionType: 'why', difficulty: 'easy', language: 'en' })).json()) as any).data.question
    reset(() => ({ ...evalWith(5), sufficientEvidence: false }))
    const res = (await (await post('/api/tutor/evaluate', { questionId: q.id, answer: 'some answer here' })).json()) as any
    assert.equal(res.data.status, 'insufficient_evidence')
    // a topic outside the material never even produces a question
    const out = (await (await post('/api/tutor/questions', { materialId, topic: 'quantum entanglement', questionType: 'why', difficulty: 'easy', language: 'en' })).json()) as any
    assert.equal(out.data.status, 'insufficient_evidence')
    assert.equal((await get('/api/analytics/summary')).data.totalAttempts, n0)
  })

  test('invalid or unknown question ids never create attempts; clients cannot post attempts or scores', async () => {
    const n0 = (await get('/api/analytics/summary')).data.totalAttempts
    reset(() => evalWith(10))
    assert.equal((await post('/api/tutor/evaluate', { questionId: '00000000-0000-4000-8000-000000000000', answer: 'a real answer' })).status, 404)
    assert.equal((await post('/api/tutor/evaluate', { questionId: 'nope', answer: 'a real answer' })).status, 400)
    assert.equal((await post('/api/analytics/attempts', { materialId, score: 10, topic: 'x' })).status, 404)
    assert.equal((await post('/api/analytics/summary', { totalAttempts: 999 })).status, 404)
    // a forged score in the evaluate body is ignored: the stored score is the validated model result
    reset(okQuestion)
    const q = ((await (await post('/api/tutor/questions', { materialId, topic: 'page fault', questionType: 'why', difficulty: 'easy', language: 'en' })).json()) as any).data.question
    reset(() => evalWith(4))
    await post('/api/tutor/evaluate', { questionId: q.id, answer: 'forged score attempt', score: 10, attempt: { score: 10 } })
    const attempts = JSON.parse(await readFile(path.join(dataDir, 'attempts.json'), 'utf8'))
    assert.equal(attempts.at(-1).questionId, q.id)
    assert.equal(attempts.at(-1).score, 3, 'model score 4 with no correct points is capped to 3 by the server')
    assert.equal((await get('/api/analytics/summary')).data.totalAttempts, n0 + 1)
  })

  test('attempts survive a restart', async () => {
    const before = (await get('/api/analytics/summary')).data
    await stop()
    await start()
    const after = (await get('/api/analytics/summary')).data
    assert.deepEqual(after, before)
    assert.ok(after.totalAttempts >= 3)
  })

  test('activity lists newest first and validates its limit', async () => {
    const a = (await get('/api/analytics/activity?limit=2')).data
    assert.equal(a.recent.length, 2)
    assert.ok(a.recent[0].createdAt >= a.recent[1].createdAt)
    assert.equal(a.recent[0].materialName, 'attempts.pdf')
    assert.ok(a.series[0].at <= a.series[1].at)
    assert.equal((await fetch(`${base}/api/analytics/activity?limit=0`)).status, 400)
    assert.equal((await fetch(`${base}/api/analytics/activity?limit=abc`)).status, 400)
    assert.equal((await fetch(`${base}/api/analytics/activity?limit=500`)).status, 400)
  })

  test('deleting a material deletes its attempts and analytics', async () => {
    assert.ok((await get(`/api/analytics/materials/${materialId}`)).data.summary.totalAttempts > 0)
    assert.equal((await fetch(`${base}/api/materials/${materialId}`, { method: 'DELETE' })).status, 200)
    assert.equal((await get('/api/analytics/summary')).data.totalAttempts, 0)
    assert.deepEqual((await get('/api/analytics/topics')).data.topics, [])
    assert.equal((await fetch(`${base}/api/analytics/materials/${materialId}`)).status, 404)
    assert.equal(JSON.parse(await readFile(path.join(dataDir, 'attempts.json'), 'utf8')).length, 0)
  })

  test('analytics input validation', async () => {
    assert.equal((await fetch(`${base}/api/analytics/materials/not-a-uuid`)).status, 400)
    assert.equal((await fetch(`${base}/api/analytics/materials/00000000-0000-4000-8000-000000000000`)).status, 404)
  })
})

describe('weak-topic detection through the API', () => {
  test('topics from different materials stay separate', async () => {
    const a = await addText('Notes A', 'Deadlock needs four conditions: mutual exclusion, hold and wait, no preemption and circular wait.')
    const b = await addText('Notes B', 'Deadlock detection builds a wait-for graph and looks for a cycle among the processes.')
    await answerOnce(a, 'deadlock', 2)
    await answerOnce(a, 'Deadlock', 3)
    await answerOnce(b, 'deadlock', 9)
    const topics = (await get('/api/analytics/topics')).data.topics as any[]
    const ta = topics.find((t) => t.materialId === a)
    const tb = topics.find((t) => t.materialId === b)
    assert.equal(ta.attempts, 2, 'spelling variants within one material are grouped')
    assert.equal(ta.status, 'needs_practice')
    assert.equal(tb.attempts, 1)
    assert.equal(tb.status, 'insufficient_data')
    assert.notEqual(ta.topicId, tb.topicId)
    const weak = (await get('/api/analytics/weak-topics')).data.topics as any[]
    assert.deepEqual(weak.map((t) => t.materialId), [a])
    assert.equal(weak[0].materialName, 'Notes A')
    const forA = (await get(`/api/analytics/materials/${a}`)).data
    assert.equal(forA.summary.topicsNeedingPractice, 1)
    assert.equal(forA.topics.length, 1)
    await fetch(`${base}/api/materials/${a}`, { method: 'DELETE' })
    await fetch(`${base}/api/materials/${b}`, { method: 'DELETE' })
  })

  test('ACCEPTANCE (mocked AI): two wrong answers flag the topic, then targeted practice improves it', async () => {
    const id = await uploadPdf(PAGES, 'acceptance.pdf')

    // one wrong answer: not weak yet
    let r = await answerOnce(id, 'page fault', 2)
    assert.equal(r.body.topicProgress.status, 'insufficient_data')
    assert.deepEqual((await get('/api/analytics/weak-topics')).data.topics, [])

    // second wrong answer on the same topic: needs practice, with a reason
    r = await answerOnce(id, 'page fault', 3)
    assert.equal(r.body.topicProgress.status, 'needs_practice')
    const weak = (await get('/api/analytics/weak-topics')).data.topics as any[]
    assert.equal(weak.length, 1)
    assert.equal(weak[0].topic, 'page fault')
    assert.equal(weak[0].attempts, 2)
    assert.equal(weak[0].averageScore, 2.5)
    assert.equal(weak[0].latestScore, 3)
    assert.equal(weak[0].previousScore, 2)
    assert.equal(weak[0].materialId, id)
    assert.match(weak[0].reason, /Needs more practice/)

    // targeted practice: the same endpoints, same material and topic, a fresh question each time
    reset(okQuestion)
    const p1 = ((await (await post('/api/tutor/questions', { materialId: id, topic: weak[0].topic, questionType: 'why', difficulty: 'easy', language: 'hi' })).json()) as any).data
    assert.equal(p1.status, 'ok')
    assert.equal(p1.question.materialId, id)
    assert.equal(p1.question.topic, 'page fault')
    assert.equal(p1.question.language, 'hi')
    assert.deepEqual(p1.question.sources.map((s: any) => s.page), [2], 'practice questions keep real page references')
    assert.match(calls[0].prompt, /write_in: Hindi/)
    assert.doesNotMatch(calls[0].prompt, /Deadlock needs/)
    const p2 = ((await (await post('/api/tutor/questions', { materialId: id, topic: weak[0].topic, questionType: 'why', difficulty: 'easy', language: 'hi' })).json()) as any).data
    assert.notEqual(p1.question.id, p2.question.id)

    // a good answer updates the analytics immediately
    reset(() => evalWith(9))
    const done = ((await (await post('/api/tutor/evaluate', { questionId: p1.question.id, answer: 'The OS loads the page from disk and restarts the instruction.' })).json()) as any).data
    assert.equal(done.attemptRecorded, true)
    assert.equal(done.topicProgress.attempts, 3)
    assert.equal(done.topicProgress.latestScore, 9)
    assert.equal(done.topicProgress.trend, 'improving')
    assert.equal(done.topicProgress.status, 'needs_practice', 'average 4.7 is still at or below 5, but the reason acknowledges the improvement')
    assert.match(done.topicProgress.reason, /heading in the right direction/)

    // one more good answer: the rule no longer holds and the topic leaves the weak list
    await answerOnce(id, 'page fault', 9)
    assert.deepEqual((await get('/api/analytics/weak-topics')).data.topics, [])
    const topic = ((await get('/api/analytics/topics')).data.topics as any[])[0]
    assert.equal(topic.status, 'on_track')
    assert.deepEqual(topic.recentScores, [2, 3, 9, 9])
    const summary = (await get('/api/analytics/summary')).data
    assert.equal(summary.totalAttempts, 4)
    assert.equal(summary.averageScore, 5.8)
    assert.equal(summary.topicsNeedingPractice, 0)
    assert.equal(summary.canShowTrend, true)
    assert.doesNotMatch(JSON.stringify(topic), /master/i, 'never claims mastery')
  })

  test('practice on a topic the material does not cover is explained, not invented', async () => {
    const id = await addText('Only scheduling', 'CPU scheduling decides which process runs next.')
    reset(okQuestion)
    const res = ((await (await post('/api/tutor/questions', { materialId: id, topic: 'photosynthesis', questionType: 'why', difficulty: 'easy', language: 'en' })).json()) as any).data
    assert.equal(res.status, 'insufficient_evidence')
    assert.equal(calls.length, 0)
    assert.equal((await get(`/api/analytics/materials/${id}`)).data.summary.totalAttempts, 0)
  })
})
