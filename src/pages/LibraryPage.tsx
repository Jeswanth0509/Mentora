import { FileUp, Loader2, Type } from 'lucide-react'
import { useState } from 'react'
import { deleteMaterial, saveTextMaterial, uploadPdf } from '../api/materials'
import ConfirmDialog from '../components/common/ConfirmDialog'
import ErrorNotice from '../components/common/ErrorNotice'
import NotConnectedNotice from '../components/common/NotConnectedNotice'
import PageHeader from '../components/common/PageHeader'
import MaterialDetailModal from '../components/library/MaterialDetailModal'
import MaterialList from '../components/library/MaterialList'
import TextInputPanel from '../components/library/TextInputPanel'
import UploadDropzone from '../components/library/UploadDropzone'
import { useMaterials } from '../hooks/useMaterials'
import { useToast } from '../hooks/useToast'
import type { Material } from '../types'

type Mode = 'pdf' | 'text'

export default function LibraryPage() {
  const { notify } = useToast()
  const { materials, state, error, reload } = useMaterials()
  const [mode, setMode] = useState<Mode>('pdf')
  const [uploading, setUploading] = useState<{ name: string; progress: number } | null>(null)
  const [textTitle, setTextTitle] = useState('')
  const [textBody, setTextBody] = useState('')
  const [savingText, setSavingText] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Material | null>(null)
  const [viewing, setViewing] = useState<Material | null>(null)

  async function handleFile(file: File) {
    setUploading({ name: file.name, progress: 0 })
    try {
      const saved = await uploadPdf(file, (progress) => setUploading({ name: file.name, progress }))
      notify(`Added "${saved.name}": ${saved.pageCount} pages, ${saved.wordCount.toLocaleString()} words extracted.`)
      await reload()
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Upload failed.')
    } finally {
      setUploading(null)
    }
  }

  async function handleSaveText() {
    setSavingText(true)
    try {
      const saved = await saveTextMaterial(textTitle, textBody)
      notify(`Saved "${saved.name}" to your library.`)
      setTextTitle('')
      setTextBody('')
      await reload()
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not save the text.')
    } finally {
      setSavingText(false)
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    const target = pendingDelete
    setPendingDelete(null)
    try {
      await deleteMaterial(target.id)
      notify(`Deleted "${target.name}".`)
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not delete this material.')
    }
    await reload()
  }

  const tab = (m: Mode) =>
    `inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
      mode === m ? 'bg-white text-ink shadow-sm' : 'text-ink-soft hover:text-ink'
    }`

  return (
    <div className="space-y-8">
      <PageHeader title="My Library" description="Add the PDFs and notes you want to be tested on." />

      <NotConnectedNotice>
        Text is extracted from your material and saved on this computer by the local MENTORA server. AI features are not connected yet, so nothing is sent to an AI model. Scanned (image-only) PDFs cannot be read yet.
      </NotConnectedNotice>

      <section aria-labelledby="add-heading" className="space-y-4">
        <h2 id="add-heading" className="text-lg font-semibold text-ink">Add material</h2>
        <div role="tablist" aria-label="Material input type" className="inline-flex rounded-xl bg-canvas p-1 ring-1 ring-line">
          <button role="tab" aria-selected={mode === 'pdf'} className={tab('pdf')} onClick={() => setMode('pdf')}>
            <FileUp className="h-4 w-4" aria-hidden />PDF
          </button>
          <button role="tab" aria-selected={mode === 'text'} className={tab('text')} onClick={() => setMode('text')}>
            <Type className="h-4 w-4" aria-hidden />Paste text
          </button>
        </div>
        {mode === 'pdf' ? (
          <UploadDropzone
            uploading={uploading !== null}
            progress={uploading?.progress ?? 0}
            fileName={uploading?.name ?? null}
            onFile={handleFile}
            onInvalid={notify}
          />
        ) : (
          <TextInputPanel
            title={textTitle}
            body={textBody}
            onTitleChange={setTextTitle}
            onBodyChange={setTextBody}
            onSave={handleSaveText}
            saving={savingText}
          />
        )}
      </section>

      <section aria-labelledby="list-heading" className="space-y-4">
        <h2 id="list-heading" className="text-lg font-semibold text-ink">Your materials</h2>
        {state === 'loading' && materials.length === 0 && (
          <p className="flex items-center gap-2 text-sm text-ink-soft"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Loading your library…</p>
        )}
        {state === 'error' && <ErrorNotice message={error ?? 'Could not load your materials.'} onRetry={reload} />}
        {state === 'ready' && <MaterialList materials={materials} onOpen={setViewing} onDelete={setPendingDelete} />}
      </section>

      {viewing && <MaterialDetailModal material={viewing} onClose={() => setViewing(null)} />}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this material?"
        message={pendingDelete ? `"${pendingDelete.name}" its extracted text and your learning records for it (scores and weak-topic data) will be permanently removed from this computer.` : ''}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
