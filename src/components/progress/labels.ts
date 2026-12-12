import type { Trend, TopicStatus } from '../../types'

export const statusLabels: Record<TopicStatus, string> = {
  needs_practice: 'Needs more practice',
  insufficient_data: 'Not enough practice yet',
  on_track: 'Going well',
}

export const statusStyles: Record<TopicStatus, string> = {
  needs_practice: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  insufficient_data: 'bg-slate-100 text-slate-700 ring-slate-300',
  on_track: 'bg-teal-50 text-teal-700 ring-teal-600/20',
}

export const trendLabels: Record<Trend, string> = {
  new: 'First answer',
  improving: 'Improving',
  steady: 'Steady',
  dipped: 'Dipped recently',
}
