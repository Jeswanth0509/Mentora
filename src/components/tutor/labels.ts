import type { Difficulty, QuestionType } from '../../types'

export const questionTypeLabels: Record<QuestionType, string> = {
  explain: 'Explain in your own words',
  why: 'Why does this happen?',
  what_if: 'What if the condition changes?',
  find_mistake: 'Find the mistake',
  apply: 'Apply to a new situation',
}

export const difficultyLabels: Record<Difficulty, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }
