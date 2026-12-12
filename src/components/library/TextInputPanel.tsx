import Button from '../common/Button'

interface Props {
  title: string
  body: string
  onTitleChange: (v: string) => void
  onBodyChange: (v: string) => void
  onSave: () => void
  saving: boolean
}

export default function TextInputPanel({ title, body, onTitleChange, onBodyChange, onSave, saving }: Props) {
  const words = body.trim() ? body.trim().split(/\s+/).length : 0
  return (
    <div className="rounded-2xl border border-line bg-white p-6">
      <label htmlFor="text-title" className="text-sm font-medium text-ink">Title</label>
      <input
        id="text-title"
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        placeholder="For example: Chapter 3 notes"
        className="mt-1.5 w-full rounded-xl border border-line px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand-600"
      />
      <label htmlFor="text-body" className="mt-4 block text-sm font-medium text-ink">Study text</label>
      <textarea
        id="text-body"
        value={body}
        onChange={(e) => onBodyChange(e.target.value)}
        rows={7}
        placeholder="Paste your notes or study material here"
        className="mt-1.5 w-full resize-y rounded-xl border border-line px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand-600"
      />
      <div className="mt-4 flex items-center justify-between">
        <p className="text-xs text-muted">{words.toLocaleString()} words</p>
        <Button onClick={onSave} disabled={saving || !title.trim() || !body.trim()}>{saving ? 'Saving…' : 'Save to library'}</Button>
      </div>
    </div>
  )
}
