import type { RequestHandler } from 'express'
import { AppError } from './errorHandler.ts'

/**
 * Small fixed-window limiter per client IP, kept in memory (fine for one instance). It protects the Gemini quota
 * and the disk on a public deployment. Not a substitute for authentication.
 */
export function rateLimit(maxPerWindow: number, windowMs = 60_000): RequestHandler {
  const hits = new Map<string, { count: number; resetAt: number }>()
  return (req, res, next) => {
    const now = Date.now()
    if (hits.size > 5000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k)
    const key = req.ip ?? 'unknown'
    const entry = hits.get(key)
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs })
      return next()
    }
    entry.count++
    if (entry.count > maxPerWindow) {
      res.setHeader('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)))
      return next(new AppError(429, 'RATE_LIMITED', 'Too many requests. Please wait a moment and try again.'))
    }
    next()
  }
}
