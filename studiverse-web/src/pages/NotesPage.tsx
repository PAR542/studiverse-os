import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { FileText, Sparkles, Trash2, Upload } from 'lucide-react'
import { analyzeNotesWithOllama } from '../lib/ollama'
import {
  deleteSavedNote,
  isSupabaseConfigured,
  listSavedNotes,
  saveNoteUpload,
  type SavedNoteUpload,
} from '../lib/supabase'

type NoteFile = {
  id?: string
  name: string
  size: number
  content?: string
}

export function NotesPage() {
  const [files, setFiles] = useState<NoteFile[]>([])
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [message, setMessage] = useState('Ready to organize your learning materials.')
  const [analysis, setAnalysis] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    async function loadSavedNotes() {
      if (!isSupabaseConfigured) {
        return
      }

      try {
        const saved = await listSavedNotes()
        setFiles(
          saved.map((note: SavedNoteUpload) => ({
            id: note.id,
            name: note.name,
            size: note.size,
            content: note.content,
          })),
        )
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Could not load saved notes.')
      }
    }

    void loadSavedNotes()
  }, [])

  const totalSize = useMemo(
    () => files.reduce((sum, file) => sum + file.size, 0),
    [files],
  )

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedFile) {
      setMessage('Pick a file first.')
      return
    }

    try {
      const content = await selectedFile.text()

      if (isSupabaseConfigured) {
        const saved = await saveNoteUpload(selectedFile.name, selectedFile.size, content)
        setFiles((prev) => [
          {
            id: saved.id,
            name: saved.name,
            size: saved.size,
            content: saved.content,
          },
          ...prev,
        ])
        setMessage('File uploaded and saved to Supabase.')
      } else {
        setFiles((prev) => [...prev, { name: selectedFile.name, size: selectedFile.size, content }])
        setMessage('File added locally. Configure Supabase to persist it.')
      }

      setSelectedFile(null)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Failed to save file.')
    }
  }

  async function removeFile(fileToRemove: NoteFile) {
    try {
      if (isSupabaseConfigured && fileToRemove.id) {
        await deleteSavedNote(fileToRemove.id)
      }
      setFiles((prev) => prev.filter((file) => file.id !== fileToRemove.id || file.name !== fileToRemove.name))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Failed to remove file.')
    }
  }

  async function runAiBifurcation() {
    if (!files.length) {
      setMessage('Add at least one file before running AI analysis.')
      return
    }

    setLoading(true)
    setAnalysis('')
    setMessage('Analyzing notes with phi3...')

    try {
      const joined = files.map((file) => file.content?.trim() || file.name).join('\n\n')
      const data = await analyzeNotesWithOllama(joined)
      setAnalysis(`${data.response}\n\nModel used: ${data.model}`)
      setMessage('Analysis complete.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'AI analysis failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="page">
      <section className="page-head">
        <p className="page-kicker">Notes Workspace</p>
        <h2 className="page-title">Curate your notes with elegance.</h2>
        <p className="page-subtitle">Upload, organize, and use AI to split content into meaningful clusters.</p>
      </section>

      <section className="panel-grid">
        <form className="card span-5 stack" onSubmit={handleUpload}>
          <label className="page-kicker" style={{ marginBottom: -2 }}>Upload note file</label>
          <input
            className="field"
            type="file"
            onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
          />

          <div className="row">
            <button type="submit" className="btn btn-primary">
              <Upload size={15} />
              Add File
            </button>
            <button type="button" className="btn" onClick={() => void runAiBifurcation()} disabled={loading}>
              <Sparkles size={15} />
              {loading ? 'Analyzing...' : 'AI Bifurcate'}
            </button>
          </div>

          <p className="muted" style={{ margin: 0 }}>{message}</p>
        </form>

        <article className="card span-7">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0 }}>File Collection</h3>
            <span className="chip">{files.length} files</span>
          </div>
          <p className="muted" style={{ marginTop: 8 }}>
            Total size: {Math.round(totalSize / 1024)} KB
          </p>

          <div className="stack" style={{ marginTop: 12 }}>
            {!files.length ? (
              <div className="card">
                <p className="muted" style={{ margin: 0 }}>No files yet. Upload your first note file.</p>
              </div>
            ) : (
              files.map((file) => (
                <div key={file.name} className="card row" style={{ justifyContent: 'space-between' }}>
                  <div className="row">
                    <FileText size={15} />
                    <div>
                      <p style={{ margin: 0 }}>{file.name}</p>
                      <p className="muted" style={{ margin: '4px 0 0', fontSize: 12 }}>
                        {Math.max(1, Math.round(file.size / 1024))} KB
                      </p>
                    </div>
                  </div>
                  <button type="button" className="btn btn-danger" onClick={() => void removeFile(file)}>
                    <Trash2 size={14} />
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="card card-strong span-12">
          <h3 style={{ marginTop: 0 }}>AI Categorization Output</h3>
          <p className="muted" style={{ marginTop: 0 }}>Result from phi3 note bifurcation endpoint.</p>
          <div className="terminal">{analysis || 'No AI analysis yet.'}</div>
        </article>
      </section>
    </main>
  )
}
