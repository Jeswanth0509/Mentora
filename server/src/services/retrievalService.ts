import { tutorLimits } from '../config.ts'
import type { Chunk } from './textChunker.ts'

const STOPWORDS = new Set(
  `a about above after again all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its just me more most my no nor not now of off on once only or other our out over own same she should so some such than that the their theirs them then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours
  का की के है हैं में से को और पर यह वह था थी थे एक कि भी तो या हो कर करने लिए इस उस जो नहीं`.split(/\s+/),
)

/** Very light, deterministic stemming so "scheduling", "scheduled" and "schedule" match. */
export function stem(token: string): string {
  let t = token
  if (/^[a-z]+$/.test(t)) {
    if (t.length > 5 && t.endsWith('ing')) t = t.slice(0, -3)
    else if (t.length > 4 && t.endsWith('ed')) t = t.slice(0, -2)
    else if (t.length > 4 && t.endsWith('es')) t = t.slice(0, -2)
    else if (t.length > 3 && t.endsWith('s') && !t.endsWith('ss')) t = t.slice(0, -1)
    if (t.length > 3 && t.endsWith('e')) t = t.slice(0, -1)
  }
  return t
}

export function tokenize(text: string): string[] {
  const raw = text.toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\p{N}]+/gu) ?? []
  return raw.filter((t) => t.length > 1 && !STOPWORDS.has(t)).map(stem)
}

export interface RetrievalResult {
  passages: { chunk: Chunk; score: number }[]
  queryTerms: string[]
  matchedTerms: string[]
  missingTerms: string[]
  coverage: number // share of query terms found in the retrieved passages
  sufficient: boolean
}

const K1 = 1.5
const B = 0.75
const MIN_COVERAGE = 0.6

/**
 * Deterministic BM25 ranking over the chunks of ONE material (the caller passes only that material's chunks).
 * Evidence counts as sufficient only if most of the topic's terms actually appear in the retrieved passages.
 */
export function retrieve(chunks: Chunk[], query: string, limit = tutorLimits.retrievedPassages, maxChars = tutorLimits.maxEvidenceChars): RetrievalResult {
  const queryTerms = [...new Set(tokenize(query))]
  const empty: RetrievalResult = { passages: [], queryTerms, matchedTerms: [], missingTerms: queryTerms, coverage: 0, sufficient: false }
  if (!queryTerms.length || !chunks.length) return empty

  const docs = chunks.map((c) => tokenize(c.text))
  const avgLen = docs.reduce((s, d) => s + d.length, 0) / docs.length || 1
  const df = new Map<string, number>()
  for (const d of docs) for (const t of new Set(d)) df.set(t, (df.get(t) ?? 0) + 1)
  const N = chunks.length
  const phrase = query.toLowerCase().replace(/\s+/g, ' ').trim()

  const scored = chunks.map((chunk, i) => {
    const doc = docs[i]
    const tf = new Map<string, number>()
    for (const t of doc) tf.set(t, (tf.get(t) ?? 0) + 1)
    let score = 0
    for (const q of queryTerms) {
      const f = tf.get(q)
      if (!f) continue
      const n = df.get(q) ?? 0
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5))
      score += idf * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * doc.length) / avgLen)))
    }
    if (score > 0 && chunk.text.toLowerCase().includes(phrase)) score += 1
    return { chunk, score }
  })

  const ranked = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score || a.chunk.index - b.chunk.index)
  const passages: RetrievalResult['passages'] = []
  let used = 0
  for (const r of ranked) {
    if (passages.length >= limit) break
    if (passages.length > 0 && used + r.chunk.text.length > maxChars) continue
    passages.push(r)
    used += r.chunk.text.length
  }

  const present = new Set(passages.flatMap((p) => tokenize(p.chunk.text)))
  const matchedTerms = queryTerms.filter((t) => present.has(t))
  const missingTerms = queryTerms.filter((t) => !present.has(t))
  const coverage = matchedTerms.length / queryTerms.length
  return { passages, queryTerms, matchedTerms, missingTerms, coverage, sufficient: passages.length > 0 && coverage >= MIN_COVERAGE }
}

/** Topic suggestions taken from the material itself (frequent, distinctive words and word pairs). Nothing is invented. */
export function suggestTopics(chunks: Chunk[], limit = 10): string[] {
  if (!chunks.length) return []
  const unigram = new Map<string, { count: number; df: number; word: string }>()
  const bigram = new Map<string, number>()
  for (const chunk of chunks) {
    const words = (chunk.text.toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\p{N}]+/gu) ?? []) as string[]
    const seen = new Set<string>()
    words.forEach((w, i) => {
      if (w.length < 4 || STOPWORDS.has(w) || /^\d+$/.test(w)) return
      const key = stem(w)
      const e = unigram.get(key) ?? { count: 0, df: 0, word: w }
      e.count++
      if (!seen.has(key)) {
        e.df++
        seen.add(key)
      }
      if (w.length < e.word.length || e.word.length < 4) e.word = w
      unigram.set(key, e)
      const next = words[i + 1]
      if (next && next.length >= 4 && !STOPWORDS.has(next)) {
        const pair = `${w} ${next}`
        bigram.set(pair, (bigram.get(pair) ?? 0) + 1)
      }
    })
  }
  const N = chunks.length
  const terms = [...unigram.entries()]
    .map(([key, e]) => ({ key, word: e.word, score: e.count * Math.log(1 + N / e.df) }))
    .sort((a, b) => b.score - a.score || a.key.localeCompare(b.key))
  const pairs = [...bigram.entries()].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 4).map(([p]) => p)

  const out: string[] = []
  for (const p of pairs) out.push(p)
  for (const t of terms) {
    if (out.length >= limit) break
    if (!out.some((o) => o.split(' ').some((w) => stem(w) === t.key))) out.push(t.word)
  }
  return out.slice(0, limit)
}
