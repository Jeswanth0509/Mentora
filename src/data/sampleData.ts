import type { OverviewStats, Topic } from '../types'

// All data in this file is DEMONSTRATION DATA. Nothing here comes from a real learner.

export const demoStats: OverviewStats = {
  questionsAnswered: 126,
  averageUnderstanding: 68,
  streakDays: 5,
}

export const demoTopics: Topic[] = [
  { id: 't-dp', name: 'Dynamic programming', materialName: 'Algorithms: DP summary', understanding: 38, attempted: 21, correct: 8, incorrect: 13 },
  { id: 't-sched', name: 'CPU scheduling', materialName: 'OS_Lecture_Notes_Week4.pdf', understanding: 47, attempted: 24, correct: 11, incorrect: 13 },
  { id: 't-deadlock', name: 'Deadlock conditions', materialName: 'OS_Lecture_Notes_Week4.pdf', understanding: 58, attempted: 19, correct: 11, incorrect: 8 },
  { id: 't-paging', name: 'Virtual memory and paging', materialName: 'OS_Lecture_Notes_Week4.pdf', understanding: 74, attempted: 27, correct: 20, incorrect: 7 },
]
