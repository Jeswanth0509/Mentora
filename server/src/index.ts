import { config, geminiSettings } from './config.ts'
import { createApp } from './app.ts'
import { MaterialStorage } from './services/materialStorage.ts'

async function main() {
  const storage = new MaterialStorage(config.dataDir, config.uploadsDir)
  await storage.init()
  const app = createApp(storage)

  const server = app.listen(config.port, () => {
    console.log(`[mentora] API listening on http://localhost:${config.port}`)
    console.log(`[mentora] Local prototype storage in ${config.dataDir} and ${config.uploadsDir}`)
    const ai = geminiSettings()
    console.log(ai.apiKey ? `[mentora] Gemini: API key detected, model ${ai.model}` : '[mentora] Gemini: no API key found. Add GEMINI_API_KEY to server/.env to enable the AI tutor.')
    console.log(`[mentora] Allowed frontend origins: ${config.corsOrigins.join(', ')}`)
  })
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
