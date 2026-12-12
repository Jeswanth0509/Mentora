import { Settings } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useToast } from '../../hooks/useToast'
import Logo from './Logo'
import { navItems } from './navItems'

export default function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { notify } = useToast()
  const base = 'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors'

  return (
    <div className="flex h-full flex-col">
      <div className="px-3 py-2">
        <Logo />
        <p className="mt-2 text-xs text-muted">Understand deeply. Learn intelligently.</p>
      </div>
      <nav aria-label="Main" className="mt-6 flex flex-1 flex-col gap-1">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `${base} ${isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-soft hover:bg-canvas hover:text-ink'}`
            }
          >
            <Icon className="h-5 w-5" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <button
        onClick={() => notify('Settings are not available yet. This entry is visual only in Session 1.')}
        className={`${base} text-ink-soft hover:bg-canvas hover:text-ink`}
      >
        <Settings className="h-5 w-5" aria-hidden />
        Settings
      </button>
    </div>
  )
}
