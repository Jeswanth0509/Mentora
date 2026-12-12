import { Link } from 'react-router-dom'
import type { Topic } from '../../types'
import Card from '../common/Card'
import ProgressBar from '../common/ProgressBar'

export default function WeakTopicsSummary({ topics }: { topics: Topic[] }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-ink">Weak topics</h2>
        <Link to="/progress" className="text-sm font-medium text-brand-700 hover:underline">See all</Link>
      </div>
      <ul className="mt-4 space-y-4">
        {topics.map((t) => (
          <li key={t.id}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <Link to={`/tutor?topic=${encodeURIComponent(t.name)}`} className="text-sm font-medium text-ink hover:text-brand-700">{t.name}</Link>
              <span className="text-sm text-ink-soft">{t.understanding}%</span>
            </div>
            <ProgressBar value={t.understanding} label={`${t.name} understanding`} />
          </li>
        ))}
      </ul>
    </Card>
  )
}
