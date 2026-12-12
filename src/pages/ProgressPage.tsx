import { BookOpenCheck, Gauge, Layers, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getActivity, getSummary } from '../api/analytics'
import Card from '../components/common/Card'
import ErrorNotice from '../components/common/ErrorNotice'
import PageHeader from '../components/common/PageHeader'
import StatCard from '../components/dashboard/StatCard'
import ActivityList from '../components/progress/ActivityList'
import ScoreTrendChart from '../components/progress/ScoreTrendChart'
import { useApiData } from '../hooks/useApiData'
import { formatDateTime } from '../utils/format'

const fetchActivity = () => getActivity(30)

export default function ProgressPage() {
  const summary = useApiData(getSummary)
  const activity = useApiData(fetchActivity)
  const s = summary.data
  const a = activity.data

  return (
    <div className="space-y-8">
      <PageHeader title="Progress" description="Your learning activity, based only on answers you have actually submitted and had evaluated." />

      {summary.state === 'error' && <ErrorNotice message={summary.error ?? 'Could not load your progress.'} onRetry={summary.reload} />}

      {s && s.totalAttempts === 0 && (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <p className="text-sm font-medium text-ink">Nothing to show yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-soft">
            Your progress appears here after you answer questions in the Learning Session. No numbers are shown until there is real activity behind them.
          </p>
          <Link to="/tutor" className="mt-4 inline-block rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700">Start a learning session</Link>
        </div>
      )}

      {s && s.totalAttempts > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Answers evaluated" value={String(s.totalAttempts)} icon={BookOpenCheck} hint={s.lastPracticedAt ? `Last: ${formatDateTime(s.lastPracticedAt)}` : undefined} />
            <StatCard label="Average score" value={s.averageScore !== null ? `${s.averageScore}/10` : '–'} icon={Gauge} />
            <StatCard label="Topics practised" value={String(s.topicsPracticed)} icon={Layers} />
            <StatCard label="Topics needing practice" value={String(s.topicsNeedingPractice)} icon={Target} hint="See Weak Topics for the reasons" />
          </div>

          <section aria-labelledby="trend-heading" className="space-y-4">
            <h2 id="trend-heading" className="text-lg font-semibold text-ink">Score trend</h2>
            <Card className="p-5">
              {s.canShowTrend && a ? (
                <>
                  <ScoreTrendChart series={a.series} />
                  <p className="mt-2 text-xs text-muted">Each point is one evaluated answer (last {a.series.length}). The dashed line marks 5/10.</p>
                </>
              ) : (
                <p className="text-sm text-ink-soft">
                  A trend needs at least 3 evaluated answers, and you have {s.totalAttempts}. Keep practising and the chart will appear here.
                </p>
              )}
            </Card>
          </section>
        </>
      )}

      {activity.state === 'error' && <ErrorNotice message={activity.error ?? 'Could not load activity.'} onRetry={activity.reload} />}
      {a && a.recent.length > 0 && (
        <section aria-labelledby="activity-heading" className="space-y-4">
          <h2 id="activity-heading" className="text-lg font-semibold text-ink">Recent learning activity</h2>
          <ActivityList items={a.recent} />
        </section>
      )}
    </div>
  )
}
