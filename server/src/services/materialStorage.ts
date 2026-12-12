import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { MaterialContent, MaterialMeta } from '../types/material.ts'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isValidId(id: string): boolean {
  return UUID_RE.test(id)
}

/**
 * Local prototype storage (single user, single process):
 *   <dataDir>/materials.json   metadata index
 *   <dataDir>/texts/<id>.json  extracted text (page-aware for PDFs)
 *   <uploadsDir>/<id>.pdf      original PDF
 * Every path is built from a server-generated UUID; client input never becomes a path.
 */
export class MaterialStorage {
  private indexFile: string
  private textsDir: string
  private cache: MaterialMeta[] | null = null
  private queue: Promise<unknown> = Promise.resolve()

  private uploadsDir: string
  readonly dataDir: string

  constructor(dataDir: string, uploadsDir: string) {
    this.uploadsDir = uploadsDir
    this.dataDir = dataDir
    this.indexFile = path.join(dataDir, 'materials.json')
    this.textsDir = path.join(dataDir, 'texts')
  }

  static newId(): string {
    return randomUUID()
  }

  async init(): Promise<void> {
    await mkdir(this.textsDir, { recursive: true })
    await mkdir(this.uploadsDir, { recursive: true })
    await this.load()
  }

  private pdfPath(id: string): string {
    if (!isValidId(id)) throw new Error('Invalid material id')
    return path.join(this.uploadsDir, `${id}.pdf`)
  }

  private textPath(id: string): string {
    if (!isValidId(id)) throw new Error('Invalid material id')
    return path.join(this.textsDir, `${id}.json`)
  }

  /** Serialises writes so concurrent requests cannot corrupt the index. */
  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task)
    this.queue = run.catch(() => undefined)
    return run
  }

  private async load(): Promise<MaterialMeta[]> {
    if (this.cache) return this.cache
    let raw: string
    try {
      raw = await readFile(this.indexFile, 'utf8')
    } catch {
      this.cache = []
      return this.cache
    }
    try {
      const parsed: unknown = JSON.parse(raw)
      if (!Array.isArray(parsed)) throw new Error('index is not an array')
      this.cache = parsed.filter((m): m is MaterialMeta => typeof m?.id === 'string' && isValidId(m.id))
    } catch {
      // Corrupted index: keep a copy for inspection and start with an empty library.
      const backup = `${this.indexFile}.corrupt-${Date.now()}`
      await rename(this.indexFile, backup).catch(() => undefined)
      console.warn('[mentora] materials.json was unreadable and has been moved aside. Starting with an empty library.')
      this.cache = []
    }
    return this.cache
  }

  private async persistIndex(list: MaterialMeta[]): Promise<void> {
    const tmp = `${this.indexFile}.tmp`
    await writeFile(tmp, JSON.stringify(list, null, 2), 'utf8')
    await rename(tmp, this.indexFile) // atomic replace
    this.cache = list
  }

  async list(): Promise<MaterialMeta[]> {
    const all = await this.load()
    return [...all].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
  }

  async getMeta(id: string): Promise<MaterialMeta | null> {
    if (!isValidId(id)) return null
    return (await this.load()).find((m) => m.id === id) ?? null
  }

  async getContent(id: string): Promise<MaterialContent | null> {
    try {
      return JSON.parse(await readFile(this.textPath(id), 'utf8')) as MaterialContent
    } catch {
      return null
    }
  }

  /** Saves content (and the original PDF if given) first, then the metadata, so the index never points at nothing. */
  save(meta: MaterialMeta, content: MaterialContent, originalPdf?: Buffer): Promise<void> {
    return this.enqueue(async () => {
      const list = await this.load()
      try {
        if (originalPdf) await writeFile(this.pdfPath(meta.id), originalPdf)
        await writeFile(this.textPath(meta.id), JSON.stringify(content), 'utf8')
        await this.persistIndex([...list, meta])
      } catch (err) {
        await rm(this.pdfPath(meta.id), { force: true })
        await rm(this.textPath(meta.id), { force: true })
        throw err
      }
    })
  }

  remove(id: string): Promise<boolean> {
    return this.enqueue(async () => {
      const list = await this.load()
      if (!list.some((m) => m.id === id)) return false
      await this.persistIndex(list.filter((m) => m.id !== id))
      await rm(this.pdfPath(id), { force: true })
      await rm(this.textPath(id), { force: true })
      return true
    })
  }

  /** Used by tests and diagnostics only. */
  async countFiles(): Promise<{ pdfs: number; texts: number }> {
    const [pdfs, texts] = await Promise.all([readdir(this.uploadsDir), readdir(this.textsDir)])
    return { pdfs: pdfs.filter((f) => f.endsWith('.pdf')).length, texts: texts.filter((f) => f.endsWith('.json')).length }
  }
}
