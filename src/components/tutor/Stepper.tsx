import { Check } from 'lucide-react'

const steps = ['Choose', 'Answer', 'Feedback']

export default function Stepper({ current }: { current: 0 | 1 | 2 }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Session progress">
      {steps.map((label, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={label} className="flex items-center gap-2" aria-current={active ? 'step' : undefined}>
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                done ? 'bg-teal-600 text-white' : active ? 'bg-brand-600 text-white' : 'bg-line text-muted'
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}
            </span>
            <span className={`text-sm ${active ? 'font-medium text-ink' : 'text-ink-soft'}`}>{label}</span>
            {i < steps.length - 1 && <span className="mx-1 h-px w-6 bg-line sm:w-10" aria-hidden />}
          </li>
        )
      })}
    </ol>
  )
}
