import type { Difficulty } from '../../types'
import { difficultyLabels } from './labels'

interface Props {
  value: Difficulty
  onChange: (d: Difficulty) => void
  disabled?: boolean
  labelId: string
}

export default function DifficultyToggle({ value, onChange, disabled, labelId }: Props) {
  return (
    <div role="radiogroup" aria-labelledby={labelId} className="inline-flex rounded-xl border border-line bg-white p-1">
      {(Object.keys(difficultyLabels) as Difficulty[]).map((d) => (
        <button
          key={d}
          role="radio"
          aria-checked={value === d}
          disabled={disabled}
          onClick={() => onChange(d)}
          className={`flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            value === d ? 'bg-brand-600 text-white' : 'text-ink-soft hover:text-ink'
          }`}
        >
          {difficultyLabels[d]}
        </button>
      ))}
    </div>
  )
}
