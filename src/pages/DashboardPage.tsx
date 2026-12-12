import { BookOpen, Gauge, MessageSquareText, PlayCircle, Target, Upload } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getActivity, getSummary, getWeakTopics } from '../api/analytics'
import Button from '../components/common/Button'
import ErrorNotice from '../components/common/ErrorNotice'
import RecentMaterials from '../components/dashboard/RecentMaterials'
import StatCard from '../components/dashboard/StatCard'
import WeakTopicsSummary from '../components/dashboard/WeakTopicsSummary'
import PageHeader from '../components/common/PageHeader'
import ActivityList from '../components/progress/ActivityList'
import { useApiData } from '../hooks/useApiData'
import { useMaterials } from '../hooks/useMaterials'
import { greeting } from '../utils/format'

const fetchRecentActivity = () => getActivity(5)

export default function DashboardPage() {
  const navigate = useNavigate()
  const { materials, state, error, reload } = useMaterials()
  const summary = useApiData(getSummary)
  const weak = useApiData(getWeakTopics)
  const activity = useApiData(fetchRecentActivity)
  const s = summary.data

  const none = 'Answer a question in the Learning Session to see this.'
  return (
    <div className="space-y-8">
      <PageHeader
        title={`${greeting()}, welcome back`}
        description="Pick up where you left off, or add new material to study."
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate('/library')}>
              <Upload className="h-4 w-4" aria-hidden />Upload material
            </Button>
            <Button onClick={() => navigate('/tutor')}>
              <PlayCircle className="h-4 w-4" aria-hidden />Start learning
            </Button>
          </>
        }
      />

      <section aria-labelledby="activity-heading" className="space-y-4">
        <h2 id="activity-heading" className="text-lg font-semibold text-ink">Learning activity</h2>
        {summary.state === 'error' && <ErrorNotice message={summary.error ?? 'Could not load your activity.'} onRetry={summary.reload} />}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Study materials"
            value={state === 'ready' ? String(materials.length) : '–'}
            icon={BookOpen}
            hint={state === 'error' ? 'Server unavailable' : undefined}
          />
          <StatCard label="Answers evaluated" value={s ? String(s.totalAttempts) : '–'} icon={MessageSquareText} hint={s?.totalAttempts === 0 ? none : undefined} />
          <StatCard
            label="Average score"
            value={s?.averageScore != null ? `${s.averageScore}/10` : '–'}
            icon={Gauge}
            hint={s && s.averageScore === null ? none : undefined}
          />
          <StatCard
            label="Topics needing practice"
            value={s ? String(s.topicsNeedingPractice) : '–'}
            icon={Target}
            hint={s && s.topicsPracticed > 0 ? `${s.topicsPracticed} ${s.topicsPracticed === 1 ? 'topic' : 'topics'} practised` : undefined}
          />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3"><RecentMaterials materials={materials.slice(0, 3)} state={state} error={error} onRetry={reload} /></div>
        <div className="lg:col-span-2">
          <WeakTopicsSummary topics={weak.data ?? []} state={weak.state} error={weak.error} onRetry={weak.reload} />
        </div>
      </div>

      <section aria-labelledby="recent-heading" className="space-y-4">
        <h2 id="recent-heading" className="text-lg font-semibold text-ink">Recent learning activity</h2>
        {activity.state === 'error' && <ErrorNotice message={activity.error ?? 'Could not load activity.'} onRetry={activity.reload} />}
        {activity.state === 'ready' && activity.data && activity.data.recent.length === 0 && (
          <p className="rounded-2xl border border-dashed border-line bg-white p-6 text-center text-sm text-ink-soft">
            Nothing here yet. Your evaluated answers will appear here.
          </p>
        )}
        {activity.state === 'ready' && activity.data && activity.data.recent.length > 0 && <ActivityList items={activity.data.recent} />}
      </section>
    </div>
  )
}
