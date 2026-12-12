import type { ActivityItem } from '../../types'
import { formatDateTime } from '../../utils/format'
import Card from '../common/Card'
import { questionTypeLabels } from '../tutor/labels'

export default function ActivityList({ items }: { items: ActivityItem[] }) {
  return (
    <Card>
      <ul className="divide-y divide-line">
        {items.map((a) => (
          <li key={a.attemptId} className="flex items-center gap-4 px-5 py-3.5">
            <span className="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-sm font-semibold text-brand-700">{a.score}/10</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{a.topic}</p>
              <p className="truncate text-xs text-muted">
                {a.materialName} · {questionTypeLabels[a.questionType]} · {a.verdict}
              </p>
            </div>
            <time dateTime={a.createdAt} className="shrink-0 text-xs text-muted">{formatDateTime(a.createdAt)}</time>
          </li>
        ))}
      </ul>
    </Card>
  )
}
