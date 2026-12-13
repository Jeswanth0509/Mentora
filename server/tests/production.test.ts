/* eslint-disable @typescript-eslint/no-explicit-any */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import type { Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, describe, test } from 'node:test'
import { createApp } from '../src/app.ts'
import { resolveStorage } from '../src/config.ts'
import type { LlmClient } from '../src/services/geminiService.ts'
import { MaterialStorage } from '../src/services/materialStorage.ts'
import { checkWritable, findConfigProblems, type CheckInput } from '../src/startupChecks.ts'

const noLlm: LlmClient = { generateJson: async () => '{}' }

describe('storage location (deployment-provided persistent disk)', () => {
  test('MENTORA_STORAGE_DIR puts data and uploads under one root', () => {
    const r = resolveStorage({ MENTORA_STORAGE_DIR: '/var/data/mentora' }, '/app/server')
    assert.deepEqual(r, { dataDir: '/var/data/mentora/data', uploadsDir: '/var/data/mentora/uploads', custom: true })
  })
  test('the individual variables override the root', () => {
    const r = resolveStorage({ MENTORA_STORAGE_DIR: '/disk', MENTORA_DATA_DIR: '/elsewhere/d' }, '/app/server')
    assert.equal(r.dataDir, '/elsewhere/d')
    assert.equal(r.uploadsDir, '/disk/uploads')
  })
  test('without any variable it uses the project default and says so', () => {
    const r = resolveStorage({}, '/app/server')
    assert.deepEqual(r, { dataDir: '/app/server/data', uploadsDir: '/app/server/uploads', custom: false })
  })
  test('data in a custom location survives a restart', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'mentora-disk-'))
    const { dataDir, uploadsDir } = resolveStorage({ MENTORA_STORAGE_DIR: root }, '/unused')
    const first = new MaterialStorage(dataDir, uploadsDir)
    await first.init()
    const id = MaterialStorage.newId()
    await first.save(
      { id, name: 'n', type: 'Text', contentType: 'text/plain', uploadedAt: new Date().toISOString(), sizeBytes: 3, pageCount: null, wordCount: 1, charCount: 3, extractionStatus: 'extracted', statusMessage: null, preview: 'abc' },
      { id, text: 'abc', pages: null },
    )
    const second = new MaterialStorage(dataDir, uploadsDir)
    await second.init()
    assert.equal((await second.list()).length, 1)
    assert.equal((await second.getContent(id))?.text, 'abc')
    await rm(root, { recursive: true, force: true })
  })
})

describe('startup configuration checks', () => {
  const base: CheckInput = { env: {}, isProduction: true, serveFrontend: false, staticDir: '/nope', storageIsCustom: true, dataDir: '/d' }
  const check = (over: Partial<CheckInput> & { env?: Record<string, string> }) => findConfigProblems({ ...base, ...over, env: { ...base.env, ...over.env } })

  test('production without a Gemini key is a startup error', () => {
    assert.match(check({}).errors.join(' '), /GEMINI_API_KEY is not set/)
    assert.match(check({ env: { GEMINI_API_KEY: 'your_gemini_api_key_here' } }).errors.join(' '), /GEMINI_API_KEY/)
  })
  test('it can be explicitly allowed, and development only warns', () => {
    const allowed = check({ env: { MENTORA_ALLOW_NO_AI: '1' } })
    assert.deepEqual(allowed.errors, [])
    assert.match(allowed.warnings.join(' '), /AI tutor is disabled/)
    const dev = check({ isProduction: false })
    assert.deepEqual(dev.errors, [])
    assert.equal(dev.warnings.length, 1)
  })
  test('a configured key passes and its value is never printed', () => {
    const secret = 'abc-super-secret-value-123'
    const r = check({ env: { GEMINI_API_KEY: secret, PORT: 'abc' } })
    assert.match(r.errors.join(' '), /PORT must be a whole number/)
    assert.doesNotMatch(JSON.stringify(r), /abc-super-secret/)
    assert.deepEqual(check({ env: { GEMINI_API_KEY: secret } }).errors, [])
  })
  test('invalid PORT and rate-limit values are rejected', () => {
    for (const port of ['0', '70000', '80.5', 'x']) assert.equal(check({ env: { GEMINI_API_KEY: 'k', PORT: port } }).errors.length, 1, port)
    assert.equal(check({ env: { GEMINI_API_KEY: 'k', PORT: '10000' } }).errors.length, 0)
    assert.equal(check({ env: { GEMINI_API_KEY: 'k', RATE_LIMIT_PER_MINUTE: '-1' } }).errors.length, 1)
  })
  test('a missing frontend build is an error only when the server must serve it', () => {
    const env = { GEMINI_API_KEY: 'k' }
    assert.match(check({ env, serveFrontend: true }).errors.join(' '), /npm run build/)
    assert.deepEqual(check({ env, serveFrontend: false }).errors, [])
  })
  test('production with the default (ephemeral) data folder warns', () => {
    const w = check({ env: { GEMINI_API_KEY: 'k' }, storageIsCustom: false }).warnings.join(' ')
    assert.match(w, /MENTORA_STORAGE_DIR/)
    assert.deepEqual(check({ env: { GEMINI_API_KEY: 'k' }, storageIsCustom: true }).warnings, [])
  })
  test('writability check passes for a normal folder and explains a bad one', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'mentora-w-'))
    assert.equal(await checkWritable(path.join(dir, 'new', 'nested')), null)
    const file = path.join(dir, 'a-file')
    await writeFile(file, 'x')
    assert.match((await checkWritable(path.join(file, 'sub'))) ?? '', /not writable/)
    await rm(dir, { recursive: true, force: true })
  })
})

describe('single-service production server', () => {
  let tmp: string
  let server: Server
  let base: string
  before(async () => {
    tmp = await mkdtemp(path.join(tmpdir(), 'mentora-prod-'))
    const dist = path.join(tmp, 'dist')
    await mkdir(path.join(dist, 'assets'), { recursive: true })
    await writeFile(path.join(dist, 'index.html'), '<!doctype html><title>MENTORA</title><div id="root"></div>')
    await writeFile(path.join(dist, 'assets', 'index-abc123.js'), 'console.log("app")')
    await writeFile(path.join(dist, 'favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>')
    const storage = new MaterialStorage(path.join(tmp, 'data'), path.join(tmp, 'uploads'))
    await storage.init()
    await new Promise<void>((resolve) => {
      server = createApp(storage, { llm: noLlm, staticDir: dist, rateLimitPerMinute: 0 }).listen(0, () => resolve())
    })
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
  })
  after(async () => {
    await new Promise<void>((r) => server.close(() => r()))
    await rm(tmp, { recursive: true, force: true })
  })

  test('health works alongside the frontend', async () => {
    const res = await fetch(`${base}/api/health`)
    assert.equal(res.status, 200)
    assert.equal(((await res.json()) as any).data.status, 'ok')
  })
  test('client-side routes return the app shell', async () => {
    for (const route of ['/', '/dashboard', '/library', '/tutor', '/weak-topics', '/progress', '/some/deep/route']) {
      const res = await fetch(`${base}${route}`)
      assert.equal(res.status, 200, route)
      assert.match(await res.text(), /<div id="root">/)
      assert.equal(res.headers.get('cache-control'), 'no-cache')
    }
  })
  test('built assets are served and cached; the html is not', async () => {
    const js = await fetch(`${base}/assets/index-abc123.js`)
    assert.equal(js.status, 200)
    assert.match(js.headers.get('cache-control') ?? '', /immutable/)
    assert.equal(await js.text(), 'console.log("app")')
    assert.equal((await fetch(`${base}/favicon.svg`)).headers.get('cache-control'), 'no-cache')
  })
  test('unknown API paths and missing files stay JSON/404, not the app shell', async () => {
    const api = await fetch(`${base}/api/nope`)
    assert.equal(api.status, 404)
    assert.equal(((await api.json()) as any).error.code, 'NOT_FOUND')
    assert.equal((await fetch(`${base}/assets/missing.js`)).status, 404)
    assert.equal((await fetch(`${base}/api`)).status, 404)
  })
  test('path traversal cannot read files outside the build folder', async () => {
    for (const p of ['/..%2f..%2fdata%2fmaterials.json', '/%2e%2e/%2e%2e/etc/passwd', '/assets/..%2f..%2f..%2fetc%2fpasswd']) {
      const res = await fetch(`${base}${p}`)
      const body = await res.text()
      assert.doesNotMatch(body, /root:|"id"/, p)
    }
  })
  test('basic security headers are set and the server does not advertise Express', async () => {
    const res = await fetch(`${base}/api/health`)
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(res.headers.get('x-frame-options'), 'DENY')
    assert.equal(res.headers.get('referrer-policy'), 'same-origin')
    assert.equal(res.headers.get('x-powered-by'), null)
  })
  test('without a frontend build the server is API-only', async () => {
    const storage = new MaterialStorage(path.join(tmp, 'data2'), path.join(tmp, 'uploads2'))
    await storage.init()
    const srv = createApp(storage, { llm: noLlm, staticDir: path.join(tmp, 'does-not-exist') }).listen(0)
    await new Promise((r) => srv.once('listening', r))
    const b = `http://127.0.0.1:${(srv.address() as { port: number }).port}`
    assert.equal((await fetch(`${b}/library`)).status, 404)
    assert.equal((await fetch(`${b}/api/health`)).status, 200)
    srv.close()
  })
})

describe('rate limiting (protects the Gemini quota and disk on a public deployment)', () => {
  let tmp: string
  let server: Server
  let base: string
  before(async () => {
    tmp = await mkdtemp(path.join(tmpdir(), 'mentora-rate-'))
    const storage = new MaterialStorage(path.join(tmp, 'data'), path.join(tmp, 'uploads'))
    await storage.init()
    await new Promise<void>((resolve) => {
      server = createApp(storage, { llm: noLlm, rateLimitPerMinute: 3, trustProxyHops: 1 }).listen(0, () => resolve())
    })
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
  })
  after(async () => {
    await new Promise<void>((r) => server.close(() => r()))
    await rm(tmp, { recursive: true, force: true })
  })
  const text = (ip: string) =>
    fetch(`${base}/api/materials/text`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify({ title: 't', content: 'Some study text here.' }) })

  test('requests over the limit get a clear 429 with Retry-After; other clients are unaffected', async () => {
    for (let i = 0; i < 3; i++) assert.equal((await text('10.0.0.1')).status, 201)
    const limited = await text('10.0.0.1')
    assert.equal(limited.status, 429)
    assert.ok(Number(limited.headers.get('retry-after')) >= 1)
    assert.equal(((await limited.json()) as any).error.code, 'RATE_LIMITED')
    assert.equal((await text('10.0.0.2')).status, 201, 'a different client has its own allowance')
  })
  test('reading data is not limited', async () => {
    for (let i = 0; i < 10; i++) assert.equal((await fetch(`${base}/api/materials`, { headers: { 'x-forwarded-for': '10.0.0.1' } })).status, 200)
    assert.equal((await fetch(`${base}/api/health`)).status, 200)
  })
  test('the AI endpoints are limited too', async () => {
    const q = () => fetch(`${base}/api/tutor/questions`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.0.0.9' }, body: '{}' })
    for (let i = 0; i < 3; i++) assert.equal((await q()).status, 400, 'validation error, but counted')
    assert.equal((await q()).status, 429)
  })
  test('materials.json is untouched by rejected requests', async () => {
    const stored = JSON.parse(await readFile(path.join(tmp, 'data', 'materials.json'), 'utf8'))
    assert.equal(stored.length, 4, 'only the four allowed saves were stored')
  })
})
