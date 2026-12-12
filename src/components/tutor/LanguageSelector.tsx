import { Languages } from 'lucide-react'
import type { Language } from '../../types'

const options: { value: Language; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
]

export default function LanguageSelector({ value, onChange }: { value: Language; onChange: (l: Language) => void }) {
  return (
    <div className="inline-flex items-center gap-2">
      <Languages className="h-4 w-4 text-ink-soft" aria-hidden />
      <div role="radiogroup" aria-label="Question and feedback language" className="inline-flex rounded-xl border border-line bg-white p-1">
        {options.map((o) => (
          <button
            key={o.value}
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              value === o.value ? 'bg-brand-600 text-white' : 'text-ink-soft hover:text-ink'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
