import { PlugZap } from 'lucide-react'

export default function NotConnectedNotice({ children }: { children: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-700">
      <PlugZap className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <p>{children}</p>
    </div>
  )
}
