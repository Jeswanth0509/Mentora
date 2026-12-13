/**
 * Creates sample study material for demos: two different 10-page PDFs and a pasted-notes text file.
 *   npm run sample:pdf        (writes to ./sample-output, which is git-ignored)
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { asPlainText, buildPdf, DB_NOTES, OS_NOTES } from './sampleMaterial.ts'

const dir = path.resolve('sample-output')
await mkdir(dir, { recursive: true })
await writeFile(path.join(dir, 'operating-systems-notes.pdf'), buildPdf(OS_NOTES))
await writeFile(path.join(dir, 'database-notes.pdf'), buildPdf(DB_NOTES))
await writeFile(path.join(dir, 'operating-systems-notes.txt'), asPlainText(OS_NOTES.slice(0, 4)))
console.log(`Wrote sample material to ${dir}:`)
console.log('  operating-systems-notes.pdf  (10 pages: processes ... interrupts)')
console.log('  database-notes.pdf           (10 pages: relational model ... sharding)')
console.log('  operating-systems-notes.txt  (4 sections, for the "Paste text" option)')
