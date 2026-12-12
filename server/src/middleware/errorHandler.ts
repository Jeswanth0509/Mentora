import type { ErrorRequestHandler, RequestHandler } from 'express'
import multer from 'multer'
import { limits } from '../config.ts'

export class AppError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new AppError(404, 'NOT_FOUND', `No route for ${req.method} ${req.path}.`))
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let status = 500
  let code = 'INTERNAL_ERROR'
  let message = 'Something went wrong on the server. Please try again.'

  if (err instanceof AppError) {
    ;({ status, code, message } = err)
  } else if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      status = 413
      code = 'FILE_TOO_LARGE'
      message = `This file is larger than the ${limits.maxPdfBytes / 1024 / 1024} MB limit.`
    } else {
      status = 400
      code = 'INVALID_UPLOAD'
      message = 'Upload a single PDF using the "file" field.'
    }
  } else if (err?.type === 'entity.parse.failed') {
    status = 400
    code = 'INVALID_JSON'
    message = 'The request body is not valid JSON.'
  } else if (err?.type === 'entity.too.large') {
    status = 413
    code = 'BODY_TOO_LARGE'
    message = 'The request is too large.'
  } else {
    // Log the error type/message only; never document contents.
    console.error('[mentora] Unhandled error:', err instanceof Error ? `${err.name}: ${err.message}` : err)
  }

  res.status(status).json({ error: { code, message } })
}
