import cors from 'cors'
import express from 'express'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { config } from './config.ts'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.ts'
import { rateLimit } from './middleware/rateLimit.ts'
import { analyticsRouter } from './routes/analytics.ts'
import { materialsRouter } from './routes/materials.ts'
import { tutorRouter } from './routes/tutor.ts'
import { AnalyticsService } from './services/analyticsService.ts'
import { AttemptStorage } from './services/attemptStorage.ts'
import { createGeminiClient, type LlmClient } from './services/geminiService.ts'
import type { MaterialStorage } from './services/materialStorage.ts'
import { QuestionStorage } from './services/questionStorage.ts'
import { TutorService } from './services/tutorService.ts'

export interface AppOptions {
  corsOrigins?: string[]
  llm?: LlmClient // defaults to Gemini; tests pass a mock
  questions?: QuestionStorage
  attempts?: AttemptStorage
  aiConfigured?: () => boolean
  staticDir?: string | null // built frontend to serve (production); null/undefined serves the API only
  rateLimitPerMinute?: number // uploads and AI calls per IP per minute; 0 = off
  trustProxyHops?: number
}

export function createApp(storage: MaterialStorage, options: AppOptions = {}) {
  const questions = options.questions ?? new QuestionStorage(storage.dataDir)
  const attempts = options.attempts ?? new AttemptStorage(storage.dataDir)
  const analytics = new AnalyticsService(attempts, storage)
  const tutor = new TutorService({ llm: options.llm ?? createGeminiClient(), materials: storage, questions, attempts, analytics })

  const app = express()
  app.disable('x-powered-by')
  const hops = options.trustProxyHops ?? config.trustProxyHops
  if (hops > 0) app.set('trust proxy', hops)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Referrer-Policy', 'same-origin')
    next()
  })
  app.use(cors({ origin: options.corsOrigins ?? config.corsOrigins }))
  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (_req, res) => {
    res.json({ data: { status: 'ok', service: 'mentora-api', time: new Date().toISOString() } })
  })
  const limit = options.rateLimitPerMinute ?? config.rateLimitPerMinute
  if (limit > 0) {
    app.post(['/api/materials/upload', '/api/materials/text', '/api/tutor/questions', '/api/tutor/evaluate'], rateLimit(limit))
  }
  app.use('/api/materials', materialsRouter(storage, async (id) => {
    // deleting a material also deletes its questions and learning records
    await questions.removeByMaterial(id)
    await attempts.removeByMaterial(id)
  }))
  app.use('/api/tutor', tutorRouter(tutor, options.aiConfigured))
  app.use('/api/analytics', analyticsRouter(analytics, storage))

  // Production: the same server delivers the built React app, so there is no cross-origin setup to get wrong.
  const staticDir = options.staticDir
  if (staticDir && existsSync(path.join(staticDir, 'index.html'))) {
    app.use(
      express.static(staticDir, {
        index: false,
        setHeaders(res, file) {
          // Vite fingerprints everything in /assets, so it can be cached for a year; the HTML must always be fresh.
          res.setHeader('Cache-Control', file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache')
        },
      }),
    )
    // Client-side routes (/library, /weak-topics, ...) get index.html. API paths and file-like paths do not.
    app.use((req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api') || path.extname(req.path)) return next()
      res.setHeader('Cache-Control', 'no-cache')
      res.sendFile(path.join(staticDir, 'index.html'))
    })
  }

  app.use(notFoundHandler)
  app.use(errorHandler)
  return app
}
