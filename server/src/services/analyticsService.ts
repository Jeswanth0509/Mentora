import { createHash } from 'node:crypto'
import { analyticsConfig as cfg } from '../config.ts'
import type { ActivityItem, LearningAttempt, SummaryStats, TopicStats, TopicStatus, Trend } from '../types/analytics.ts'
import type { AttemptStorage } from './attemptStorage.ts'
import type { MaterialStorage } from './materialStorage.ts'
import { tokenize } from './retrievalService.ts'

/** Groups spelling variants of a topic ("Page fault", "page faults") but never across materials (see topicId). */
export function topicKeyOf(topic: string): string {
  const tokens = tokenize(topic)
  return tokens.length ? tokens.join(' ') : topic.toLowerCase().replace(/\s+/g, ' ').trim()
}

export function topicIdOf(materialId: string, topicKey: string): string {
  return createHash('sha256').update(`${materialId}\u0000${topicKey}`).digest('hex').slice(0, 16)
}

const round1 = (n: number) => Math.round(n * 10) / 10

export interface Classification {
  status: TopicStatus
  trend: Trend
  consecutiveLowCount: number
  averageScore: number
  reason: string
}

/** The whole weak-topic rule, as a pure function of the scores (oldest to newest). */
export function classifyTopic(scores: number[]): Classification {
  const n = scores.length
  const latest = scores[n - 1]
  const previous = n > 1 ? scores[n - 2] : null
  const average = round1(scores.reduce((s, x) => s + x, 0) / n)

  let consecutiveLow = 0
  for (let i = n - 1; i >= 0 && scores[i] <= cfg.lowScore; i--) consecutiveLow++

  let trend: Trend = 'new'
  if (previous !== null) {
    const d = latest - previous
    trend = d >= cfg.trendDelta ? 'improving' : d <= -cfg.trendDelta ? 'dipped' : 'steady'
  }

  const lowAverage = n >= cfg.minAttempts && average <= cfg.lowScore
  const lowStreak = consecutiveLow >= cfg.consecutiveLow
  const lowBar = `${cfg.lowScore}/10`

  let status: TopicStatus
  let reason: string
  if (n < cfg.minAttempts) {
    status = 'insufficient_data'
    reason = `You have answered ${n} question on this topic so far. MENTORA needs at least ${cfg.minAttempts} before it can tell how it is going.`
  } else if (lowAverage || lowStreak) {
    status = 'needs_practice'
    const parts: string[] = []
    if (lowStreak) parts.push(`your last ${consecutiveLow} answers each scored ${lowBar} or lower`)
    if (lowAverage) parts.push(`your average over ${n} answers is ${average}/10`)
    reason = `Needs more practice: ${parts.join(' and ')}.`
    if (trend === 'improving') reason += ` Your latest answer (${latest}/10) was better than the one before, so you are heading in the right direction.`
  } else {
    status = 'on_track'
    reason = `Going well so far: average ${average}/10 over ${n} answers.`
    if (trend === 'improving') reason = `Improving: your latest answer scored ${latest}/10 (average ${average}/10 over ${n} answers).`
  }
  return { status, trend, consecutiveLowCount: consecutiveLow, averageScore: average, reason }
}

export class AnalyticsService {
  private attempts: AttemptStorage
  private materials: MaterialStorage

  constructor(attempts: AttemptStorage, materials: MaterialStorage) {
    this.attempts = attempts
    this.materials = materials
  }

  private async materialNames(): Promise<Map<string, string>> {
    return new Map((await this.materials.list()).map((m) => [m.id, m.name]))
  }

  private buildTopics(all: LearningAttempt[], names: Map<string, string>): TopicStats[] {
    const groups = new Map<string, LearningAttempt[]>()
    for (const a of all) {
      const id = topicIdOf(a.materialId, a.topicKey)
      groups.set(id, [...(groups.get(id) ?? []), a])
    }
    const out: TopicStats[] = []
    for (const [topicId, list] of groups) {
      const sorted = [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      const scores = sorted.map((a) => a.score)
      const c = classifyTopic(scores)
      const last = sorted[sorted.length - 1]
      const previous = scores.length > 1 ? scores[scores.length - 2] : null
      out.push({
        topicId,
        topic: last.topic,
        materialId: last.materialId,
        materialName: names.get(last.materialId) ?? 'Deleted material',
        attempts: sorted.length,
        averageScore: c.averageScore,
        latestScore: last.score,
        previousScore: previous,
        consecutiveLowCount: c.consecutiveLowCount,
        trend: c.trend,
        scoreChange: previous === null ? null : last.score - previous,
        status: c.status,
        reason: c.reason,
        recentScores: scores.slice(-cfg.recentScoresShown),
        firstPracticedAt: sorted[0].createdAt,
        lastPracticedAt: last.createdAt,
      })
    }
    return out
  }

  /** Weakest first, then most recently practised. Other statuses follow, most recently practised first. */
  private order(topics: TopicStats[]): TopicStats[] {
    const rank: Record<TopicStatus, number> = { needs_practice: 0, insufficient_data: 1, on_track: 2 }
    return [...topics].sort(
      (a, b) =>
        rank[a.status] - rank[b.status] ||
        (a.status === 'needs_practice' ? a.averageScore - b.averageScore : 0) ||
        b.lastPracticedAt.localeCompare(a.lastPracticedAt),
    )
  }

  async topics(materialId?: string): Promise<TopicStats[]> {
    const [all, names] = await Promise.all([this.attempts.all(), this.materialNames()])
    const scoped = materialId ? all.filter((a) => a.materialId === materialId) : all
    return this.order(this.buildTopics(scoped, names))
  }

  async weakTopics(): Promise<TopicStats[]> {
    return (await this.topics()).filter((t) => t.status === 'needs_practice')
  }

  async topicProgress(materialId: string, topic: string): Promise<TopicStats | null> {
    const id = topicIdOf(materialId, topicKeyOf(topic))
    return (await this.topics(materialId)).find((t) => t.topicId === id) ?? null
  }

  async summary(materialId?: string): Promise<SummaryStats> {
    const all = await this.attempts.all()
    const scoped = materialId ? all.filter((a) => a.materialId === materialId) : all
    const topics = this.buildTopics(scoped, await this.materialNames())
    return {
      totalAttempts: scoped.length,
      averageScore: scoped.length ? round1(scoped.reduce((s, a) => s + a.score, 0) / scoped.length) : null,
      topicsPracticed: topics.length,
      topicsNeedingPractice: topics.filter((t) => t.status === 'needs_practice').length,
      lastPracticedAt: scoped.length ? scoped[scoped.length - 1].createdAt : null,
      canShowTrend: scoped.length >= cfg.minAttemptsForTrendChart,
    }
  }

  /** Newest first, for the activity list; `series` is oldest first, for the trend chart. */
  async activity(limit = cfg.defaultActivityItems): Promise<{ recent: ActivityItem[]; series: { at: string; score: number }[] }> {
    const [all, names] = await Promise.all([this.attempts.all(), this.materialNames()])
    const latest = all.slice(-limit)
    const recent: ActivityItem[] = [...latest].reverse().map((a) => ({
      attemptId: a.id,
      materialId: a.materialId,
      materialName: names.get(a.materialId) ?? 'Deleted material',
      topic: a.topic,
      questionType: a.questionType,
      difficulty: a.difficulty,
      score: a.score,
      verdict: a.verdict,
      createdAt: a.createdAt,
    }))
    return { recent, series: latest.map((a) => ({ at: a.createdAt, score: a.score })) }
  }
}
