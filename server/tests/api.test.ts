import assert from 'node:assert/strict'
import type { Server } from 'node:http'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, describe, test } from 'node:test'
import { createApp } from '../src/app.ts'
import { MaterialStorage } from '../src/services/materialStorage.ts'
import { makePdf } from './pdfFixture.ts'

let tmp: string
let dataDir: string
let uploadsDir: string
let server: Server
let storage: MaterialStorage
let base: string

async function start() {
  storage = new MaterialStorage(dataDir, uploadsDir)
  await storage.init()
  await new Promise<void>((resolve) => {
    server = createApp(storage).listen(0, () => resolve())
  })
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
}
const stop = () => new Promise<void>((resolve) => server.close(() => resolve()))

function pdfForm(buf: Buffer | Uint8Array, filename = 'notes.pdf', type = 'application/pdf') {
  const form = new FormData()
  form.append('file', new Blob([new Uint8Array(buf)], { type }), filename)
  return form
}
/* eslint-disable @typescript-eslint/no-explicit-any */
const upload = (form: FormData) => fetch(`${base}/api/materials/upload`, { method: 'POST', body: form })
const postText = (body: unknown) =>
  fetch(`${base}/api/materials/text`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

before(async () => {
  tmp = await mkdtemp(path.join(tmpdir(), 'mentora-test-'))
  dataDir = path.join(tmp, 'data')
  uploadsDir = path.join(tmp, 'uploads')
  await start()
})
after(async () => {
  await stop()
  await rm(tmp, { recursive: true, force: true })
})

const PAGES = ['Deadlock needs four conditions.\nMutual exclusion is the first.', 'Paging uses a page table.\nA page fault loads the page from disk.', 'Scheduling decides which process runs next on the CPU.']
let pdfId = ''
let textId = ''

describe('MENTORA API', () => {
  test('1. health endpoint responds', async () => {
    const res = await fetch(`${base}/api/health`)
    assert.equal(res.status, 200)
    assert.equal(((await res.json()) as any).data.status, 'ok')
  })

  test('empty library returns an empty list', async () => {
    const body: any = await (await fetch(`${base}/api/materials`)).json()
    assert.deepEqual(body.data, [])
  })

  test('2-4. valid PDF upload works, text is readable, pages are preserved', async () => {
    const res = await upload(pdfForm(makePdf(PAGES), 'OS notes.pdf'))
    assert.equal(res.status, 201)
    const { data } = (await res.json()) as any
    pdfId = data.id
    assert.equal(data.name, 'OS notes.pdf')
    assert.equal(data.type, 'PDF')
    assert.equal(data.pageCount, 3)
    assert.equal(data.extractionStatus, 'extracted')
    assert.match(data.preview, /Deadlock needs four conditions/)
    assert.ok(!JSON.stringify(data).includes(tmp), 'no filesystem path in response')

    const detail = ((await (await fetch(`${base}/api/materials/${pdfId}`)).json()) as any).data
    assert.equal(detail.pages.length, 3)
    assert.deepEqual(detail.pages.map((p: { pageNumber: number }) => p.pageNumber), [1, 2, 3])
    assert.match(detail.pages[0].text, /Mutual exclusion/)
    assert.match(detail.pages[1].text, /page fault/)
    assert.doesNotMatch(detail.pages[0].text, /page fault/)
    assert.equal(detail.contentType, 'application/pdf')
  })

  test('5. invalid files are rejected', async () => {
    const txt = await upload(pdfForm(Buffer.from('hello'), 'notes.txt', 'text/plain'))
    assert.equal(txt.status, 415)
    const wrongMime = await upload(pdfForm(makePdf(PAGES), 'a.pdf', 'text/plain'))
    assert.equal(wrongMime.status, 415)
    const fake = await upload(pdfForm(Buffer.from('this is not a pdf at all'), 'fake.pdf'))
    assert.equal(fake.status, 415)
    assert.equal(((await fake.json()) as any).error.code, 'INVALID_PDF')
    const broken = await upload(pdfForm(Buffer.from('%PDF-1.4\ngarbage garbage'), 'broken.pdf'))
    assert.equal(broken.status, 422)
    const none = await upload(new FormData())
    assert.equal(none.status, 400)
  })

  test('image-only PDF is rejected with an OCR message', async () => {
    const res = await upload(pdfForm(makePdf(['', '']), 'scan.pdf'))
    assert.equal(res.status, 422)
    const body: any = await res.json()
    assert.equal(body.error.code, 'NO_READABLE_TEXT')
    assert.match(body.error.message, /OCR is not supported/)
  })

  test('PDF with some empty pages is stored as partial', async () => {
    const res = await upload(pdfForm(makePdf(['Enough readable text on the first page to count as real content.', '']), 'mixed.pdf'))
    assert.equal(res.status, 201)
    const { data } = (await res.json()) as any
    assert.equal(data.extractionStatus, 'partial')
    assert.match(data.statusMessage, /1 of 2 pages/)
    await fetch(`${base}/api/materials/${data.id}`, { method: 'DELETE' })
  })

  test('6. oversized files are rejected', async () => {
    const big = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(21 * 1024 * 1024, 0x20)])
    const res = await upload(pdfForm(big, 'big.pdf'))
    assert.equal(res.status, 413)
    assert.equal(((await res.json()) as any).error.code, 'FILE_TOO_LARGE')
  })

  test('7. pasted text can be saved; validation works', async () => {
    const res = await postText({ title: '  Chapter 3  ', content: 'Dynamic programming reuses answers.\r\nIt needs optimal substructure.' })
    assert.equal(res.status, 201)
    const { data } = (await res.json()) as any
    textId = data.id
    assert.equal(data.name, 'Chapter 3')
    assert.equal(data.type, 'Text')
    assert.equal(data.pageCount, null)
    assert.equal(data.wordCount, 8)

    assert.equal((await postText({ title: '', content: 'x' })).status, 400)
    assert.equal((await postText({ title: 'x', content: '   ' })).status, 400)
    assert.equal((await postText({ title: 5, content: 'x' })).status, 400)
    assert.equal((await postText({ title: 'x', content: 'a'.repeat(500_001) })).status, 413)
    const badJson = await fetch(`${base}/api/materials/text`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{nope' })
    assert.equal(badJson.status, 400)
  })

  test('9. detail endpoint returns text and metadata', async () => {
    const detail = ((await (await fetch(`${base}/api/materials/${textId}`)).json()) as any).data
    assert.equal(detail.pages, null)
    assert.equal(detail.contentType, 'text/plain')
    assert.match(detail.text, /optimal substructure/)
    assert.ok(!detail.text.includes('\r'))
  })

  test('list returns all materials, newest first', async () => {
    const { data } = (await (await fetch(`${base}/api/materials`)).json()) as any
    assert.equal(data.length, 2)
    assert.equal(data[0].id, textId)
    assert.ok(!('text' in data[0]), 'list returns metadata only')
  })

  test('path traversal and bad ids are refused', async () => {
    assert.equal((await fetch(`${base}/api/materials/..%2F..%2Fetc%2Fpasswd`)).status, 400)
    assert.equal((await fetch(`${base}/api/materials/not-a-uuid`, { method: 'DELETE' })).status, 400)
    assert.equal((await fetch(`${base}/api/materials/00000000-0000-4000-8000-000000000000`)).status, 404)
  })

  test('unknown API routes return JSON 404', async () => {
    const res = await fetch(`${base}/api/nope`)
    assert.equal(res.status, 404)
    assert.equal(((await res.json()) as any).error.code, 'NOT_FOUND')
  })

  test('8. materials survive a backend restart', async () => {
    await stop()
    await start()
    const { data } = (await (await fetch(`${base}/api/materials`)).json()) as any
    assert.equal(data.length, 2)
    const detail = ((await (await fetch(`${base}/api/materials/${pdfId}`)).json()) as any).data
    assert.equal(detail.pages.length, 3)
  })

  test('10. delete removes metadata and stored files', async () => {
    assert.deepEqual(await storage.countFiles(), { pdfs: 1, texts: 2 })
    const res = await fetch(`${base}/api/materials/${pdfId}`, { method: 'DELETE' })
    assert.equal(res.status, 200)
    assert.equal((await fetch(`${base}/api/materials/${pdfId}`)).status, 404)
    assert.equal((await fetch(`${base}/api/materials/${pdfId}`, { method: 'DELETE' })).status, 404)
    assert.deepEqual(await storage.countFiles(), { pdfs: 0, texts: 1 })
    await fetch(`${base}/api/materials/${textId}`, { method: 'DELETE' })
    assert.deepEqual(((await (await fetch(`${base}/api/materials`)).json()) as any).data, [])
  })

  test('corrupted metadata file is handled safely', async () => {
    await stop()
    await writeFile(path.join(dataDir, 'materials.json'), '{ this is not json')
    await start()
    const res = await fetch(`${base}/api/materials`)
    assert.equal(res.status, 200)
    assert.deepEqual(((await res.json()) as any).data, [])
    assert.equal((await postText({ title: 'After corruption', content: 'Still works.' })).status, 201)
  })
})
