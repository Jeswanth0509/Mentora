/**
 * Minimal REAL Gemini check. Not part of `npm test` (which never makes paid calls).
 * Run with:  npm run test:gemini
 * It reports whether a key was detected (never the key itself) and makes one tiny request.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { geminiSettings } from '../src/config.ts'
import { createGeminiClient } from '../src/services/geminiService.ts'

const settings = geminiSettings()
console.log(`GEMINI_API_KEY detected: ${settings.apiKey ? 'yes' : 'no'}`)
console.log(`Model: ${settings.model}`)

test('real Gemini request succeeds', { skip: settings.apiKey ? false : 'No GEMINI_API_KEY found in server/.env, so no real request was made.' }, async () => {
  const raw = await createGeminiClient().generateJson({
    system: 'Reply with JSON only.',
    prompt: 'Return an object with the boolean field "ok" set to true.',
    schema: { type: 'object', properties: { ok: { type: 'boolean' } }, required: ['ok'] },
  })
  assert.equal((JSON.parse(raw) as { ok: unknown }).ok, true)
  console.log('Real Gemini request: success')
})
