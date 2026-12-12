import { BookOpen, Flame, Gauge, MessageSquareText, Upload, PlayCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import PageHeader from '../components/common/PageHeader'
import RecentMaterials from '../components/dashboard/RecentMaterials'
import StatCard from '../components/dashboard/StatCard'
import WeakTopicsSummary from '../components/dashboard/WeakTopicsSummary'
import { demoStats, demoTopics } from '../data/sampleData'
import { useMaterials } from '../hooks/useMaterials'
import { greeting } from '../utils/format'

export default function DashboardPage() {
  const navigate = useNavigate()
  const { materials, state, error, reload } = useMaterials()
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
        <div className="flex items-center justify-between gap-3">
          <h2 id="activity-heading" className="text-lg font-semibold text-ink">Learning activity</h2>
          <p className="text-xs text-muted">Study materials are real. Other figures are demonstration data.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Study materials"
            value={state === 'ready' ? String(materials.length) : '–'}
            icon={BookOpen}
            hint={state === 'error' ? 'Server unavailable' : undefined}
          />
          <StatCard label="Questions answered" value={String(demoStats.questionsAnswered)} icon={MessageSquareText} hint="Demonstration data" />
          <StatCard label="Average understanding" value={`${demoStats.averageUnderstanding}%`} icon={Gauge} hint="Demonstration data" />
          <StatCard label="Learning streak" value={`${demoStats.streakDays} days`} icon={Flame} hint="Demonstration data" />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3"><RecentMaterials materials={materials.slice(0, 3)} state={state} error={error} onRetry={reload} /></div>
        <div className="lg:col-span-2"><WeakTopicsSummary topics={demoTopics.slice(0, 3)} /></div>
      </div>
    </div>
  )
}
