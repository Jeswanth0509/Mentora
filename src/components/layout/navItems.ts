import { BookOpen, GraduationCap, LayoutDashboard, TrendingDown, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

export const navItems: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/library', label: 'My Library', icon: BookOpen },
  { to: '/tutor', label: 'Learning Session', icon: GraduationCap },
  { to: '/progress', label: 'Weak Topics', icon: TrendingDown },
]
