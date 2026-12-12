import { formatDateTime } from '../../utils/format'

interface Point {
  at: string
  score: number
}

const W = 640
const H = 220
const PAD = { l: 34, r: 12, t: 12, b: 24 }

/** Plain SVG line chart of real scores, oldest to newest. No chart library needed. */
export default function ScoreTrendChart({ series }: { series: Point[] }) {
  const n = series.length
  const x = (i: number) => PAD.l + (n === 1 ? 0 : (i / (n - 1)) * (W - PAD.l - PAD.r))
  const y = (s: number) => PAD.t + (1 - s / 10) * (H - PAD.t - PAD.b)
  const line = series.map((p, i) => `${x(i)},${y(p.score)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Scores over your last ${n} answers`}>
      {[0, 5, 10].map((g) => (
        <g key={g}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(g)} y2={y(g)} stroke="#e4e7f0" strokeDasharray={g === 5 ? '4 4' : undefined} />
          <text x={PAD.l - 8} y={y(g) + 4} textAnchor="end" fontSize="11" fill="#7a84a0">{g}</text>
        </g>
      ))}
      <polyline points={line} fill="none" stroke="#4f46e5" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {series.map((p, i) => (
        <circle key={i} cx={x(i)} cy={y(p.score)} r="4" fill="#fff" stroke="#4f46e5" strokeWidth="2">
          <title>{`${p.score}/10 · ${formatDateTime(p.at)}`}</title>
        </circle>
      ))}
      <text x={PAD.l} y={H - 6} fontSize="11" fill="#7a84a0">Oldest</text>
      <text x={W - PAD.r} y={H - 6} textAnchor="end" fontSize="11" fill="#7a84a0">Latest</text>
    </svg>
  )
}
