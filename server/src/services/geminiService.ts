import { ApiError, GoogleGenAI } from '@google/genai'
import { geminiSettings, type GeminiSettings } from '../config.ts'
import { AppError } from '../middleware/errorHandler.ts'

export interface LlmRequest {
  system: string // trusted instructions
  prompt: string // untrusted data (student input, study material) inside delimited blocks
  schema: Record<string, unknown> // JSON schema the reply must follow
}

/** The only thing the tutor needs from an AI provider. Tests replace this with a mock. */
export interface LlmClient {
  generateJson(req: LlmRequest): Promise<string>
}

export interface GeminiClientOptions extends Partial<GeminiSettings> {
  baseUrl?: string // for tests against a local fake server only
}

function redact(text: string, key: string | null): string {
  return key ? text.split(key).join('[redacted]') : text
}

/** Turns provider failures into safe, user-facing errors. Raw provider messages are never returned to the browser. */
export function mapProviderError(err: unknown, settings: { apiKey: string | null; model: string }): AppError {
  if (err instanceof AppError) return err
  const name = err instanceof Error ? err.name : ''
  const message = err instanceof Error ? err.message : ''
  const status = err instanceof ApiError ? err.status : undefined

  if (name === 'AbortError' || name === 'TimeoutError' || /timed? ?out|aborted/i.test(message))
    return new AppError(504, 'AI_TIMEOUT', 'The AI took too long to respond. Please try again.')
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(message))
    return new AppError(429, 'AI_QUOTA', 'The AI service is busy or the usage quota has been reached. Wait a moment and try again.')
  if (status === 401 || status === 403 || /API key not valid|API_KEY_INVALID|PERMISSION_DENIED/i.test(message))
    return new AppError(502, 'AI_AUTH', 'The AI service rejected the configured API key. Check GEMINI_API_KEY in server/.env and restart the server.')
  if (status === 404 || /not found|not supported for generateContent/i.test(message))
    return new AppError(502, 'AI_MODEL_UNAVAILABLE', `The AI model "${settings.model}" is not available. Set GEMINI_MODEL in server/.env to a supported model and restart.`)
  // Log a short, redacted summary for the developer. No prompts, answers or keys.
  console.error(`[mentora] Gemini request failed (status ${status ?? 'n/a'}): ${redact(message, settings.apiKey).slice(0, 160)}`)
  return new AppError(502, 'AI_PROVIDER_ERROR', 'The AI service returned an error. Please try again in a moment.')
}

export function createGeminiClient(options: GeminiClientOptions = {}): LlmClient {
  const base = geminiSettings()
  const settings = { ...base, ...Object.fromEntries(Object.entries(options).filter(([, v]) => v !== undefined)) } as GeminiSettings & { baseUrl?: string }
  return {
    async generateJson(req) {
      const current = options.apiKey !== undefined || options.model !== undefined ? settings : { ...settings, ...geminiSettings() }
      if (!current.apiKey) {
        throw new AppError(
          503,
          'AI_NOT_CONFIGURED',
          'The AI tutor is not configured. Add GEMINI_API_KEY to server/.env (or your host\'s environment settings) and restart the server.',
        )
      }
      try {
        const ai = new GoogleGenAI({
          apiKey: current.apiKey,
          httpOptions: { timeout: current.timeoutMs, ...(settings.baseUrl ? { baseUrl: settings.baseUrl } : {}) },
        })
        const res = await ai.models.generateContent({
          model: current.model,
          contents: req.prompt,
          config: {
            systemInstruction: req.system,
            responseMimeType: 'application/json',
            responseJsonSchema: req.schema,
            abortSignal: AbortSignal.timeout(current.timeoutMs),
          },
        })
        if (res.promptFeedback?.blockReason)
          throw new AppError(422, 'AI_BLOCKED', 'The AI declined to process this request. Try rephrasing the topic.')
        const text = res.text
        if (!text) throw new AppError(502, 'AI_BAD_RESPONSE', 'The AI returned an empty response. Please try again.')
        return text
      } catch (err) {
        throw mapProviderError(err, current)
      }
    },
  }
}
