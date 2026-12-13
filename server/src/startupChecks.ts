import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { Env } from './config.ts'

export interface ConfigProblems {
  errors: string[]
  warnings: string[]
}

export interface CheckInput {
  env: Env
  isProduction: boolean
  serveFrontend: boolean
  staticDir: string
  storageIsCustom: boolean
  dataDir: string
}

const isPlaceholder = (v: string) => !v || /^your_/i.test(v)

/** Configuration problems that can be found without touching the disk. Never includes secret values. */
export function findConfigProblems(i: CheckInput): ConfigProblems {
  const errors: string[] = []
  const warnings: string[] = []

  const port = i.env.PORT
  if (port !== undefined && port.trim() !== '') {
    const n = Number(port)
    if (!Number.isInteger(n) || n < 1 || n > 65535) errors.push(`PORT must be a whole number from 1 to 65535 (got "${port}").`)
  }

  const key = (i.env.GEMINI_API_KEY ?? '').trim()
  const noAiAllowed = i.env.MENTORA_ALLOW_NO_AI === '1'
  if (isPlaceholder(key)) {
    if (i.isProduction && !noAiAllowed)
      errors.push('GEMINI_API_KEY is not set. Add it as a secret environment variable in your hosting dashboard (or set MENTORA_ALLOW_NO_AI=1 to start without the AI tutor).')
    else warnings.push('GEMINI_API_KEY is not set, so the AI tutor is disabled. The library still works.')
  }

  if (i.serveFrontend && !existsSync(path.join(i.staticDir, 'index.html')))
    errors.push('The built frontend was not found (dist/index.html). Run "npm run build" before starting in production.')

  if (i.isProduction && !i.storageIsCustom)
    warnings.push(
      `Data is stored inside the application folder (${i.dataDir}). On most hosts that is erased on every deploy or restart. Set MENTORA_STORAGE_DIR to a persistent disk to keep materials and progress.`,
    )

  const rate = i.env.RATE_LIMIT_PER_MINUTE
  if (rate !== undefined && rate.trim() !== '' && (!Number.isInteger(Number(rate)) || Number(rate) < 0))
    errors.push('RATE_LIMIT_PER_MINUTE must be a whole number (0 turns the limiter off).')

  return { errors, warnings }
}

/** Confirms a folder can be created and written to, so a bad disk mount fails at startup instead of on first upload. */
export async function checkWritable(dir: string): Promise<string | null> {
  try {
    await mkdir(dir, { recursive: true })
    const probe = path.join(dir, `.write-test-${randomUUID()}`)
    await writeFile(probe, 'ok')
    await rm(probe, { force: true })
    return null
  } catch (err) {
    return `The storage folder ${dir} is not writable (${(err as NodeJS.ErrnoException).code ?? 'error'}). Check the persistent disk mount path and permissions.`
  }
}
