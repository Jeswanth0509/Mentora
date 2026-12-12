import type { Difficulty, Language, QuestionType } from './tutor.ts'

/** One successfully evaluated answer. Deliberately has no answer text and no evidence. */
export interface LearningAttempt {
  id: string
  materialId: string
  questionId: string
  topic: string // as the student typed it
  topicKey: string // normalised form used to group attempts
  questionType: QuestionType
  difficulty: Difficulty
  language: Language
  score: number // 0-10, from the server-validated evaluation
  verdict: string
  correctPointCount: number
  missingPointCount: number
  misconceptionCount: number
  createdAt: string
}

export type TopicStatus = 'insufficient_data' | 'needs_practice' | 'on_track'
export type Trend = 'new' | 'improving' | 'steady' | 'dipped'

export interface TopicStats {
  topicId: string
  topic: string // most recent spelling
  materialId: string
  materialName: string
  attempts: number
  averageScore: number // one decimal
  latestScore: number
  previousScore: number | null
  consecutiveLowCount: number
  trend: Trend
  scoreChange: number | null // latest minus previous
  status: TopicStatus
  reason: string // plain-language explanation shown to the student
  recentScores: number[] // oldest to newest
  firstPracticedAt: string
  lastPracticedAt: string
}

export interface SummaryStats {
  totalAttempts: number
  averageScore: number | null
  topicsPracticed: number
  topicsNeedingPractice: number
  lastPracticedAt: string | null
  canShowTrend: boolean
}

export interface ActivityItem {
  attemptId: string
  materialId: string
  materialName: string
  topic: string
  questionType: QuestionType
  difficulty: Difficulty
  score: number
  verdict: string
  createdAt: string
}
