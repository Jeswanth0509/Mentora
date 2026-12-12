export const QUESTION_TYPES = ['explain', 'why', 'what_if', 'find_mistake', 'apply'] as const
export type QuestionType = (typeof QUESTION_TYPES)[number]
export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]
export const LANGUAGES = ['en', 'hi'] as const
export type Language = (typeof LANGUAGES)[number]

/** A passage of the student's own material that was shown to the model. Page is null for pasted text. */
export interface EvidencePassage {
  passageId: string // short per-question id the model cites, e.g. "P2"
  chunkId: string
  label: string // "Page 6" or "Pasted notes"
  page: number | null
  text: string
}

/** Stored server-side only. expectedConcepts and evidence text are never sent before submission. */
export interface StoredQuestion {
  id: string
  materialId: string
  topic: string
  questionType: QuestionType
  difficulty: Difficulty
  language: Language
  question: string
  learningObjective: string
  expectedConcepts: string[]
  evidence: EvidencePassage[]
  supportingPassageIds: string[]
  createdAt: string
}

/** What the frontend may see. */
export interface SourceRef {
  passageId: string
  label: string
  page: number | null
  excerpt?: string
}

export interface PublicQuestion {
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
