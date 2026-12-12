import { ArrowDownRight, ArrowRight, ArrowUpRight, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Trend, TopicStats } from '../../types'
import { formatDate } from '../../utils/format'
import { buildPracticeUrl } from '../../utils/practice'
import Card from '../common/Card'
import ProgressBar from '../common/ProgressBar'
import { statusLabels, statusStyles, trendLabels } from './labels'

const trendIcon: Record<Trend, typeof ArrowRight> = { new: ArrowRight, improving: ArrowUpRight, steady: ArrowRight, dipped: ArrowDownRight }

export default function TopicCard({ topic: t }: { topic: TopicStats }) {
  const TrendIcon = trendIcon[t.trend]
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-ink [overflow-wrap:anywhere]">{t.topic}</h3>
          <p className="truncate text-xs text-muted">{t.materialName}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${statusStyles[t.status]}`}>{statusLabels[t.status]}</span>
      </div>

      <p className="mt-3 text-sm text-ink-soft">{t.reason}</p>

      <div className="mt-4">
        <div className="mb-1.5 flex justify-between text-sm">
          <span className="text-ink-soft">Average score</span>
          <span className="font-medium text-ink">{t.averageScore}/10</span>
        </div>
        <ProgressBar value={t.averageScore * 10} label={`${t.topic} average score`} />
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
        <div>
          <dt className="text-xs text-muted">Answers</dt>
          <dd className="font-medium text-ink">{t.attempts}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Latest</dt>
          <dd className="font-medium text-ink">
            {t.latestScore}/10
            {t.previousScore !== null && <span className="ml-1 text-xs font-normal text-muted">(was {t.previousScore})</span>}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Trend</dt>
          <dd className="flex items-center gap-1 font-medium text-ink">
            <TrendIcon className={`h-3.5 w-3.5 ${t.trend === 'improving' ? 'text-teal-600' : 'text-muted'}`} aria-hidden />
            {trendLabels[t.trend]}
          </dd>
        </div>
      </dl>

      <p className="mt-3 text-xs text-muted">
        Scores so far: {t.recentScores.join(' → ')} · Last practised {formatDate(t.lastPracticedAt)}
      </p>

      <Link
        to={buildPracticeUrl(t.materialId, t.topic)}
        className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700"
      >
        <Target className="h-4 w-4" aria-hidden />
        Practice this topic
      </Link>
    </Card>
  )
}
