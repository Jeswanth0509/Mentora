import cors from 'cors'
import express from 'express'
import { config } from './config.ts'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.ts'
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
}

export function createApp(storage: MaterialStorage, options: AppOptions = {}) {
  const questions = options.questions ?? new QuestionStorage(storage.dataDir)
  const attempts = options.attempts ?? new AttemptStorage(storage.dataDir)
  const analytics = new AnalyticsService(attempts, storage)
  const tutor = new TutorService({ llm: options.llm ?? createGeminiClient(), materials: storage, questions, attempts, analytics })

  const app = express()
  app.disable('x-powered-by')
  app.use(cors({ origin: options.corsOrigins ?? config.corsOrigins }))
  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (_req, res) => {
    res.json({ data: { status: 'ok', service: 'mentora-api', time: new Date().toISOString() } })
  })
  app.use('/api/materials', materialsRouter(storage, async (id) => {
    // deleting a material also deletes its questions and learning records
    await questions.removeByMaterial(id)
    await attempts.removeByMaterial(id)
  }))
  app.use('/api/tutor', tutorRouter(tutor, options.aiConfigured))
  app.use('/api/analytics', analyticsRouter(analytics, storage))
  app.use(notFoundHandler)
  app.use(errorHandler)
  return app
}
