import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useDialog } from '../../lib/useDialog.js'

function storageKey(testId) {
  return `qcb:assessment-notes:${testId}`
}

function loadNotes(testId) {
  try {
    return localStorage.getItem(storageKey(testId)) || ''
  } catch {
    return ''
  }
}

/**
 * A scratchpad the student keeps while working through a test — writing the
 * definition or the derivation down is itself part of learning it, not just a
 * place to stash an answer. It is a slide-over rather than a permanent grid
 * column on purpose: a fourth column is what broke "fits the screen" here
 * before, and notes are useful occasionally, not on every question.
 *
 * Local to the browser (localStorage), like lib/quantum/persistence.js's
 * working draft — this is scratch work, not a graded artifact, so there is no
 * server round-trip and nothing is lost by keeping it device-local.
 *
 * Keyed by `testId` from the parent (QuestionRunner renders `key={testId}`),
 * so switching tests remounts this with a fresh initial read rather than
 * needing an effect to reload it.
 *
 * A real modal: portalled to <body>, focus moves into the textarea, the page
 * behind is inert, Escape closes, and focus returns to the Notes button
 * (lib/useDialog.js).
 */
export default function NotesPanel({ testId, open, onClose }) {
  const [text, setText] = useState(() => loadNotes(testId))

  useEffect(() => {
    try {
      localStorage.setItem(storageKey(testId), text)
    } catch {
      // Private browsing / full storage: the notes just stay in memory for
      // this session. Not worth surfacing an error for a scratchpad.
    }
  }, [testId, text])

  if (!open) return null
  return createPortal(<NotesDialog text={text} setText={setText} onClose={onClose} />, document.body)
}

function NotesDialog({ text, setText, onClose }) {
  const panelRef = useRef(null)
  // useDialog re-runs (and moves focus) when onClose changes identity, so
  // hand it a stable function that calls the latest one.
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })
  const stableClose = useCallback(() => closeRef.current?.(), [])
  useDialog(panelRef, { onClose: stableClose })

  return (
    <div
      className="qr-notes-overlay"
      role="presentation"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        ref={panelRef}
        className="qr-notes-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-notes-title"
        aria-describedby="qr-notes-sub"
        tabIndex={-1}
      >
        <div className="qr-notes-head">
          <h2 className="qr-notes-title" id="qr-notes-title">Your notes</h2>
          <button type="button" className="qr-notes-close" onClick={onClose} aria-label="Close notes">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <p className="qr-notes-sub" id="qr-notes-sub">
          Write the idea in your own words before you answer. Saved on this device only.
        </p>
        <label className="sr-only" htmlFor="qr-notes-text">Notes for this test</label>
        <textarea
          id="qr-notes-text"
          className="qr-notes-textarea"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="For example: amplitude versus probability, what collapse means, the Bell pair recipe."
          data-autofocus
        />
      </div>
    </div>
  )
}
