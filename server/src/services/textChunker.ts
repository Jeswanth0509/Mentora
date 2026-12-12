import type { MaterialContent, MaterialMeta } from '../types/material.ts'

export interface Chunk {
  id: string // e.g. "<materialId>:c0007"
  materialId: string
  index: number
  text: string
  page: number | null // real PDF page number; null for pasted text
  label: string // "Page 6" or "Pasted notes"
}

export const CHUNK_TARGET_CHARS = 900
export const CHUNK_OVERLAP_CHARS = 150

const SENTENCE_END = /[.!?।]["')\]]?\s/g

/** Splits one block of text into overlapping windows that end on a sentence or word boundary. */
export function splitIntoWindows(raw: string, target = CHUNK_TARGET_CHARS, overlap = CHUNK_OVERLAP_CHARS): string[] {
  const text = raw.replace(/\s+/g, ' ').trim()
  if (!text) return []
  if (text.length <= target) return [text]

  const windows: string[] = []
  let start = 0
  while (start < text.length) {
    let end = Math.min(start + target, text.length)
    if (end < text.length) {
      const minEnd = start + Math.floor(target * 0.6)
      let cut = -1
      SENTENCE_END.lastIndex = minEnd
      for (let m = SENTENCE_END.exec(text); m && m.index + 1 <= end; m = SENTENCE_END.exec(text)) cut = m.index + 1
      if (cut === -1) {
        const space = text.lastIndexOf(' ', end)
        cut = space > minEnd ? space : end
      }
      end = cut
    }
    const piece = text.slice(start, end).trim()
    if (piece) windows.push(piece)
    if (end >= text.length) break
    let next = Math.max(end - overlap, start + 1)
    // start the next window at a word boundary rather than mid-word
    while (next < end && text[next - 1] !== ' ') next++
    start = next
  }
  return windows
}

/**
 * Chunks one material. PDF chunks never cross a page boundary, so every chunk carries one exact page number.
 * Pasted text is labelled "Pasted notes" and has no page.
 */
export function chunkMaterial(meta: Pick<MaterialMeta, 'id' | 'type'>, content: MaterialContent): Chunk[] {
  const chunks: Chunk[] = []
  const add = (text: string, page: number | null, label: string) => {
    const index = chunks.length
    chunks.push({ id: `${meta.id}:c${String(index).padStart(4, '0')}`, materialId: meta.id, index, text, page, label })
  }
  if (content.pages && meta.type === 'PDF') {
    for (const p of content.pages) for (const w of splitIntoWindows(p.text)) add(w, p.pageNumber, `Page ${p.pageNumber}`)
  } else {
    for (const w of splitIntoWindows(content.text)) add(w, null, 'Pasted notes')
  }
  return chunks
}
