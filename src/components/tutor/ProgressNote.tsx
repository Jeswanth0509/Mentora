import { CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { TopicStats } from '../../types'
import { statusLabels, statusStyles } from '../progress/labels'

/** Shown under the feedback: confirms the attempt was saved and what it means for the topic. */
export default function ProgressNote({ recorded, progress }: { recorded: boolean; progress: TopicStats | null }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5" role="status">
      <p className="flex items-center gap-2 text-sm font-medium text-ink">
        <CheckCircle2 className="h-4 w-4 text-teal-600" aria-hidden />
        {recorded ? 'Saved to your progress.' : 'You have already answered this question, so your progress was not changed.'}
      </p>
      {progress && (
        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-ink">{progress.topic}</span>
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${statusStyles[progress.status]}`}>{statusLabels[progress.status]}</span>
          </div>
          <p className="text-sm text-ink-soft">{progress.reason}</p>
          <p className="text-xs text-muted">
            {progress.attempts} {progress.attempts === 1 ? 'answer' : 'answers'} on this topic · average {progress.averageScore}/10
          </p>
        </div>
      )}
      <Link to="/weak-topics" className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline">View Weak Topics</Link>
    </div>
  )
}
