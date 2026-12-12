import { FileText, Trash2, Type } from 'lucide-react'
import type { Material } from '../../types'
import { formatDate } from '../../utils/format'
import Card from '../common/Card'
import StatusBadge from '../common/StatusBadge'

interface Props {
  materials: Material[]
  onOpen: (material: Material) => void
  onDelete: (material: Material) => void
}

function detail(m: Material): string {
  const size = m.pageCount !== null ? `${m.pageCount} ${m.pageCount === 1 ? 'page' : 'pages'}` : `${m.wordCount.toLocaleString()} words`
  return `${m.type} · ${size} · Added ${formatDate(m.uploadedAt)}`
}

export default function MaterialList({ materials, onOpen, onDelete }: Props) {
  if (materials.length === 0) {
    return (
      <Card className="p-10 text-center">
        <p className="text-sm font-medium text-ink">Your library is empty</p>
        <p className="mt-1 text-sm text-ink-soft">Upload a PDF or paste text above to add your first study material.</p>
      </Card>
    )
  }
  return (
    <Card className="overflow-hidden">
      <ul className="divide-y divide-line">
        {materials.map((m) => {
          const Icon = m.type === 'PDF' ? FileText : Type
          return (
            <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-canvas text-ink-soft">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <button onClick={() => onOpen(m)} className="min-w-0 flex-1 basis-48 rounded-lg text-left" aria-label={`View text of ${m.name}`}>
                <p className="truncate text-sm font-medium text-ink hover:text-brand-700">{m.name}</p>
                <p className="text-xs text-muted">{detail(m)}</p>
              </button>
              <StatusBadge status={m.extractionStatus} />
              <button
                onClick={() => onDelete(m)}
                aria-label={`Delete ${m.name}`}
                className="rounded-lg p-2 text-muted hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
