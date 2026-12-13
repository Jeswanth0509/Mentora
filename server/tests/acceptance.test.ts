/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Automated parts of the five hackathon judge tests (see docs/ACCEPTANCE_TESTS.md).
 * Gemini is mocked, so these prove the plumbing, grounding and page numbers; they do not judge real AI quality
 * or Hindi wording, which need a live manual run.
 */
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import type { Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, describe, test } from 'node:test'
import { buildPdf, DB_NOTES, OS_NOTES } from '../../scripts/sampleMaterial.ts'
import { buildPracticeUrl, parsePracticeParams } from '../../src/utils/practice.ts'
import { createApp } from '../src/app.ts'
import type { LlmClient, LlmRequest } from '../src/services/geminiService.ts'
import { MaterialStorage } from '../src/services/materialStorage.ts'

let tmp: string
let server: Server
let base: string
let calls: LlmRequest[] = []
let evalHandler: (req: LlmRequest) => unknown = () => ({})

const passagesOf = (req: LlmRequest) => [...req.prompt.matchAll(/<passage id="(P\d+)" source="([^"]+)">([\s\S]*?)<\/passage>/g)].map((m) => ({ id: m[1], source: m[2], text: m[3] }))

/** Mock Gemini: writes a question from the top retrieved passage, in the requested language; evaluation is scripted. */
const llm: LlmClient = {
  async generateJson(req) {
    calls.push(req)
    if (req.system.includes('question writer')) {
      const first = passagesOf(req)[0]
      const hindi = /write_in: Hindi/.test(req.prompt)
      const snippet = first.text.split(/\s+/).slice(0, 8).join(' ')
      return JSON.stringify({
        sufficient: true,
        question: hindi ? `[हिन्दी] इसे अपने शब्दों में समझाइए: ${snippet}` : `Explain in your own words: ${snippet}`,
        learningObjective: hindi ? '[हिन्दी] अवधारणा समझाइए' : 'Explain the concept',
        expectedConcepts: ['First expected idea', 'Second expected idea'],
        supportingPassageIds: [first.id],
      })
    }
    return JSON.stringify(evalHandler(req))
  },
}
const evaluation = (score: number, lang: 'en' | 'hi' = 'en') => ({
  sufficientEvidence: true,
  score,
  scoreExplanation: lang === 'hi' ? '[हिन्दी] स्पष्टीकरण' : 'Explanation',
  correctPoints: score >= 6 ? [{ point: lang === 'hi' ? '[हिन्दी] सही बिंदु' : 'A correct point', passageIds: ['P1'] }] : [],
  missingPoints: [{ point: 'A missing point', passageIds: ['P1'] }],
  misconceptions: [],
  unsupportedClaims: [],
  suggestedImprovement: lang === 'hi' ? '[हिन्दी] सुधार' : 'Improve',
  encouragement: lang === 'hi' ? '[हिन्दी] शाबाश' : 'Keep going',
})

const post = (url: string, body: unknown) => fetch(`${base}${url}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
const get = async (url: string): Promise<any> => (await fetch(`${base}${url}`)).json()
async function upload(pdf: Buffer, name: string): Promise<any> {
  const form = new FormData()
  form.append('file', new Blob([new Uint8Array(pdf)], { type: 'application/pdf' }), name)
  const res = await fetch(`${base}/api/materials/upload`, { method: 'POST', body: form })
  assert.equal(res.status, 201)
  return ((await res.json()) as any).data
}
const ask = async (materialId: string, topic: string, language = 'en', questionType = 'why'): Promise<any> =>
  ((await (await post('/api/tutor/questions', { materialId, topic, questionType, difficulty: 'medium', language })).json()) as any).data
const answer = async (questionId: string, text = 'My answer in my own words about this idea.'): Promise<any> => {
  const res = await post('/api/tutor/evaluate', { questionId, answer: text })
  assert.equal(res.status, 200)
  return ((await res.json()) as any).data
}

let osId: string
let dbId: string

before(async () => {
  tmp = await mkdtemp(path.join(tmpdir(), 'mentora-accept-'))
  const storage = new MaterialStorage(path.join(tmp, 'data'), path.join(tmp, 'uploads'))
  await storage.init()
  await new Promise<void>((resolve) => {
    server = createApp(storage, { llm, aiConfigured: () => true, rateLimitPerMinute: 0 }).listen(0, () => resolve())
  })
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
  osId = (await upload(buildPdf(OS_NOTES), 'operating-systems-notes.pdf')).id
})
after(async () => {
  await new Promise<void>((r) => server.close(() => r()))
  await rm(tmp, { recursive: true, force: true })
})

describe('TEST 1: upload a sample PDF and answer five generated questions', () => {
  test('five questions are generated, answered, evaluated and recorded', async () => {
    const material = ((await get('/api/materials')).data as any[]).find((m) => m.id === osId)
    assert.equal(material.pageCount, 10)
    assert.equal(material.extractionStatus, 'extracted')

    const topics: [string, number][] = [
      ['deadlock', 4],
      ['CPU scheduling', 2],
      ['synchronization mutex', 3],
      ['page fault', 7],
      ['disk scheduling', 9],
    ]
    for (const [topic, page] of topics) {
      evalHandler = () => evaluation(7)
      const q = await ask(osId, topic)
      assert.equal(q.status, 'ok', `question for "${topic}"`)
      assert.equal(q.question.sources[0].page, page, `"${topic}" should cite page ${page}`)
      const done = await answer(q.question.id)
      assert.equal(done.status, 'ok')
      assert.equal(done.evaluation.score, 7)
      assert.equal(done.attemptRecorded, true)
      assert.equal(done.evaluation.sources[0].page, page)
    }
    const summary = (await get('/api/analytics/summary')).data
    assert.equal(summary.totalAttempts, 5)
    assert.equal(summary.averageScore, 7)
    assert.equal((await get('/api/analytics/activity')).data.recent.length, 5)
  })
})

describe('TEST 2: a different 10-20 page PDF; questions relate to its content with correct page numbers', () => {
  test('questions come only from the second document and cite the right pages', async () => {
    const db = await upload(buildPdf(DB_NOTES), 'database-notes.pdf')
    dbId = db.id
    assert.equal(db.pageCount, 10)
    assert.notEqual(dbId, osId)

    const topics: [string, number, RegExp][] = [
      ['normalization', 3, /first normal form|redundancy/i],
      ['B-plus tree index', 6, /B-plus tree|leaf/i],
      ['two-phase locking', 5, /locks?/i],
      ['write-ahead logging recovery', 8, /log record|checkpoint/i],
      ['replication sharding', 10, /shard/i],
    ]
    for (const [topic, page, text] of topics) {
      evalHandler = () => evaluation(8)
      calls = []
      const q = await ask(dbId, topic)
      assert.equal(q.status, 'ok', `"${topic}"`)
      assert.equal(q.question.materialId, dbId)
      assert.equal(q.question.sources[0].page, page, `"${topic}" should cite page ${page}`)
      assert.equal(q.question.sources[0].label, `Page ${page}`)
      const retrieved = passagesOf(calls[0])
      assert.match(retrieved.map((p) => p.text).join(' '), text, 'the passages sent to the model are about the topic')
      assert.doesNotMatch(calls[0].prompt, /semaphore|translation lookaside|inode/i, 'nothing from the other material leaks in')
      const done = await answer(q.question.id)
      assert.equal(done.evaluation.sources[0].page, page)
      assert.match(done.evaluation.sources[0].excerpt, text, 'the excerpt shown to the student is that page')
    }
  })
})

describe('TEST 3: a question outside the uploaded material', () => {
  test('the tutor reports insufficient evidence and never calls the AI', async () => {
    const attemptsBefore = (await get('/api/analytics/summary')).data.totalAttempts
    for (const topic of ['quantum entanglement', 'how to bake sourdough bread', 'Napoleon Bonaparte']) {
      calls = []
      const res = await ask(osId, topic)
      assert.equal(res.status, 'insufficient_evidence', topic)
      assert.match(res.message, /doesn't cover/)
      assert.match(res.message, /general knowledge/)
      assert.ok(res.suggestedTopics.length > 0, 'suggests topics that really are in the material')
      assert.equal(calls.length, 0, 'no AI call, so nothing can be invented')
    }
    assert.equal((await get('/api/analytics/summary')).data.totalAttempts, attemptsBefore, 'not counted as an attempt')
  })

  test('a topic that exists in the other material only is also reported as not covered', async () => {
    assert.equal((await ask(osId, 'normalization')).status, 'insufficient_evidence')
    assert.equal((await ask(dbId, 'translation lookaside buffer')).status, 'insufficient_evidence')
  })

  test('if the model itself finds the evidence insufficient, no question is created', async () => {
    const saved = llm.generateJson
    llm.generateJson = async () => JSON.stringify({ sufficient: false, question: '', learningObjective: '', expectedConcepts: [], supportingPassageIds: [] })
    try {
      assert.equal((await ask(osId, 'deadlock')).status, 'insufficient_evidence')
    } finally {
      llm.generateJson = saved
    }
  })
})

describe('TEST 4: language selection (plumbing; real wording needs a live check)', () => {
  test('English and Hindi are requested for questions and for feedback', async () => {
    for (const [lang, name] of [['en', 'English'], ['hi', 'Hindi']] as const) {
      calls = []
      evalHandler = () => evaluation(8, lang)
      const q = await ask(osId, 'deadlock', lang)
      assert.equal(q.question.language, lang)
      assert.match(calls[0].prompt, new RegExp(`write_in: ${name}`))
      if (lang === 'hi') assert.match(q.question.question, /हिन्दी/)
      const done = await answer(q.question.id)
      const evalPrompt = calls.at(-1)!.prompt
      assert.match(evalPrompt, new RegExp(`<output_language>${name}`), 'feedback language is passed to the model')
      assert.ok(done.evaluation.suggestedImprovement.length > 0)
      if (lang === 'hi') assert.match(done.evaluation.encouragement, /हिन्दी/)
    }
  })

  test('only the supported languages are accepted', async () => {
    const res = await post('/api/tutor/questions', { materialId: osId, topic: 'deadlock', questionType: 'why', difficulty: 'easy', language: 'fr' })
    assert.equal(res.status, 400)
  })
})

describe('TEST 5: two incorrect answers on one topic, then targeted practice', () => {
  test('the topic becomes a weak topic and practice uses the same material and topic', async () => {
    evalHandler = () => evaluation(2)
    const topic = 'disk scheduling head'
    const q1 = await ask(osId, topic)
    assert.equal((await answer(q1.question.id, 'I think it is about printers.')).evaluation.score, 2)
    let weak = (await get('/api/analytics/weak-topics')).data.topics as any[]
    assert.ok(!weak.some((t) => t.topic === topic), 'one wrong answer is not enough')

    const q2 = await ask(osId, topic)
    assert.notEqual(q1.question.id, q2.question.id)
    await answer(q2.question.id, 'Not sure, maybe about memory.')
    weak = (await get('/api/analytics/weak-topics')).data.topics as any[]
    const t = weak.find((x) => x.topic === topic)
    assert.ok(t, 'the topic is listed as needing practice')
    assert.equal(t.materialId, osId)
    assert.equal(t.materialName, 'operating-systems-notes.pdf')
    assert.equal(t.attempts, 2)
    assert.match(t.reason, /Needs more practice/)

    // the "Practice this topic" link carries material and topic, and the Learning Session reads them back
    const parsed = parsePracticeParams(new URL(buildPracticeUrl(t.materialId, t.topic), 'http://x').searchParams)
    assert.deepEqual(parsed, { practice: true, materialId: osId, topic })

    // practice = the same endpoints; the fresh question is about that material and page only
    calls = []
    evalHandler = () => evaluation(9)
    const p = await ask(parsed.materialId!, parsed.topic)
    assert.equal(p.status, 'ok')
    assert.equal(p.question.materialId, osId)
    assert.equal(p.question.sources[0].page, 9)
    assert.doesNotMatch(calls[0].prompt, /normal form|B-plus|shard/i)
    const done = await answer(p.question.id, 'The head sweeps across the disk serving requests on the way.')
    assert.equal(done.topicProgress.attempts, 3)
    assert.equal(done.topicProgress.latestScore, 9)
    assert.equal(done.topicProgress.trend, 'improving')
  })
})
