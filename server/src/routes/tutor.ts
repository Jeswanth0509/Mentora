import { Router } from 'express'
import { geminiSettings } from '../config.ts'
import { AppError } from '../middleware/errorHandler.ts'
import { isValidId } from '../services/materialStorage.ts'
import { parseAnswerInput, parseQuestionInput, type TutorService } from '../services/tutorService.ts'

export function tutorRouter(tutor: TutorService, isAiConfigured: () => boolean = () => geminiSettings().apiKey !== null): Router {
  const router = Router()

  // Lets the UI show a clear "AI not configured" state. Never returns the key.
  router.get('/status', (_req, res) => {
    res.json({ data: { aiConfigured: isAiConfigured(), model: geminiSettings().model } })
  })

  router.get('/topics/:materialId', async (req, res) => {
    const id = String(req.params.materialId)
    if (!isValidId(id)) throw new AppError(400, 'INVALID_ID', 'That is not a valid material id.')
    res.json({ data: { topics: await tutor.topics(id) } })
  })

  router.post('/questions', async (req, res) => {
    const input = parseQuestionInput(req.body)
    if (!isValidId(input.materialId)) throw new AppError(400, 'INVALID_ID', 'That is not a valid material id.')
    res.json({ data: await tutor.generateQuestion(input) })
  })

  router.post('/evaluate', async (req, res) => {
    const { questionId, answer } = parseAnswerInput(req.body)
    if (!isValidId(questionId)) throw new AppError(400, 'INVALID_ID', 'That is not a valid question id.')
    res.json({ data: await tutor.evaluate(questionId, answer) })
  })

  return router
}
