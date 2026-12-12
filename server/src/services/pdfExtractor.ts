import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import type { PageText } from '../types/material.ts'

export interface PdfExtraction {
  pageCount: number
  pages: PageText[]
}

export class PdfReadError extends Error {}

/** True if the buffer starts with the PDF signature (allowing a little leading junk, per spec). */
export function hasPdfSignature(buffer: Buffer): boolean {
  return buffer.subarray(0, 1024).includes('%PDF-')
}

function tidy(text: string): string {
  return text
    .replace(/[ \t]+\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Extracts text page by page using pdf.js. Does not OCR: image-only pages come back empty. */
export async function extractPdfText(buffer: Buffer): Promise<PdfExtraction> {
  // pdf.js takes ownership of the array it is given, so pass a copy.
  const data = new Uint8Array(buffer)
  const loadingTask = getDocument({ data, useSystemFonts: false, verbosity: 0 })
  try {
    const doc = await loadingTask.promise
    const pages: PageText[] = []
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      const content = await page.getTextContent()
      let text = ''
      for (const item of content.items) {
        if ('str' in item) text += item.str + (item.hasEOL ? '\n' : '')
      }
      pages.push({ pageNumber: n, text: tidy(text) })
      page.cleanup()
    }
    const pageCount = doc.numPages
    await loadingTask.destroy()
    return { pageCount, pages }
  } catch (err) {
    await loadingTask.destroy().catch(() => undefined)
    const name = err instanceof Error ? err.name : ''
    if (name === 'PasswordException') throw new PdfReadError('This PDF is password-protected. Remove the password and upload it again.')
    throw new PdfReadError('This PDF could not be read. It may be corrupted or not a valid PDF.')
  }
}
