import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const projectDir = path.resolve(serverDir, '..')

// Optional local env files (never committed). Node 22 has a built-in loader that does not override
// variables that are already set, so server/.env takes priority over the project-root .env.
for (const envFile of [path.join(serverDir, '.env'), path.join(projectDir, '.env')]) {
  if (existsSync(envFile)) process.loadEnvFile(envFile)
}

export type Env = Record<string, string | undefined>

/**
 * Where data lives. MENTORA_STORAGE_DIR is the easy option for hosting (point it at a persistent disk; data and
 * uploads go in subfolders). MENTORA_DATA_DIR / MENTORA_UPLOADS_DIR override each folder individually.
 */
export function resolveStorage(env: Env, defaultRoot: string): { dataDir: string; uploadsDir: string; custom: boolean } {
  const root = env.MENTORA_STORAGE_DIR ? path.resolve(env.MENTORA_STORAGE_DIR) : null
  const dataDir = env.MENTORA_DATA_DIR ? path.resolve(env.MENTORA_DATA_DIR) : path.join(root ?? defaultRoot, 'data')
  const uploadsDir = env.MENTORA_UPLOADS_DIR ? path.resolve(env.MENTORA_UPLOADS_DIR) : path.join(root ?? defaultRoot, 'uploads')
  return { dataDir, uploadsDir, custom: Boolean(root || env.MENTORA_DATA_DIR || env.MENTORA_UPLOADS_DIR) }
}

const isProduction = process.env.NODE_ENV === 'production'
const storage = resolveStorage(process.env, serverDir)
const intEnv = (v: string | undefined, fallback: number) => (v !== undefined && v.trim() !== '' && Number.isInteger(Number(v)) ? Number(v) : fallback)

export const config = {
  isProduction,
  port: Number(process.env.PORT) || 8787,
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  dataDir: storage.dataDir,
  uploadsDir: storage.uploadsDir,
  storageIsCustom: storage.custom,
  /** The built React app (npm run build). Served by this server in production, so one service does everything. */
  staticDir: process.env.MENTORA_STATIC_DIR ? path.resolve(process.env.MENTORA_STATIC_DIR) : path.join(projectDir, 'dist'),
  serveFrontend: process.env.SERVE_FRONTEND ? process.env.SERVE_FRONTEND !== '0' : isProduction,
  /** Requests per minute per IP for uploads and AI calls. 0 turns the limiter off (the default outside production). */
  rateLimitPerMinute: Math.max(0, intEnv(process.env.RATE_LIMIT_PER_MINUTE, isProduction ? 60 : 0)),
  /** Number of reverse-proxy hops to trust for the client IP (hosting platforms put one proxy in front). */
  trustProxyHops: Math.max(0, intEnv(process.env.TRUST_PROXY, isProduction ? 1 : 0)),
}

export const limits = {
  maxPdfBytes: 20 * 1024 * 1024,
  maxTextChars: 500_000,
  maxTitleChars: 200,
  minReadableChars: 40,
}

/** Default: the current stable Gemini Flash model (checked against ai.google.dev/gemini-api/docs/models). */
export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash'

export interface GeminiSettings {
  apiKey: string | null
  model: string
  timeoutMs: number
}

const isPlaceholder = (v: string) => !v || /^your_/i.test(v)

/** Read lazily so tests can change process.env. The key is only ever passed to the SDK, never logged. */
export function geminiSettings(): GeminiSettings {
  const key = (process.env.GEMINI_API_KEY ?? '').trim()
  const model = (process.env.GEMINI_MODEL ?? '').trim()
  return {
    apiKey: isPlaceholder(key) ? null : key,
    model: isPlaceholder(model) ? DEFAULT_GEMINI_MODEL : model,
    timeoutMs: Number(process.env.GEMINI_TIMEOUT_MS) || 45_000,
  }
}

export const tutorLimits = {
  maxTopicChars: 120,
  maxAnswerChars: 4000,
  minAnswerChars: 5,
  maxStoredQuestions: 300,
  retrievedPassages: 5,
  maxEvidenceChars: 5000,
}

/**
 * Weak-topic rule, kept in one place so it can be tuned.
 * A topic needs practice when it has at least `minAttempts` attempts and an average of `lowScore` or less,
 * OR when its most recent `consecutiveLow` attempts in a row all scored `lowScore` or less.
 */
export const analyticsConfig = {
  lowScore: 5, // out of 10
  minAttempts: 2,
  consecutiveLow: 2,
  trendDelta: 1, // change between the latest two scores that counts as improving / dipping
  minAttemptsForTrendChart: 3,
  recentScoresShown: 10,
  maxActivityItems: 50,
  defaultActivityItems: 20,
}
