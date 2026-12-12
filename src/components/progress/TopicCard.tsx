import { CheckCircle2, XCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Topic } from '../../types'
import { understandingLevel } from '../../utils/format'
import Card from '../common/Card'
import ProgressBar from '../common/ProgressBar'

const badge = {
  low: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  mid: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  high: 'bg-teal-50 text-teal-700 ring-teal-600/20',
}

export default function TopicCard({ topic }: { topic: Topic }) {
  const level = understandingLevel(topic.understanding)
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-ink">{topic.name}</h3>
          <p className="text-xs text-muted">{topic.materialName}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${badge[level.tone]}`}>{level.label}</span>
      </div>
      <div className="mt-5">
        <div className="mb-1.5 flex justify-between text-sm">
          <span className="text-ink-soft">Understanding</span>
          <span className="font-medium text-ink">{topic.understanding}%</span>
        </div>
        <ProgressBar value={topic.understanding} label={`${topic.name} understanding`} />
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-2 text-sm">
        <div>
          <dt className="text-xs text-muted">Attempted</dt>
          <dd className="font-medium text-ink">{topic.attempted}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-xs text-muted"><CheckCircle2 className="h-3 w-3 text-teal-600" aria-hidden />Correct</dt>
          <dd className="font-medium text-ink">{topic.correct}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-xs text-muted"><XCircle className="h-3 w-3 text-rose-500" aria-hidden />Incorrect</dt>
          <dd className="font-medium text-ink">{topic.incorrect}</dd>
        </div>
      </dl>
      <Link
        to={`/tutor?topic=${encodeURIComponent(topic.name)}`}
        className="mt-5 inline-flex items-center justify-center rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-ink hover:bg-canvas"
      >
        Practice this topic
      </Link>
    </Card>
  )
}
