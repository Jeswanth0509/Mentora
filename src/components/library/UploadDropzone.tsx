import { FileUp, Loader2 } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'
import Button from '../common/Button'
import ProgressBar from '../common/ProgressBar'

interface Props {
  uploading: boolean
  progress: number
  fileName: string | null
  onFile: (file: File) => void
  onInvalid: (message: string) => void
}

export default function UploadDropzone({ uploading, progress, fileName, onFile, onInvalid }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  function accept(f: File | undefined) {
    if (!f || uploading) return
    const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    if (!isPdf) return onInvalid('Only PDF files can be uploaded. Choose a .pdf file or paste text instead.')
    onFile(f)
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    accept(e.dataTransfer.files[0])
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
        dragging ? 'border-brand-600 bg-brand-50' : 'border-line bg-white'
      }`}
    >
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
        {uploading ? <Loader2 className="h-6 w-6 animate-spin" aria-hidden /> : <FileUp className="h-6 w-6" aria-hidden />}
      </span>
      {uploading ? (
        <div className="mx-auto mt-4 max-w-xs" aria-live="polite">
          <p className="truncate text-sm font-medium text-ink">{fileName}</p>
          <p className="mb-2 text-xs text-muted">{progress < 100 ? `Uploading… ${progress}%` : 'Extracting text…'}</p>
          <ProgressBar value={progress} label="Upload progress" tone="brand" />
        </div>
      ) : (
        <>
          <p className="mt-4 text-sm font-medium text-ink">Drag a PDF here</p>
          <p className="text-xs text-muted">or choose one from your computer (up to 20 MB)</p>
          <Button variant="secondary" className="mt-5" onClick={() => inputRef.current?.click()}>Choose PDF</Button>
        </>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        aria-label="Choose a PDF file"
        onChange={(e) => { accept(e.target.files?.[0]); e.target.value = '' }}
      />
    </div>
  )
}
