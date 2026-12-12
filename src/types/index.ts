export type Language = 'en' | 'hi'
export type MaterialType = 'PDF' | 'Text'
export type ExtractionStatus = 'extracted' | 'partial'

/** Mirrors the backend's MaterialMeta. */
export interface Material {
  id: string
  name: string
  type: MaterialType
  contentType: string
  uploadedAt: string // ISO timestamp
  sizeBytes: number
  pageCount: number | null
  wordCount: number
  charCount: number
  extractionStatus: ExtractionStatus
  statusMessage: string | null
  preview: string
}

export interface PageText {
  pageNumber: number
  text: string
}

export interface MaterialDetail extends Material {
  text: string
  pages: PageText[] | null
}

// ---- AI tutor (mirrors the backend responses) ----
export type QuestionType = 'explain' | 'why' | 'what_if' | 'find_mistake' | 'apply'
export type Difficulty = 'easy' | 'medium' | 'hard'

export interface SourceRef {
  passageId: string
  label: string // "Page 6" or "Pasted notes"
  page: number | null
  excerpt?: string
}

export interface TutorQuestion {
  id: string
  materialId: string
  topic: string
  questionType: QuestionType
  difficulty: Difficulty
  language: Language
  question: string
  learningObjective: string
  sources: SourceRef[]
}

export interface InsufficientEvidence {
  status: 'insufficient_evidence'
  message: string
  suggestedTopics: string[]
}

export interface CitedPoint {
  point: string
  sources: SourceRef[]
}

export interface Misconception {
  studentClaim: string
  correction: string
  sources: SourceRef[]
}

export interface Evaluation {
  score: number
  maxScore: 10
  verdict: string
  scoreExplanation: string
  correctPoints: CitedPoint[]
  missingPoints: CitedPoint[]
  misconceptions: Misconception[]
  unsupportedClaims: string[]
  suggestedImprovement: string
  encouragement: string
  sources: SourceRef[]
}

export type QuestionResponse = { status: 'ok'; question: TutorQuestion } | InsufficientEvidence
export type EvaluationResponse =
  | { status: 'ok'; evaluation: Evaluation; attemptRecorded: boolean; topicProgress: TopicStats | null }
  | InsufficientEvidence

// ---- Learning analytics (computed on the server from stored evaluations) ----
export type TopicStatus = 'insufficient_data' | 'needs_practice' | 'on_track'
export type Trend = 'new' | 'improving' | 'steady' | 'dipped'

export interface TopicStats {
  topicId: string
  topic: string
  materialId: string
  materialName: string
  attempts: number
  averageScore: number
  latestScore: number
  previousScore: number | null
  consecutiveLowCount: number
  trend: Trend
  scoreChange: number | null
  status: TopicStatus
  reason: string
  recentScores: number[]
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

export interface ActivityData {
  recent: ActivityItem[]
  series: { at: string; score: number }[]
}
