import type { LucideIcon } from 'lucide-react'
import Card from '../common/Card'

interface Props {
  label: string
  value: string
  icon: LucideIcon
  hint?: string
}

export default function StatCard({ label, value, icon: Icon, hint }: Props) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-ink-soft">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  )
}
