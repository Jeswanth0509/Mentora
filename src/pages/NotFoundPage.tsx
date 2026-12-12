import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-semibold text-ink">Page not found</h1>
      <p className="mt-2 text-ink-soft">This page does not exist. Head back to your dashboard.</p>
      <Link to="/dashboard" className="mt-6 inline-block rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700">
        Go to dashboard
      </Link>
    </div>
  )
}
