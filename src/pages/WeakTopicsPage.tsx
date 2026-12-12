import { Loader2, Target } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { getTopicStats } from '../api/analytics'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import ErrorNotice from '../components/common/ErrorNotice'
import PageHeader from '../components/common/PageHeader'
import { statusLabels, statusStyles } from '../components/progress/labels'
import TopicCard from '../components/progress/TopicCard'
import { useApiData } from '../hooks/useApiData'
import { formatDate } from '../utils/format'
import { buildPracticeUrl } from '../utils/practice'

export default function WeakTopicsPage() {
  const navigate = useNavigate()
  const { data, state, error, reload } = useApiData(getTopicStats)
  const topics = data ?? []
  const weak = topics.filter((t) => t.status === 'needs_practice')
  const others = topics.filter((t) => t.status !== 'needs_practice')

  return (
    <div className="space-y-8">
      <PageHeader
        title="Weak Topics"
        description="Topics where a little more practice would help most. MENTORA only flags a topic after at least two answers, so one slip never counts against you."
        actions={
          weak.length > 0 && (
            <Button onClick={() => navigate(buildPracticeUrl(weak[0].materialId, weak[0].topic))}>
              <Target className="h-4 w-4" aria-hidden />Practice weakest topic
            </Button>
          )
        }
      />

      {state === 'loading' && !data && (
        <p className="flex items-center gap-2 text-sm text-ink-soft"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Loading your topics…</p>
      )}
      {state === 'error' && <ErrorNotice message={error ?? 'Could not load your topics.'} onRetry={reload} />}

      {state === 'ready' && topics.length === 0 && (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <p className="text-sm font-medium text-ink">No practice data yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-soft">
            Answer a few questions in the Learning Session. After two answers on a topic, MENTORA can tell you whether it needs more practice.
          </p>
          <Link to="/tutor" className="mt-4 inline-block rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700">Start a learning session</Link>
        </div>
      )}

      {state === 'ready' && topics.length > 0 && (
        <>
          <section aria-labelledby="weak-heading" className="space-y-4">
            <h2 id="weak-heading" className="text-lg font-semibold text-ink">Needs more practice</h2>
            {weak.length === 0 ? (
              <p className="rounded-2xl bg-teal-50 p-5 text-sm text-teal-900">
                No topics need extra practice right now. Keep going, and MENTORA will let you know if one does.
              </p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">{weak.map((t) => <TopicCard key={t.topicId} topic={t} />)}</div>
            )}
          </section>

          {others.length > 0 && (
            <section aria-labelledby="others-heading" className="space-y-4">
              <h2 id="others-heading" className="text-lg font-semibold text-ink">Other topics you have practised</h2>
              <Card>
                <ul className="divide-y divide-line">
                  {others.map((t) => (
                    <li key={t.topicId} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                      <div className="min-w-0 flex-1 basis-48">
                        <p className="truncate text-sm font-medium text-ink">{t.topic}</p>
                        <p className="truncate text-xs text-muted">
                          {t.materialName} · {t.attempts} {t.attempts === 1 ? 'answer' : 'answers'} · average {t.averageScore}/10 · {formatDate(t.lastPracticedAt)}
                        </p>
                        <p className="mt-1 text-xs text-ink-soft">{t.reason}</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${statusStyles[t.status]}`}>{statusLabels[t.status]}</span>
                      <Link to={buildPracticeUrl(t.materialId, t.topic)} className="rounded-xl border border-line px-3 py-2 text-sm font-medium text-ink hover:bg-canvas">Practice</Link>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          )}
        </>
      )}
    </div>
  )
}
