import { Target } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import DemoBadge from '../components/common/DemoBadge'
import PageHeader from '../components/common/PageHeader'
import TopicCard from '../components/progress/TopicCard'
import { demoTopics } from '../data/sampleData'

export default function ProgressPage() {
  const navigate = useNavigate()
  const topics = [...demoTopics].sort((a, b) => a.understanding - b.understanding)
  const attempted = topics.reduce((s, t) => s + t.attempted, 0)
  const correct = topics.reduce((s, t) => s + t.correct, 0)
  const incorrect = topics.reduce((s, t) => s + t.incorrect, 0)

  return (
    <div className="space-y-8">
      <PageHeader
        title="Weak Topics"
        description="Topics ordered from weakest to strongest, so you know what to practise next."
        actions={
          <Button onClick={() => navigate(`/tutor?topic=${encodeURIComponent(topics[0].name)}`)}>
            <Target className="h-4 w-4" aria-hidden />Practice weak topics
          </Button>
        }
      />

      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink">Summary</h2>
        <DemoBadge />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['Questions attempted', attempted],
          ['Correct answers', correct],
          ['Incorrect answers', incorrect],
        ].map(([label, value]) => (
          <Card key={label} className="p-5">
            <p className="text-sm text-ink-soft">{label}</p>
            <p className="mt-2 text-3xl font-semibold text-ink">{value}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {topics.map((t) => <TopicCard key={t.id} topic={t} />)}
      </div>
    </div>
  )
}
