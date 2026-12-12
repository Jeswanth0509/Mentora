export type MaterialType = 'PDF' | 'Text'

/** 'extracted' = all pages had readable text; 'partial' = some pages had none (e.g. scanned pages). */
export type ExtractionStatus = 'extracted' | 'partial'

/** Metadata kept in the index. Never contains filesystem paths. */
export interface MaterialMeta {
  id: string
  name: string
  type: MaterialType
  contentType: string
  uploadedAt: string // ISO timestamp
  sizeBytes: number
  pageCount: number | null // null for pasted text
  wordCount: number
  charCount: number
  extractionStatus: ExtractionStatus
  statusMessage: string | null
  preview: string
}

export interface PageText {
  pageNumber: number // 1-based
  text: string
}

/** Extracted content, stored separately from metadata. `pages` is null for pasted text. */
export interface MaterialContent {
  id: string
  text: string
  pages: PageText[] | null
}

export interface MaterialDetail extends MaterialMeta {
  text: string
  pages: PageText[] | null
}
