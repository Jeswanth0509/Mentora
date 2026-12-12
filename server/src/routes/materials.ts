import { Router, type Request } from 'express'
import multer from 'multer'
import path from 'node:path'
import { limits } from '../config.ts'
import { AppError } from '../middleware/errorHandler.ts'
import { MaterialStorage, isValidId } from '../services/materialStorage.ts'
import { extractPdfText, hasPdfSignature } from '../services/pdfExtractor.ts'
import type { MaterialContent, MaterialDetail, MaterialMeta } from '../types/material.ts'

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: limits.maxPdfBytes, files: 1 } })

const countWords = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0)
const makePreview = (t: string) => {
  const flat = t.replace(/\s+/g, ' ').trim()
  return flat.length > 300 ? `${flat.slice(0, 300)}…` : flat
}

/** Keeps only the base name, drops control characters, caps the length. For display only; never used as a path. */
function cleanDisplayName(name: string): string {
  const base = path.basename(name.replace(/\\/g, '/'))
  // eslint-disable-next-line no-control-regex
  return base.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, limits.maxTitleChars) || 'document.pdf'
}

function idParam(req: Request): string {
  const id = String(req.params.id)
  if (!isValidId(id)) throw new AppError(400, 'INVALID_ID', 'That is not a valid material id.')
  return id
}

export function materialsRouter(storage: MaterialStorage, onDeleted: (id: string) => Promise<void> = async () => undefined): Router {
  const router = Router()

  router.get('/', async (_req, res) => {
    res.json({ data: await storage.list() })
  })

  router.post('/upload', (req, res, next) => {
    upload.single('file')(req, res, async (err) => {
      if (err) return next(err)
      try {
        const file = req.file
        if (!file) throw new AppError(400, 'NO_FILE', 'No file received. Choose a PDF and try again.')

        const name = cleanDisplayName(file.originalname)
        if (!name.toLowerCase().endsWith('.pdf'))
          throw new AppError(415, 'UNSUPPORTED_TYPE', 'Only files with a .pdf extension are accepted.')
        if (file.mimetype !== 'application/pdf')
          throw new AppError(415, 'UNSUPPORTED_TYPE', 'This file is not reported as a PDF. Only PDF files are accepted.')
        if (!hasPdfSignature(file.buffer))
          throw new AppError(415, 'INVALID_PDF', 'This file does not look like a real PDF (missing PDF header).')

        const { pageCount, pages } = await extractPdfText(file.buffer).catch((e: Error) => {
          throw new AppError(422, 'PDF_UNREADABLE', e.message)
        })
        const text = pages.map((p) => p.text).join('\n\n')
        const readable = text.replace(/\s/g, '').length
        if (readable < limits.minReadableChars)
          throw new AppError(
            422,
            'NO_READABLE_TEXT',
            'No readable text was found in this PDF. It may be scanned or image-only. OCR is not supported yet, so it was not added.',
          )

        const emptyPages = pages.filter((p) => !p.text).length
        const id = MaterialStorage.newId()
        const meta: MaterialMeta = {
          id,
          name,
          type: 'PDF',
          contentType: 'application/pdf',
          uploadedAt: new Date().toISOString(),
          sizeBytes: file.size,
          pageCount,
          wordCount: countWords(text),
          charCount: text.length,
          extractionStatus: emptyPages ? 'partial' : 'extracted',
          statusMessage: emptyPages
            ? `${emptyPages} of ${pageCount} pages had no readable text (possibly scanned images). OCR is not supported yet.`
            : null,
          preview: makePreview(text),
        }
        await storage.save(meta, { id, text, pages }, file.buffer)
        res.status(201).json({ data: meta })
      } catch (e) {
        next(e)
      }
    })
  })

  router.post('/text', async (req, res) => {
    const body: unknown = req.body
    const title = typeof (body as { title?: unknown })?.title === 'string' ? (body as { title: string }).title.trim() : ''
    const content = typeof (body as { content?: unknown })?.content === 'string' ? (body as { content: string }).content : ''

    if (!title) throw new AppError(400, 'TITLE_REQUIRED', 'Enter a title for this material.')
    if (title.length > limits.maxTitleChars)
      throw new AppError(400, 'TITLE_TOO_LONG', `The title must be ${limits.maxTitleChars} characters or fewer.`)
    if (!content.trim()) throw new AppError(400, 'CONTENT_REQUIRED', 'Paste some text to save.')
    if (content.length > limits.maxTextChars)
      throw new AppError(413, 'TEXT_TOO_LARGE', `The text is longer than ${limits.maxTextChars.toLocaleString()} characters. Split it into smaller materials.`)

    const text = content.replace(/\r\n/g, '\n').trim()
    const id = MaterialStorage.newId()
    const meta: MaterialMeta = {
      id,
      name: title,
      type: 'Text',
      contentType: 'text/plain',
      uploadedAt: new Date().toISOString(),
      sizeBytes: Buffer.byteLength(text, 'utf8'),
      pageCount: null,
      wordCount: countWords(text),
      charCount: text.length,
      extractionStatus: 'extracted',
      statusMessage: null,
      preview: makePreview(text),
    }
    const stored: MaterialContent = { id, text, pages: null }
    await storage.save(meta, stored)
    res.status(201).json({ data: meta })
  })

  router.get('/:id', async (req, res) => {
    const id = idParam(req)
    const meta = await storage.getMeta(id)
    if (!meta) throw new AppError(404, 'MATERIAL_NOT_FOUND', 'This material no longer exists.')
    const content = await storage.getContent(id)
    if (!content) throw new AppError(404, 'CONTENT_MISSING', 'The stored text for this material is missing. Delete it and add it again.')
    const detail: MaterialDetail = { ...meta, text: content.text, pages: content.pages }
    res.json({ data: detail })
  })

  router.delete('/:id', async (req, res) => {
    const id = idParam(req)
    const removed = await storage.remove(id)
    if (!removed) throw new AppError(404, 'MATERIAL_NOT_FOUND', 'This material no longer exists.')
    await onDeleted(id)
    res.json({ data: { id, deleted: true } })
  })

  return router
}
