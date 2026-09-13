import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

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

  // Escape closes it, same as any overlay — the mobile sidebar this borrows
  // its z-index tier from only closes on a backdrop click, but a text-entry
  // panel is exactly where a keyboard user expects Escape to work.
  useEffect(() => {
    if (!open) return undefined
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="qr-notes-overlay"
      role="presentation"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="qr-notes-panel" role="dialog" aria-modal="true" aria-label="Your notes">
        <div className="qr-notes-head">
          <h2 className="qr-notes-title">Your notes</h2>
          <button type="button" className="qr-notes-close" onClick={onClose} aria-label="Close notes">
            <X size={16} />
          </button>
        </div>
        <p className="qr-notes-sub">
          Write the idea in your own words before you answer. Saved on this device only.
        </p>
        <textarea
          className="qr-notes-textarea"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="e.g. amplitude vs probability, what collapse means, the Bell-pair recipe…"
          autoFocus
        />
      </div>
    </div>
  )
}
