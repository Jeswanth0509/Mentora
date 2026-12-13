import { config, geminiSettings } from './config.ts'
import { createApp } from './app.ts'
import { MaterialStorage } from './services/materialStorage.ts'
import { checkWritable, findConfigProblems } from './startupChecks.ts'

async function main() {
  const problems = findConfigProblems({
    env: process.env,
    isProduction: config.isProduction,
    serveFrontend: config.serveFrontend,
    staticDir: config.staticDir,
    storageIsCustom: config.storageIsCustom,
    dataDir: config.dataDir,
  })
  for (const dir of [config.dataDir, config.uploadsDir]) {
    const bad = await checkWritable(dir)
    if (bad) problems.errors.push(bad)
  }
  for (const w of problems.warnings) console.warn(`[mentora] Warning: ${w}`)
  if (problems.errors.length) {
    for (const e of problems.errors) console.error(`[mentora] Configuration error: ${e}`)
    console.error('[mentora] Not starting. Fix the configuration above and try again.')
    process.exit(1)
  }

  const storage = new MaterialStorage(config.dataDir, config.uploadsDir)
  await storage.init()
  const app = createApp(storage, { staticDir: config.serveFrontend ? config.staticDir : null })

  const server = app.listen(config.port, () => {
    console.log(`[mentora] ${config.isProduction ? 'Production' : 'Development'} server listening on port ${config.port}${config.serveFrontend ? ' (serving the built frontend)' : ''}`)
    console.log(`[mentora] Storage: ${config.dataDir} and ${config.uploadsDir}`)
    const ai = geminiSettings()
    console.log(ai.apiKey ? `[mentora] Gemini: API key detected, model ${ai.model}` : '[mentora] Gemini: no API key found. Set GEMINI_API_KEY (server/.env locally, or your host\'s environment settings) to enable the AI tutor.')
    console.log(`[mentora] Allowed frontend origins: ${config.corsOrigins.join(', ')}`)
  })

  // Hosting platforms send SIGTERM on deploys. Stop taking requests and let in-flight writes finish.
  const shutdown = (signal: string) => {
    console.log(`[mentora] ${signal} received, shutting down.`)
    server.close(() => process.exit(0))
    setTimeout(() => process.exit(0), 8000).unref()
  }
  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') console.error(`[mentora] Port ${config.port} is already in use. Stop the other process or set PORT in .env.`)
    else console.error('[mentora] Server error:', err.message)
    process.exit(1)
  })
}

main().catch((err) => {
  console.error('[mentora] Failed to start:', err instanceof Error ? err.message : err)
  process.exit(1)
})
