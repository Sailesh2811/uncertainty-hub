// "Notes for this project".
//
// The affordance: show what you've already written about this thing, and make
// starting a new note here cheaper than going to the notebook and rebuilding
// the context by hand.
//
// This used to serve lessons too. It no longer does — a lesson page is a read,
// and a panel inviting the reader to leave for a second surface sat between
// the knowledge check and the next lesson, which is the worst possible place
// to offer an exit. `kind` stays a prop because the read side is generic and
// notes attached to a lesson still exist; only the project seed is reachable.
//
// Renders for signed-out visitors too. Notes work without an account (they just
// stay in this browser), so gating this would remove a working feature from the
// people most likely to be reading a lesson for the first time.

import { useMemo } from 'react'
import { useEntitlements } from '../../lib/entitlements.js'
import { useSessionUser } from '../../lib/useSessionUser.js'
import { Link, useNavigate } from 'react-router-dom'
import { NotebookPen, Plus, FileText } from 'lucide-react'
import { createNote } from '../../lib/notebook/notebookStore.js'
import { notesAttachedTo, projectNoteSeed } from '../../lib/notebook/attachments.js'

function relativeTime(ts) {
  const diff = Date.now() - ts
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min}m ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}h ago`
  const day = Math.floor(hr / 24)
  if (day < 7) return `${day}d ago`
  return new Date(ts).toLocaleDateString()
}

/**
 * @param kind    'project' (lessons no longer mount this)
 * @param id      project slug
 * @param project project brief, for the project seed (title, summary, slug)
 * @param code    starter code to seed a runnable block with, if the lab has one
 */
export default function AttachedNotes({ kind, id, project, code, framework }) {
  const navigate = useNavigate()
  // Loads the plan's note allowance into the store (0017).
  useEntitlements(useSessionUser())

  // Plain derivation, no state: the store is localStorage, so there is nothing
  // to subscribe to. Creating a note navigates away, and coming back is a fresh
  // mount that re-reads — which is why an effect here would only have bought a
  // second render pass.
  const notes = useMemo(() => notesAttachedTo(kind, id), [kind, id])

  function handleCreate() {
    const seed = projectNoteSeed(project, { code, framework })
    const note = createNote(seed)
    if (note) navigate(`/notebook/${note.id}`)
  }

  return (
    <section className="nb-attached" aria-label={`Notes for this ${kind}`}>
      <div className="nb-attached-head">
        <h2 className="nb-attached-title">
          <NotebookPen size={16} aria-hidden="true" />
          Your notes on this {kind}
        </h2>
        <button className="nb-attached-new" onClick={handleCreate}>
          <Plus size={15} /> New note
        </button>
      </div>

      {notes.length === 0 ? (
        <p className="nb-attached-empty">
          Nothing yet. A new note starts with this {kind}’s title, a link back, and a few prompts
          {kind === 'project' && code ? ', plus the starter code ready to run' : ''}.
        </p>
      ) : (
        <ul className="nb-attached-list">
          {notes.map((note) => (
            <li key={note.id}>
              <Link to={`/notebook/${note.id}`} className="nb-attached-item">
                <FileText size={14} aria-hidden="true" />
                <span className="nb-attached-item-title">{note.title || 'Untitled note'}</span>
                <span className="nb-attached-item-meta">{relativeTime(note.updatedAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
