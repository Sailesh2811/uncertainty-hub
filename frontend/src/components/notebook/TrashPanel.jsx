// Recently deleted notes.
//
// The undo toast after a delete lasts eight seconds. The note itself lasts
// thirty days (see lib/notebook/trash.js), and this panel is the only way to
// reach it in between. That gap matters more than it looks: the note allowance
// is five notes on the free plan, so deleting one is routine housekeeping
// rather than a rare act, and the regret arrives long after the toast.
//
// Two rules it keeps:
//
//   - It never reports an empty trash when the request failed, the same line
//     HistoryPanel draws. "Nothing here" about a safety net is a sentence that
//     has to be true.
//   - Delete forever asks first and says what it means. It is the one action
//     in the notebook with no undo behind it at all.

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Trash2, X, RotateCcw, Loader2, TriangleAlert, Folder, CloudOff, Clock3,
} from 'lucide-react'
import { listTrash, restoreFromTrash, purgeFromTrash } from '../../lib/notebook/trash.js'
import { TOMBSTONE_RETENTION_DAYS } from '../../lib/notebook/retention.js'
import { useDialog } from '../../lib/useDialog.js'
import { useConfirm } from './ui/useConfirm.jsx'
import { toastError, toastSuccess, toast } from './ui/toast.js'
import QubitLoader from '../ui/QubitLoader'

function deletedWhen(ts) {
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

export default function TrashPanel({ onClose, onRestored }) {
  const [state, setState] = useState({ loading: true, notes: [], error: null, signedIn: true })
  const [busyId, setBusyId] = useState(null)
  const [confirm, confirmEl] = useConfirm()
  const panelRef = useRef(null)
  // Escape and a backdrop click belong to the topmost dialog. The delete
  // confirmation renders over this panel, and closing the panel out from under
  // it would unmount the confirmation with its promise still unresolved, so the
  // purge it was asking about would simply never happen or report anything.
  const confirmingRef = useRef(false)
  const handleClose = useCallback(() => {
    if (!confirmingRef.current) onClose()
  }, [onClose])
  useDialog(panelRef, { onClose: handleClose })

  const ask = useCallback(async (options) => {
    confirmingRef.current = true
    try {
      return await confirm(options)
    } finally {
      confirmingRef.current = false
    }
  }, [confirm])

  const load = useCallback(async () => {
    const { notes, error, signedIn } = await listTrash()
    setState({ loading: false, notes, error, signedIn })
  }, [])

  useEffect(() => {
    let cancelled = false
    listTrash().then(({ notes, error, signedIn }) => {
      if (!cancelled) setState({ loading: false, notes, error, signedIn })
    })
    return () => { cancelled = true }
  }, [])

  async function handleRestore(entry) {
    if (busyId) return
    setBusyId(entry.id)
    const { note, error, emptied } = await restoreFromTrash(entry)
    setBusyId(null)
    if (error) {
      toastError(`Could not restore that note, ${error}.`)
      return
    }
    // null with no error is the note allowance refusing, which has already
    // opened its own unlock card. Adding a toast on top would say the same
    // thing twice, in a weaker sentence.
    if (!note) return
    await load()
    onRestored?.(note)
    if (emptied) {
      // Metadata without a body. Say it plainly, or the blank page reads as a
      // restore that worked and a note the reader never wrote.
      toast(`"${note.title}" is back, but no copy of its text was kept, so the page is empty.`, {
        tone: 'error',
        duration: 10000,
      })
    } else {
      toastSuccess(`Restored "${note.title}"`)
    }
  }

  async function handlePurge(entry) {
    const ok = await ask({
      title: `Delete "${entry.title}" for good?`,
      message: 'This removes the note, its images and its history from the server. It cannot be undone.',
      confirmLabel: 'Delete for good',
      danger: true,
    })
    if (!ok) return
    setBusyId(entry.id)
    const done = await purgeFromTrash(entry.id)
    setBusyId(null)
    if (!done) {
      toastError('Could not delete that note. It is still in the trash.')
      return
    }
    await load()
    toastSuccess(`"${entry.title}" deleted for good`)
  }

  const { loading, notes, error, signedIn } = state

  return createPortal(
    <div className="nb-modal-backdrop" onClick={handleClose}>
      <div
        ref={panelRef}
        className="nb-modal nb-trash-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="nb-trash-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="nb-modal-head">
          <div>
            <h2 id="nb-trash-title"><Trash2 size={17} aria-hidden="true" /> Recently deleted</h2>
            <p className="nb-modal-sub">
              A deleted note is kept for {TOMBSTONE_RETENTION_DAYS} days and can be restored with its
              folder, tags and text. After that it is removed for good.
            </p>
          </div>
          <button type="button" onClick={handleClose} aria-label="Close recently deleted">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {loading && (
          <div className="nb-trash-empty">
            <QubitLoader size="sm" /> Looking for deleted notes…
          </div>
        )}

        {/* Signed out nothing was ever sent, so nothing is held. That is a
            different sentence from "you have deleted nothing". */}
        {!loading && !signedIn && (
          <div className="nb-trash-empty">
            <CloudOff size={16} aria-hidden="true" />
            <span>
              Deleted notes are kept on your account, so this needs you to be signed in. Without a
              session the undo on the delete notification is the only way back.
            </span>
          </div>
        )}

        {!loading && signedIn && error && (
          <div className="nb-trash-empty nb-trash-error" role="alert">
            <TriangleAlert size={16} aria-hidden="true" />
            <span>Couldn’t load deleted notes, {error}. Nothing has been lost; try again in a moment.</span>
          </div>
        )}

        {!loading && signedIn && !error && notes.length === 0 && (
          <div className="nb-trash-empty">Nothing deleted in the last {TOMBSTONE_RETENTION_DAYS} days.</div>
        )}

        {!loading && signedIn && !error && notes.length > 0 && (
          <ul className="nb-trash-list">
            {notes.map((entry) => (
              <li key={entry.id} className="nb-trash-item">
                <div className="nb-trash-item-main">
                  <strong className="nb-trash-item-title">{entry.title}</strong>
                  <span className="nb-trash-item-meta">
                    {entry.folder && <span><Folder size={11} aria-hidden="true" /> {entry.folder}</span>}
                    <span>deleted {deletedWhen(entry.deletedAt)}</span>
                    {/* The number is the whole reason to come here today
                        rather than next month. */}
                    <span className={entry.daysLeft <= 3 ? 'nb-trash-expiring' : undefined}>
                      <Clock3 size={11} aria-hidden="true" />
                      {entry.daysLeft} day{entry.daysLeft === 1 ? '' : 's'} left
                    </span>
                  </span>
                  {entry.tags?.length > 0 && (
                    <span className="nb-trash-item-tags">{entry.tags.map((t) => `#${t}`).join(' ')}</span>
                  )}
                </div>
                <div className="nb-trash-item-actions">
                  <button
                    type="button"
                    className="nb-trash-btn is-primary"
                    onClick={() => handleRestore(entry)}
                    disabled={busyId === entry.id}
                  >
                    {busyId === entry.id
                      ? <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                      : <RotateCcw size={14} aria-hidden="true" />}
                    Restore
                  </button>
                  <button
                    type="button"
                    className="nb-trash-btn nb-trash-danger"
                    onClick={() => handlePurge(entry)}
                    disabled={busyId === entry.id}
                  >
                    <Trash2 size={14} aria-hidden="true" /> Delete for good
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {confirmEl}
      </div>
    </div>,
    document.body,
  )
}
