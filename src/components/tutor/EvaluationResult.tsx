import { AlertTriangle, CheckCircle2, CircleDashed, HelpCircle, Lightbulb } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Evaluation, Language, SourceRef } from '../../types'
import Card from '../common/Card'
import ProgressBar from '../common/ProgressBar'
import { SourceExcerpts } from './SourceList'

function refsText(sources: SourceRef[]): string {
  return sources.map((s) => s.label).join(', ')
}

function Section({ icon, title, tone, children }: { icon: ReactNode; title: string; tone: string; children: ReactNode }) {
  return (
    <section>
      <h3 className={`flex items-center gap-2 text-sm font-semibold ${tone}`}>
        {icon}
        {title}
      </h3>
      <div className="mt-2 space-y-2">{children}</div>
    </section>
  )
}

export default function EvaluationResult({ evaluation: e, language }: { evaluation: Evaluation; language: Language }) {
  const tone = e.score >= 7 ? 'high' : e.score >= 4 ? 'mid' : 'low'
  return (
    <Card className="space-y-6 p-5 sm:p-6" aria-live="polite">
      <div className="flex flex-wrap items-center gap-5">
        <div>
          <p className="text-4xl font-semibold tracking-tight text-ink">
            {e.score}
            <span className="text-xl text-muted">/{e.maxScore}</span>
          </p>
          <p className="mt-1 text-sm font-medium text-ink">{e.verdict}</p>
        </div>
        <div className="min-w-48 flex-1">
          <ProgressBar value={e.score * 10} label="Score" tone={tone} />
          <p lang={language} className="mt-2 text-sm text-ink-soft">{e.scoreExplanation}</p>
        </div>
      </div>

      <div lang={language} className="space-y-6">
        {e.correctPoints.length > 0 && (
          <Section icon={<CheckCircle2 className="h-4 w-4" aria-hidden />} title="What you got right" tone="text-teal-700">
            {e.correctPoints.map((p, i) => (
              <p key={i} className="text-sm text-ink-soft">
                {p.point} {p.sources.length > 0 && <span className="text-xs text-muted">({refsText(p.sources)})</span>}
              </p>
            ))}
          </Section>
        )}

        {e.missingPoints.length > 0 && (
          <Section icon={<CircleDashed className="h-4 w-4" aria-hidden />} title="What is missing" tone="text-amber-700">
            {e.missingPoints.map((p, i) => (
              <p key={i} className="text-sm text-ink-soft">
                {p.point} {p.sources.length > 0 && <span className="text-xs text-muted">({refsText(p.sources)})</span>}
              </p>
            ))}
          </Section>
        )}

        {e.misconceptions.length > 0 && (
          <Section icon={<AlertTriangle className="h-4 w-4" aria-hidden />} title="Misconceptions to fix" tone="text-rose-700">
            {e.misconceptions.map((m, i) => (
              <div key={i} className="rounded-xl bg-rose-50 p-3 text-sm">
                <p className="text-rose-900">You wrote: {m.studentClaim}</p>
                <p className="mt-1 text-ink-soft">
                  {m.correction} {m.sources.length > 0 && <span className="text-xs text-muted">({refsText(m.sources)})</span>}
                </p>
              </div>
            ))}
          </Section>
        )}

        {e.unsupportedClaims.length > 0 && (
          <Section icon={<HelpCircle className="h-4 w-4" aria-hidden />} title="Not covered by your material (no credit given)" tone="text-slate-600">
            {e.unsupportedClaims.map((c, i) => (
              <p key={i} className="text-sm text-ink-soft">{c}</p>
            ))}
          </Section>
        )}

        <Section icon={<Lightbulb className="h-4 w-4" aria-hidden />} title="How to improve" tone="text-brand-700">
          <p className="text-sm text-ink-soft">{e.suggestedImprovement}</p>
          <p className="text-sm font-medium text-ink">{e.encouragement}</p>
        </Section>
      </div>

      {e.sources.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer text-sm font-semibold text-ink">
            Source passages from your material ({e.sources.map((s) => s.label).join(', ')})
          </summary>
          <div className="mt-3"><SourceExcerpts sources={e.sources} /></div>
        </details>
      )}
    </Card>
  )
}
