import { Router } from 'express'
import { analyticsConfig } from '../config.ts'
import { AppError } from '../middleware/errorHandler.ts'
import type { AnalyticsService } from '../services/analyticsService.ts'
import { isValidId, type MaterialStorage } from '../services/materialStorage.ts'

/** Read-only. Everything here is computed on the server from stored evaluation records. */
export function analyticsRouter(analytics: AnalyticsService, materials: MaterialStorage): Router {
  const router = Router()

  router.get('/summary', async (_req, res) => {
    res.json({ data: await analytics.summary() })
  })

  router.get('/topics', async (_req, res) => {
    res.json({ data: { topics: await analytics.topics() } })
  })

  router.get('/weak-topics', async (_req, res) => {
    res.json({ data: { topics: await analytics.weakTopics() } })
  })

  router.get('/materials/:materialId', async (req, res) => {
    const id = String(req.params.materialId)
    if (!isValidId(id)) throw new AppError(400, 'INVALID_ID', 'That is not a valid material id.')
    const meta = await materials.getMeta(id)
    if (!meta) throw new AppError(404, 'MATERIAL_NOT_FOUND', 'This material no longer exists.')
    const [summary, topics] = await Promise.all([analytics.summary(id), analytics.topics(id)])
    res.json({ data: { materialId: id, materialName: meta.name, summary, topics } })
  })

  router.get('/activity', async (req, res) => {
    let limit = analyticsConfig.defaultActivityItems
    if (req.query.limit !== undefined) {
      const n = Number(req.query.limit)
      if (!Number.isInteger(n) || n < 1 || n > analyticsConfig.maxActivityItems)
        throw new AppError(400, 'INVALID_INPUT', `"limit" must be a whole number from 1 to ${analyticsConfig.maxActivityItems}.`)
      limit = n
    }
    res.json({ data: await analytics.activity(limit) })
  })

  return router
}
