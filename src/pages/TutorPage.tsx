import { Info, Loader2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { evaluateAnswer, generateQuestion, getTopics, getTutorStatus, type TutorStatus } from '../api/tutor'
import ErrorNotice from '../components/common/ErrorNotice'
import PageHeader from '../components/common/PageHeader'
import EvaluationResult from '../components/tutor/EvaluationResult'
import DifficultyToggle from '../components/tutor/DifficultyToggle'
import ProgressNote from '../components/tutor/ProgressNote'
import QuestionCard from '../components/tutor/QuestionCard'
import SetupPanel, { type SetupValues } from '../components/tutor/SetupPanel'
import Stepper from '../components/tutor/Stepper'
import { useMaterials } from '../hooks/useMaterials'
import type { Evaluation, InsufficientEvidence, TopicStats, TutorQuestion } from '../types'
import { parsePracticeParams } from '../utils/practice'

// Which step failed. Retrying calls the CURRENT generate/submit, so edits made after the failure are not lost.
type Failed = { message: string; step: 'generate' | 'evaluate' } | null

export default function TutorPage() {
  const { materials, state: materialsState, error: materialsError, reload } = useMaterials()
  const [params] = useSearchParams()
  const practice = parsePracticeParams(params)
  const [status, setStatus] = useState<TutorStatus | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)

  const [values, setValues] = useState<SetupValues>({
    materialId: practice.materialId ?? '',
    topic: practice.topic,
    questionType: 'why',
    difficulty: 'medium',
    language: 'en',
  })
  const [suggested, setSuggested] = useState<string[]>([])

  const [generating, setGenerating] = useState(false)
  const [evaluating, setEvaluating] = useState(false)
  const [question, setQuestion] = useState<TutorQuestion | null>(null)
  const [answer, setAnswer] = useState('')
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null)
  const [insufficient, setInsufficient] = useState<InsufficientEvidence | null>(null)
  const [failed, setFailed] = useState<Failed>(null)
  const [answeredCount, setAnsweredCount] = useState(0)
  const [saved, setSaved] = useState<{ recorded: boolean; progress: TopicStats | null } | null>(null)
  const autoStarted = useRef(false)

  useEffect(() => {
    getTutorStatus().then(setStatus).catch((e: Error) => setStatusError(e.message))
  }, [])

  // Use the first material once the list loads (or if the chosen one disappeared).
  const materialId = materials.some((m) => m.id === values.materialId) ? values.materialId : (materials[0]?.id ?? '')
  const effective = { ...values, materialId }

  useEffect(() => {
    if (!materialId) return
    let cancelled = false
    getTopics(materialId)
      .then((t) => !cancelled && setSuggested(t))
      .catch(() => !cancelled && setSuggested([]))
    return () => {
      cancelled = true
    }
  }, [materialId])

  const change = (patch: Partial<SetupValues>) => {
    setValues((v) => ({ ...v, materialId, ...patch }))
    if (patch.materialId !== undefined || patch.topic !== undefined) setInsufficient(null)
  }

  async function generate() {
    setGenerating(true)
    setFailed(null)
    setInsufficient(null)
    setEvaluation(null)
    setSaved(null)
    setQuestion(null)
    setAnswer('')
    try {
      const res = await generateQuestion(effective)
      if (res.status === 'ok') setQuestion(res.question)
      else setInsufficient(res)
    } catch (e) {
      setFailed({ message: e instanceof Error ? e.message : 'Could not generate a question.', step: 'generate' })
    } finally {
      setGenerating(false)
    }
  }

  async function submit() {
    if (!question) return
    setEvaluating(true)
    setFailed(null)
    try {
      const res = await evaluateAnswer(question.id, answer)
      if (res.status === 'ok') {
        setEvaluation(res.evaluation)
        setSaved({ recorded: res.attemptRecorded, progress: res.topicProgress })
        setAnsweredCount((n) => n + 1)
      } else setInsufficient(res)
    } catch (e) {
      setFailed({ message: e instanceof Error ? e.message : 'Could not evaluate your answer.', step: 'evaluate' })
    } finally {
      setEvaluating(false)
    }
  }

  function newQuestion() {
    setQuestion(null)
    setEvaluation(null)
    setSaved(null)
    setAnswer('')
    setFailed(null)
  }

  // Targeted practice: open straight into a fresh question for the chosen material and topic.
  const practiceMaterial = practice.practice ? materials.find((m) => m.id === practice.materialId) : undefined
  const practiceReady = Boolean(practiceMaterial) && materialsState === 'ready' && status?.aiConfigured === true
  useEffect(() => {
    if (!practiceReady || autoStarted.current) return
    autoStarted.current = true
    queueMicrotask(() => void generate())
  }, [practiceReady]) // eslint-disable-line react-hooks/exhaustive-deps

  const step: 0 | 1 | 2 = evaluation ? 2 : question ? 1 : 0

  let disabledReason: string | null = null
  if (statusError) disabledReason = 'The server is not reachable, so questions cannot be generated.'
  else if (status && !status.aiConfigured) disabledReason = 'The AI tutor is not configured yet. Add GEMINI_API_KEY to server/.env and restart the server.'

  return (
    <div className="space-y-6">
      <PageHeader title="Learning Session" description="Pick a topic from your material, answer in your own words and get feedback grounded in your source." />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Stepper current={step} />
        {answeredCount > 0 && <p className="text-sm text-ink-soft">Answered this session: {answeredCount}</p>}
      </div>

      {practice.practice && (
        <div className="rounded-2xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-700">
          <p className="font-medium">Practice mode: {practice.topic}</p>
          <p className="mt-0.5">
            {practiceMaterial
              ? `Questions come from "${practiceMaterial.name}" and each answer updates your Weak Topics.`
              : materialsState === 'ready'
                ? 'The material for this topic is no longer in your library, so practice could not start. Choose another material below.'
                : 'Getting your material ready…'}
          </p>
        </div>
      )}

      {statusError && <ErrorNotice message={statusError} onRetry={() => { setStatusError(null); getTutorStatus().then(setStatus).catch((e: Error) => setStatusError(e.message)) }} />}
      {!statusError && status && !status.aiConfigured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>The AI tutor is not configured. Add <code>GEMINI_API_KEY</code> to <code>server/.env</code> and restart the server. Your library still works.</p>
        </div>
      )}

      {materialsState === 'loading' && (
        <p className="flex items-center gap-2 text-sm text-ink-soft"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Loading your materials…</p>
      )}
      {materialsState === 'error' && <ErrorNotice message={materialsError ?? 'Could not load your materials.'} onRetry={reload} />}

      {materialsState === 'ready' && materials.length === 0 && (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <p className="text-sm font-medium text-ink">No study material yet</p>
          <p className="mt-1 text-sm text-ink-soft">Add a PDF or paste some notes first. MENTORA only asks questions about your own material.</p>
          <Link to="/library" className="mt-4 inline-block rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700">Go to My Library</Link>
        </div>
      )}

      {materialsState === 'ready' && materials.length > 0 && (
        <>
          {!question && (
            <SetupPanel
              materials={materials}
              values={effective}
              onChange={change}
              suggestedTopics={suggested}
              busy={generating}
              disabledReason={disabledReason}
              onGenerate={generate}
            />
          )}

          {generating && (
            <p className="flex items-center gap-2 text-sm text-ink-soft" role="status">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />Reading your material and writing a question…
            </p>
          )}

          {insufficient && (
            <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <p className="text-sm font-medium text-amber-900">Not enough evidence in this material</p>
              <p className="mt-1 text-sm text-amber-900">{insufficient.message}</p>
              {insufficient.suggestedTopics.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-amber-800">Try:</span>
                  {insufficient.suggestedTopics.map((t) => (
                    <button
                      key={t}
                      onClick={() => change({ topic: t })}
                      className="rounded-full bg-white px-3 py-1 text-xs font-medium text-ink ring-1 ring-amber-300 hover:bg-amber-100"
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
              {question && <button onClick={newQuestion} className="mt-3 text-sm font-medium text-brand-700 hover:underline">Choose another topic</button>}
            </div>
          )}

          {failed && <ErrorNotice message={failed.message} onRetry={failed.step === 'generate' ? generate : submit} />}

          {question && (
            <>
              <QuestionCard
                question={question}
                answer={answer}
                onAnswerChange={setAnswer}
                onSubmit={submit}
                onNewQuestion={newQuestion}
                evaluating={evaluating}
                locked={evaluation !== null}
              />
              {evaluating && (
                <p className="flex items-center gap-2 text-sm text-ink-soft" role="status">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />Checking your answer against your material…
                </p>
              )}
              {evaluation && (
                <>
                  <EvaluationResult evaluation={evaluation} language={question.language} />
                  {saved && <ProgressNote recorded={saved.recorded} progress={saved.progress} />}
                  <div className="flex flex-wrap items-center gap-3">
                    <span id="next-difficulty" className="text-sm text-ink-soft">Next question difficulty:</span>
                    <DifficultyToggle value={values.difficulty} onChange={(difficulty) => change({ difficulty })} disabled={generating} labelId="next-difficulty" />
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button onClick={generate} disabled={generating} className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">
                      Another question on this topic
                    </button>
                    <button onClick={newQuestion} className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-canvas">
                      Change topic or settings
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
