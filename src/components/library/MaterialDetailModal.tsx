import { Loader2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getMaterial } from '../../api/materials'
import type { Material, MaterialDetail } from '../../types'
import ErrorNotice from '../common/ErrorNotice'
import StatusBadge from '../common/StatusBadge'

export default function MaterialDetailModal({ material, onClose }: { material: Material; onClose: () => void }) {
  const [detail, setDetail] = useState<MaterialDetail | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getMaterial(material.id)
      .then((d) => !cancelled && setDetail(d))
      .catch((e: Error) => !cancelled && setError(e.message))
    return () => { cancelled = true }
  }, [material.id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
        className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line p-5">
          <div className="min-w-0">
            <h2 id="detail-title" className="truncate text-lg font-semibold text-ink">{material.name}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
              <StatusBadge status={material.extractionStatus} />
              <span>
                {material.pageCount !== null ? `${material.pageCount} pages · ` : ''}
                {material.wordCount.toLocaleString()} words
              </span>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-ink-soft hover:bg-canvas">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-5">
          {material.statusMessage && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{material.statusMessage}</p>}
          {error && <ErrorNotice message={error} />}
          {!detail && !error && (
            <p className="flex items-center gap-2 text-sm text-ink-soft"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Loading text…</p>
          )}
          {detail?.pages
            ? detail.pages.map((p) => (
                <section key={p.pageNumber} aria-label={`Page ${p.pageNumber}`}>
                  <h3 className="mb-1.5 text-xs font-semibold text-brand-700">Page {p.pageNumber}</h3>
                  {p.text ? (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">{p.text}</p>
                  ) : (
                    <p className="text-sm italic text-muted">No readable text on this page.</p>
                  )}
                </section>
              ))
            : detail && <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">{detail.text}</p>}
        </div>
      </div>
    </div>
  )
}
