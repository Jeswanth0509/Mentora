import type { ActivityData, SummaryStats, TopicStats } from '../types'
import { request } from './client'

export const getSummary = () => request<SummaryStats>('/api/analytics/summary')
export const getTopicStats = () => request<{ topics: TopicStats[] }>('/api/analytics/topics').then((r) => r.topics)
export const getWeakTopics = () => request<{ topics: TopicStats[] }>('/api/analytics/weak-topics').then((r) => r.topics)
export const getActivity = (limit = 20) => request<ActivityData>(`/api/analytics/activity?limit=${limit}`)
