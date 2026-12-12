import type { ExtractionStatus } from '../../types'

const config: Record<ExtractionStatus, { label: string; cls: string }> = {
  extracted: { label: 'Text extracted', cls: 'bg-teal-50 text-teal-700 ring-teal-600/20' },
  partial: { label: 'Partly extracted', cls: 'bg-amber-50 text-amber-800 ring-amber-600/20' },
}

export default function StatusBadge({ status }: { status: ExtractionStatus }) {
  const { label, cls } = config[status]
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${cls}`}>{label}</span>
}
