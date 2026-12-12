import { Sparkles } from 'lucide-react'
import type { Difficulty, Material, QuestionType } from '../../types'
import Button from '../common/Button'
import Card from '../common/Card'
import LanguageSelector from './LanguageSelector'
import { difficultyLabels, questionTypeLabels } from './labels'
import type { Language } from '../../types'

export interface SetupValues {
  materialId: string
  topic: string
  questionType: QuestionType
  difficulty: Difficulty
  language: Language
}

interface Props {
  materials: Material[]
  values: SetupValues
  onChange: (patch: Partial<SetupValues>) => void
  suggestedTopics: string[]
  busy: boolean
  disabledReason: string | null
  onGenerate: () => void
}

const field = 'mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink focus:border-brand-600 disabled:opacity-60'

export default function SetupPanel({ materials, values, onChange, suggestedTopics, busy, disabledReason, onGenerate }: Props) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="material" className="text-sm font-medium text-ink">Study material</label>
          <select id="material" value={values.materialId} disabled={busy} onChange={(e) => onChange({ materialId: e.target.value })} className={field}>
            {materials.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="topic" className="text-sm font-medium text-ink">Topic</label>
          <input
            id="topic"
            value={values.topic}
            disabled={busy}
            maxLength={120}
            onChange={(e) => onChange({ topic: e.target.value })}
            placeholder="Type a topic from this material"
            className={field}
          />
          {suggestedTopics.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted">From this material:</span>
              {suggestedTopics.map((t) => (
                <button
                  key={t}
                  type="button"
                  disabled={busy}
                  onClick={() => onChange({ topic: t })}
                  className={`rounded-full px-3 py-1 text-xs font-medium ring-1 transition-colors ${
                    values.topic === t ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-ink-soft ring-line hover:bg-canvas'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="qtype" className="text-sm font-medium text-ink">Question type</label>
          <select id="qtype" value={values.questionType} disabled={busy} onChange={(e) => onChange({ questionType: e.target.value as QuestionType })} className={field}>
            {Object.entries(questionTypeLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>

        <div>
          <span className="text-sm font-medium text-ink" id="difficulty-label">Difficulty</span>
          <div role="radiogroup" aria-labelledby="difficulty-label" className="mt-1.5 inline-flex w-full rounded-xl border border-line bg-white p-1">
            {(Object.keys(difficultyLabels) as Difficulty[]).map((d) => (
              <button
                key={d}
                role="radio"
                aria-checked={values.difficulty === d}
                disabled={busy}
                onClick={() => onChange({ difficulty: d })}
                className={`flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  values.difficulty === d ? 'bg-brand-600 text-white' : 'text-ink-soft hover:text-ink'
                }`}
              >
                {difficultyLabels[d]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
          <LanguageSelector value={values.language} onChange={(language) => onChange({ language })} />
          <Button onClick={onGenerate} disabled={busy || disabledReason !== null || !values.topic.trim()}>
            <Sparkles className="h-4 w-4" aria-hidden />
            {busy ? 'Generating…' : 'Generate question'}
          </Button>
        </div>
        {disabledReason && <p className="text-sm text-ink-soft sm:col-span-2">{disabledReason}</p>}
      </div>
    </Card>
  )
}
