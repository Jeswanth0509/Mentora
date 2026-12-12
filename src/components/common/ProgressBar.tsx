import { understandingLevel } from '../../utils/format'

const tones = { low: 'bg-rose-500', mid: 'bg-amber-500', high: 'bg-teal-600' }

interface Props {
  value: number
  label: string
  tone?: 'low' | 'mid' | 'high' | 'brand'
}

export default function ProgressBar({ value, label, tone }: Props) {
  const resolved = tone === 'brand' ? 'bg-brand-600' : tones[tone ?? understandingLevel(value).tone]
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2 w-full overflow-hidden rounded-full bg-line"
    >
      <div className={`h-full rounded-full transition-[width] ${resolved}`} style={{ width: `${value}%` }} />
    </div>
  )
}
