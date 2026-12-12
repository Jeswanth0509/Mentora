import { Info, X } from 'lucide-react'

export default function Toast({ message, onClose }: { message: string | null; onClose: () => void }) {
  if (!message) return null
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-start gap-3 rounded-xl bg-ink px-4 py-3 text-sm text-white shadow-lg sm:left-auto sm:right-6 sm:bottom-6 sm:mx-0"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-50" aria-hidden />
      <p className="flex-1">{message}</p>
      <button onClick={onClose} aria-label="Dismiss message" className="rounded p-0.5 text-white/70 hover:text-white">
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
