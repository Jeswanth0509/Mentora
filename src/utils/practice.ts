/** Links from Weak Topics / Dashboard into targeted practice, and how the Learning Session reads them. */

export function buildPracticeUrl(materialId: string, topic: string): string {
  const params = new URLSearchParams({ practice: '1', material: materialId, topic })
  return `/tutor?${params.toString()}`
}

export interface PracticeParams {
  practice: boolean // true when MENTORA should open a question straight away
  materialId: string | null
  topic: string
}

export function parsePracticeParams(params: URLSearchParams): PracticeParams {
  const materialId = params.get('material')
  const topic = (params.get('topic') ?? '').slice(0, 120)
  return { practice: params.get('practice') === '1' && !!materialId && topic.trim() !== '', materialId: materialId || null, topic }
}
