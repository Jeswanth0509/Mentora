import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { LearningAttempt } from '../types/analytics.ts'
import { isValidId } from './materialStorage.ts'

/**
 * Local prototype storage for learning attempts (data/attempts.json), following the same conventions as the
 * other stores: serialised writes, atomic replace, corrupted files moved aside. Attempts are only ever added by
 * the server after a successful evaluation, never from client input.
 */
export class AttemptStorage {
  private file: string
  private cache: LearningAttempt[] | null = null
  private queue: Promise<unknown> = Promise.resolve()

  constructor(dataDir: string) {
    this.file = path.join(dataDir, 'attempts.json')
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task)
    this.queue = run.catch(() => undefined)
    return run
  }

  private async load(): Promise<LearningAttempt[]> {
    if (this.cache) return this.cache
    try {
      const parsed: unknown = JSON.parse(await readFile(this.file, 'utf8'))
      if (!Array.isArray(parsed)) throw new Error('not an array')
      this.cache = parsed.filter(
        (a): a is LearningAttempt =>
          typeof a?.id === 'string' &&
          isValidId(a.materialId) &&
          isValidId(a.questionId) &&
          Number.isInteger(a.score) &&
          a.score >= 0 &&
          a.score <= 10 &&
          typeof a.topicKey === 'string' &&
          typeof a.createdAt === 'string',
      )
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
        await rename(this.file, `${this.file}.corrupt-${Date.now()}`).catch(() => undefined)
        console.warn('[mentora] attempts.json was unreadable and has been moved aside. Starting with no attempts.')
      }
      this.cache = []
    }
    return this.cache
  }

  private async persist(list: LearningAttempt[]): Promise<void> {
    await mkdir(path.dirname(this.file), { recursive: true })
    const tmp = `${this.file}.tmp`
    await writeFile(tmp, JSON.stringify(list, null, 2), 'utf8')
    await rename(tmp, this.file)
    this.cache = list
  }

  /** Oldest first. */
  async all(): Promise<LearningAttempt[]> {
    return [...(await this.load())].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  }

  /** Records the attempt unless this question already has one. The check and write are one atomic step. */
  recordIfNew(attempt: LearningAttempt): Promise<boolean> {
    return this.enqueue(async () => {
      const list = await this.load()
      if (list.some((a) => a.questionId === attempt.questionId)) return false
      await this.persist([...list, attempt])
      return true
    })
  }

  removeByMaterial(materialId: string): Promise<void> {
    return this.enqueue(async () => {
      const list = await this.load()
      const kept = list.filter((a) => a.materialId !== materialId)
      if (kept.length !== list.length) await this.persist(kept)
    })
  }
}
