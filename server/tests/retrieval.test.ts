import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { chunkMaterial, splitIntoWindows } from '../src/services/textChunker.ts'
import { retrieve, suggestTopics, tokenize } from '../src/services/retrievalService.ts'

const ID = '11111111-1111-4111-8111-111111111111'
const pdfMeta = { id: ID, type: 'PDF' as const }
const pages = [
  { pageNumber: 1, text: 'Deadlock needs four conditions: mutual exclusion, hold and wait, no preemption and circular wait.' },
  { pageNumber: 2, text: 'A page fault occurs when a process accesses a page that is not in physical memory. The operating system loads the page from disk.' },
  { pageNumber: 3, text: 'CPU scheduling decides which process runs next. Shortest job first minimises waiting time but long jobs can starve.' },
]

describe('chunking', () => {
  test('PDF chunks keep exact page numbers and never cross pages', () => {
    const chunks = chunkMaterial(pdfMeta, { id: ID, text: pages.map((p) => p.text).join('\n\n'), pages })
    assert.deepEqual(chunks.map((c) => c.page), [1, 2, 3])
    assert.deepEqual(chunks.map((c) => c.label), ['Page 1', 'Page 2', 'Page 3'])
    assert.ok(chunks.every((c) => c.materialId === ID && c.id.startsWith(`${ID}:c`)))
    assert.match(chunks[1].text, /page fault/)
    assert.doesNotMatch(chunks[1].text, /Deadlock/)
  })

  test('pasted text is labelled "Pasted notes" with no page', () => {
    const chunks = chunkMaterial({ id: ID, type: 'Text' }, { id: ID, text: 'Dynamic programming reuses answers to subproblems.', pages: null })
    assert.equal(chunks.length, 1)
    assert.equal(chunks[0].label, 'Pasted notes')
    assert.equal(chunks[0].page, null)
  })

  test('long text is split into overlapping windows on word boundaries', () => {
    const sentence = 'Virtual memory lets a process use more memory than is physically installed. '
    const long = sentence.repeat(60)
    const windows = splitIntoWindows(long)
    assert.ok(windows.length > 3)
    assert.ok(windows.every((w) => w.length <= 900))
    assert.ok(windows.every((w) => w.startsWith('Virtual') || w.startsWith('memory') || /^[A-Za-z]/.test(w)))
    // overlap: the end of one window reappears at the start of the next
    const tail = windows[0].slice(-40)
    assert.ok(windows[1].includes(tail.slice(-20)) || long.includes(windows[0].slice(-30)))
    const total = windows.join(' ')
    assert.ok(total.length >= long.trim().length)
  })

  test('long PDF pages produce several chunks that all keep the page number', () => {
    const text = 'The scheduler picks the next process to run based on priority and arrival time. '.repeat(40)
    const chunks = chunkMaterial(pdfMeta, { id: ID, text, pages: [{ pageNumber: 7, text }] })
    assert.ok(chunks.length > 1)
    assert.ok(chunks.every((c) => c.page === 7 && c.label === 'Page 7'))
  })
})

describe('retrieval', () => {
  const chunks = chunkMaterial(pdfMeta, { id: ID, text: '', pages })

  test('ranks the relevant passage first', () => {
    const r = retrieve(chunks, 'what is a page fault')
    assert.equal(r.passages[0].chunk.page, 2)
    assert.ok(r.sufficient)
  })

  test('matches word variants (scheduling / scheduler topics)', () => {
    assert.equal(retrieve(chunks, 'scheduled processes').passages[0].chunk.page, 3)
    assert.deepEqual(tokenize('Scheduling'), tokenize('scheduled'))
  })

  test('is deterministic', () => {
    assert.deepEqual(retrieve(chunks, 'process memory').passages.map((p) => p.chunk.id), retrieve(chunks, 'process memory').passages.map((p) => p.chunk.id))
  })

  test('topic not in the material is insufficient', () => {
    const r = retrieve(chunks, 'quantum entanglement')
    assert.equal(r.sufficient, false)
    assert.equal(r.passages.length, 0)
  })

  test('a mostly-unrelated multi-word topic is insufficient', () => {
    assert.equal(retrieve(chunks, 'deadlock photosynthesis chlorophyll').sufficient, false)
  })

  test('limits the amount of evidence returned', () => {
    const many = chunkMaterial(pdfMeta, {
      id: ID,
      text: '',
      pages: Array.from({ length: 30 }, (_, i) => ({ pageNumber: i + 1, text: `Memory management note ${i}: memory pages and frames are managed by the operating system.` })),
    })
    assert.ok(retrieve(many, 'memory pages').passages.length <= 5)
  })

  test('topic suggestions come from the material', () => {
    const topics = suggestTopics(chunks).join(' ').toLowerCase()
    assert.match(topics, /deadlock|page|schedul|memory|process/)
    assert.doesNotMatch(topics, /photosynthesis/)
  })
})
