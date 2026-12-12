import { Send } from 'lucide-react'
import type { TutorQuestion } from '../../types'
import Button from '../common/Button'
import Card from '../common/Card'
import { difficultyLabels, questionTypeLabels } from './labels'
import { SourceChips } from './SourceList'

interface Props {
  question: TutorQuestion
  answer: string
  onAnswerChange: (v: string) => void
  onSubmit: () => void
  onNewQuestion: () => void
  evaluating: boolean
  locked: boolean // true once feedback is shown
}

const MAX = 4000

export default function QuestionCard({ question: q, answer, onAnswerChange, onSubmit, onNewQuestion, evaluating, locked }: Props) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700 ring-1 ring-teal-600/20">{questionTypeLabels[q.questionType]}</span>
        <span className="rounded-full bg-canvas px-3 py-1 text-xs font-medium text-ink-soft ring-1 ring-line">{difficultyLabels[q.difficulty]}</span>
        <span className="text-xs text-muted">Topic: {q.topic}</span>
      </div>

      <p lang={q.language} className="mt-4 text-xl font-semibold leading-snug text-ink">{q.question}</p>
      <p lang={q.language} className="mt-2 text-sm text-ink-soft">Goal: {q.learningObjective}</p>
      <div className="mt-3"><SourceChips sources={q.sources} /></div>

      <label htmlFor="answer" className="mt-6 block text-sm font-medium text-ink">Your answer</label>
      <textarea
        id="answer"
        value={answer}
        onChange={(e) => onAnswerChange(e.target.value)}
        disabled={evaluating || locked}
        maxLength={MAX}
        rows={8}
        placeholder="Explain in your own words"
        className="mt-1.5 w-full resize-y rounded-xl border border-line px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand-600 disabled:bg-canvas"
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">{answer.length.toLocaleString()} / {MAX.toLocaleString()}</p>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={onNewQuestion} disabled={evaluating}>New question</Button>
          {!locked && (
            <Button onClick={onSubmit} disabled={evaluating || answer.trim().length < 5}>
              <Send className="h-4 w-4" aria-hidden />
              {evaluating ? 'Evaluating…' : 'Submit answer'}
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}
