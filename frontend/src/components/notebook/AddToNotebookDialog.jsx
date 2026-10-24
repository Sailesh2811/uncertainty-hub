// "Add to notebook": pick a note, or start one, and append a result to it.
// Loaded lazily by AddToNotebookButton, so the Sandbox and the Compiler pay
// nothing for it until someone asks. The blocks are built when the reader
// confirms, not when the dialog opens, so what lands is what is on screen then.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { X, Plus, FileText, Check, Loader2 } from 'lucide-react'
import { useDialog } from '../../lib/useDialog.js'
import { listNotes, syncWithRemote, pushRecentNote } from '../../lib/notebook/notebookStore.js'
import { appendBlocks } from '../../lib/notebook/appendToNote.js'
import '../ReviewDialog.css'
import './AddToNotebook.css'

const SHOWN = 8

export default function AddToNotebookDialog({ onClose, getBlocks, defaultTitle, what }) {
  const panel = useRef(null)
  useDialog(panel, { onClose })
  const [notes, setNotes] = useState(() => listNotes())
  const [syncing, setSyncing] = useState(true)
  const [query, setQuery] = useState('')
  const [title, setTitle] = useState(defaultTitle || 'Workbench results')
  const [result, setResult] = useState(null) // { note } | { error }

  // Notes made on another device reach this browser on sync; without it the
  // list would show only what this browser happened to have.
  useEffect(() => {
    let cancelled = false
    syncWithRemote()
      .catch(() => {})
      .finally(() => {
        if (cancelled) return
        setNotes(listNotes())
        setSyncing(false)
      })
    return () => { cancelled = true }
  }, [])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q ? notes.filter((n) => (n.title || '').toLowerCase().includes(q)) : notes
    return list.slice(0, SHOWN)
  }, [notes, query])

  const [busy, setBusy] = useState(false)

  // getBlocks may be async: the pages load the block builders on demand so
  // the notebook store is not in their chunks until someone clicks.
  async function add(noteId) {
    if (busy) return
    setBusy(true)
    let blocks
    try {
      blocks = await getBlocks()
    } catch {
      setBusy(false)
      setResult({ error: 'This result could not be turned into notebook blocks. Try again.' })
      return
    }
    setBusy(false)
    const res = appendBlocks(noteId, blocks, { title: title.trim() || 'Workbench results' })
    if (res.limit) {
      // The notebook's own limit card takes over from here.
      onClose()
      return
    }
    if (res.missing) { setResult({ error: 'That note is no longer there. It may have been deleted on another device.' }); return }
    if (res.failed) { setResult({ error: 'The note could not be saved. Your browser storage may be full.' }); return }
    pushRecentNote(res.note.id)
    setResult({ note: res.note })
  }

  return createPortal(
    <div className="review-dialog-scrim" onClick={onClose}>
      <div
        ref={panel}
        className="review-dialog atn-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="atn-title"
        tabIndex={-1}
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
      >
        <header className="review-dialog-head">
          <h2 id="atn-title" className="review-dialog-title">Add to notebook</h2>
          <button type="button" className="review-dialog-close" onClick={onClose} aria-label="Close">
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {result?.note ? (
          <div className="atn-done" role="status">
            <p><Check size={16} aria-hidden="true" /> Added {what} to <strong>{result.note.title || 'Untitled note'}</strong>.</p>
            <div className="atn-actions">
              <Link className="btn-primary btn-sm" to={`/notebook/${result.note.id}`} onClick={onClose}>Open the note</Link>
              <button type="button" className="btn-secondary btn-sm" onClick={onClose} data-autofocus>Done</button>
            </div>
          </div>
        ) : (
          <div className="atn-body">
            <p className="atn-lead">Adds {what} to the end of a note, as blocks you can edit there.</p>

            <form className="atn-new" onSubmit={(e) => { e.preventDefault(); add(null) }}>
              <label htmlFor="atn-new-title" className="atn-label">A new note</label>
              <div className="atn-row">
                <input
                  id="atn-new-title"
                  className="atn-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={120}
                  data-autofocus
                />
                <button type="submit" className="btn-primary btn-sm" disabled={busy}><Plus size={14} aria-hidden="true" /> Create</button>
              </div>
            </form>

            <div className="atn-existing">
              <label htmlFor="atn-search" className="atn-label">Or an existing note</label>
              <input
                id="atn-search"
                className="atn-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a note by title"
              />
              {syncing && notes.length === 0 && (
                <p className="atn-empty" role="status"><Loader2 size={14} className="animate-spin" aria-hidden="true" /> Loading your notes.</p>
              )}
              {!syncing && shown.length === 0 && (
                <p className="atn-empty">{query ? 'No note has that in its title.' : 'No notes yet. Create one above.'}</p>
              )}
              {shown.length > 0 && (
                <ul className="atn-list" aria-label="Your notes">
                  {shown.map((n) => (
                    <li key={n.id}>
                      <button type="button" className="atn-note" onClick={() => add(n.id)} disabled={busy}>
                        <FileText size={14} aria-hidden="true" />
                        <span className="atn-note-title">{n.title || 'Untitled note'}</span>
                        {n.folder && <span className="atn-note-folder">{n.folder}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {result?.error && <p className="atn-error" role="alert">{result.error}</p>}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
