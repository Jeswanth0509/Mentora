import type { EvaluationResponse, Language, QuestionResponse, QuestionType, Difficulty } from '../types'
import { request } from './client'

// The AI can take a while; give up after 90 seconds rather than hanging forever.
const AI_TIMEOUT_MS = 90_000

export interface TutorStatus {
  aiConfigured: boolean
  model: string
}

export interface QuestionRequest {
  materialId: string
  topic: string
  questionType: QuestionType
  difficulty: Difficulty
  language: Language
}

const postJson = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
  signal: AbortSignal.timeout(AI_TIMEOUT_MS),
})

export const getTutorStatus = () => request<TutorStatus>('/api/tutor/status')
export const getTopics = (materialId: string) =>
  request<{ topics: string[] }>(`/api/tutor/topics/${encodeURIComponent(materialId)}`).then((r) => r.topics)
export const generateQuestion = (req: QuestionRequest) => request<QuestionResponse>('/api/tutor/questions', postJson(req))
export const evaluateAnswer = (questionId: string, answer: string) =>
  request<EvaluationResponse>('/api/tutor/evaluate', postJson({ questionId, answer }))
