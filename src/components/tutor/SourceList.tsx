import { BookMarked } from 'lucide-react'
import type { SourceRef } from '../../types'

/** Compact "Page 2 · Page 5" chips (before answering, no excerpts). */
export function SourceChips({ sources }: { sources: SourceRef[] }) {
  if (!sources.length) return null
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
      <BookMarked className="h-3.5 w-3.5 text-teal-600" aria-hidden />
      <span>Based on:</span>
      {sources.map((s) => (
        <span key={s.passageId} className="rounded-full bg-teal-50 px-2.5 py-1 font-medium text-teal-700 ring-1 ring-teal-600/20">
          {s.label}
        </span>
      ))}
    </div>
  )
}

/** Cited passages from the student's own material, taken from the server (never written by the AI). */
export function SourceExcerpts({ sources }: { sources: SourceRef[] }) {
  if (!sources.length) return null
  return (
    <div className="space-y-3">
      {sources.map((s) => (
        <figure key={s.passageId} className="rounded-xl bg-canvas p-4">
          <figcaption className="mb-1.5 text-xs font-semibold text-teal-700">{s.label}</figcaption>
          <blockquote className="border-l-2 border-teal-600 pl-3 text-sm leading-relaxed text-ink-soft">{s.excerpt}</blockquote>
        </figure>
      ))}
    </div>
  )
}
