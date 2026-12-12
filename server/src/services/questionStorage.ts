import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { tutorLimits } from '../config.ts'
import type { StoredQuestion } from '../types/tutor.ts'
import { isValidId } from './materialStorage.ts'

/**
 * Keeps generated questions (with their expected concepts and evidence) on the server so answers can be
 * evaluated against trusted data. Local prototype storage, capped to the most recent N questions.
 */
export class QuestionStorage {
  private file: string
  private cache: StoredQuestion[] | null = null
  private queue: Promise<unknown> = Promise.resolve()

  constructor(dataDir: string) {
    this.file = path.join(dataDir, 'questions.json')
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task)
    this.queue = run.catch(() => undefined)
    return run
  }

  private async load(): Promise<StoredQuestion[]> {
    if (this.cache) return this.cache
    try {
      const parsed: unknown = JSON.parse(await readFile(this.file, 'utf8'))
      if (!Array.isArray(parsed)) throw new Error('not an array')
      this.cache = parsed.filter((q): q is StoredQuestion => typeof q?.id === 'string' && isValidId(q.id))
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
        await rename(this.file, `${this.file}.corrupt-${Date.now()}`).catch(() => undefined)
        console.warn('[mentora] questions.json was unreadable and has been moved aside.')
      }
      this.cache = []
    }
    return this.cache
  }

  private async persist(list: StoredQuestion[]): Promise<void> {
    await mkdir(path.dirname(this.file), { recursive: true })
    const tmp = `${this.file}.tmp`
    await writeFile(tmp, JSON.stringify(list), 'utf8')
    await rename(tmp, this.file)
    this.cache = list
  }

  async get(id: string): Promise<StoredQuestion | null> {
    if (!isValidId(id)) return null
    return (await this.load()).find((q) => q.id === id) ?? null
  }

  add(q: StoredQuestion): Promise<void> {
    return this.enqueue(async () => {
      const list = [...(await this.load()), q]
      await this.persist(list.slice(-tutorLimits.maxStoredQuestions))
    })
  }

  removeByMaterial(materialId: string): Promise<void> {
    return this.enqueue(async () => {
      const list = await this.load()
      const kept = list.filter((q) => q.materialId !== materialId)
      if (kept.length !== list.length) await this.persist(kept)
    })
  }

  async count(): Promise<number> {
    return (await this.load()).length
  }
}
