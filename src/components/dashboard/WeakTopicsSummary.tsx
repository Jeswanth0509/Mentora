import { Link } from 'react-router-dom'
import type { LoadState } from '../../hooks/useApiData'
import type { TopicStats } from '../../types'
import { buildPracticeUrl } from '../../utils/practice'
import Card from '../common/Card'
import ErrorNotice from '../common/ErrorNotice'
import ProgressBar from '../common/ProgressBar'

interface Props {
  topics: TopicStats[]
  state: LoadState
  error: string | null
  onRetry: () => void
}

export default function WeakTopicsSummary({ topics, state, error, onRetry }: Props) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-ink">Topics needing practice</h2>
        <Link to="/weak-topics" className="text-sm font-medium text-brand-700 hover:underline">See all</Link>
      </div>
      {state === 'loading' && <p className="mt-4 text-sm text-ink-soft">Loading…</p>}
      {state === 'error' && <div className="mt-4"><ErrorNotice message={error ?? 'Could not load topics.'} onRetry={onRetry} /></div>}
      {state === 'ready' && topics.length === 0 && (
        <p className="mt-4 rounded-xl bg-canvas p-4 text-sm text-ink-soft">
          No topics are flagged right now. MENTORA looks at a topic after at least two answers, so keep practising in the Learning Session.
        </p>
      )}
      {state === 'ready' && topics.length > 0 && (
        <ul className="mt-4 space-y-4">
          {topics.slice(0, 3).map((t) => (
            <li key={t.topicId}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <Link to={buildPracticeUrl(t.materialId, t.topic)} className="truncate text-sm font-medium text-ink hover:text-brand-700">{t.topic}</Link>
                <span className="shrink-0 text-sm text-ink-soft">{t.averageScore}/10</span>
              </div>
              <ProgressBar value={t.averageScore * 10} label={`${t.topic} average score`} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
