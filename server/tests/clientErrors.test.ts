import assert from 'node:assert/strict'
import { afterEach, describe, test } from 'node:test'
import { ApiError, request, TIMED_OUT, UNREACHABLE } from '../../src/api/client.ts'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

const failWith = (err: unknown) => {
  globalThis.fetch = (async () => {
    throw err
  }) as typeof fetch
}
const reply = (status: number, body: unknown, raw = false) => {
  globalThis.fetch = (async () => new Response(raw ? String(body) : JSON.stringify(body), { status })) as typeof fetch
}

describe('browser API client error messages', () => {
  test('a slow AI response is reported as a timeout, not as a missing server', async () => {
    failWith(new DOMException('signal timed out', 'TimeoutError'))
    await assert.rejects(request('/x'), (e: ApiError) => e.code === 'TIMEOUT' && e.message === TIMED_OUT)
  })
  test('a network failure says the server cannot be reached and does not claim a dev-only fix', async () => {
    failWith(new TypeError('fetch failed'))
    await assert.rejects(request('/x'), (e: ApiError) => e.code === 'NETWORK' && e.message === UNREACHABLE)
    assert.match(UNREACHABLE, /starting up/)
  })
  test('a proxy error page (non-JSON 502) is treated as unreachable', async () => {
    reply(502, '<html>Bad gateway</html>', true)
    await assert.rejects(request('/x'), (e: ApiError) => e.message === UNREACHABLE)
  })
  test('the server\'s own error message is passed through', async () => {
    reply(429, { error: { code: 'RATE_LIMITED', message: 'Too many requests. Please wait a moment and try again.' } })
    await assert.rejects(request('/x'), (e: ApiError) => e.code === 'RATE_LIMITED' && e.status === 429 && /Too many/.test(e.message))
  })
  test('successful data is unwrapped', async () => {
    reply(200, { data: { ok: true } })
    assert.deepEqual(await request('/x'), { ok: true })
  })
})
