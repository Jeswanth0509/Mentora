import { FileText, Loader2, Type } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { LoadState } from '../../hooks/useMaterials'
import type { Material } from '../../types'
import { formatDate } from '../../utils/format'
import Card from '../common/Card'
import ErrorNotice from '../common/ErrorNotice'
import StatusBadge from '../common/StatusBadge'

interface Props {
  materials: Material[]
  state: LoadState
  error: string | null
  onRetry: () => void
}

export default function RecentMaterials({ materials, state, error, onRetry }: Props) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-ink">Recent study materials</h2>
        <Link to="/library" className="text-sm font-medium text-brand-700 hover:underline">View library</Link>
      </div>

      {state === 'loading' && (
        <p className="mt-4 flex items-center gap-2 text-sm text-ink-soft"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Loading…</p>
      )}
      {state === 'error' && <div className="mt-4"><ErrorNotice message={error ?? 'Could not load your materials.'} onRetry={onRetry} /></div>}
      {state === 'ready' && materials.length === 0 && (
        <div className="mt-4 rounded-xl bg-canvas p-6 text-center">
          <p className="text-sm font-medium text-ink">No materials yet</p>
          <p className="mt-1 text-sm text-ink-soft">Upload a PDF or paste text to get started.</p>
          <Link to="/library" className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline">Open My Library</Link>
        </div>
      )}
      {state === 'ready' && materials.length > 0 && (
        <ul className="mt-4 divide-y divide-line">
          {materials.map((m) => {
            const Icon = m.type === 'PDF' ? FileText : Type
            return (
              <li key={m.id} className="flex items-center gap-3 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-canvas text-ink-soft">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{m.name}</p>
                  <p className="text-xs text-muted">{m.type} · {formatDate(m.uploadedAt)}</p>
                </div>
                <StatusBadge status={m.extractionStatus} />
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
