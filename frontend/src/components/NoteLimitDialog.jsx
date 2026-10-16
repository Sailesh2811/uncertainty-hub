// The unlock card for a notebook note past the plan's allowance (0017),
// as a popup over the notebook. Layout mounts it lazily when
// lib/notebook/noteAllowance.js announces the limit, so it costs nothing
// until someone reaches it. Buying a note slot raises the allowance by one
// and closes the popup; the reader then presses New note again.
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import Paywall from './Paywall.jsx'
import { getNoteAllowance } from '../lib/notebook/noteAllowance.js'
import './ReviewDialog.css'

export default function NoteLimitDialog({ onClose }) {
  const panel = useRef(null)
  const allowance = getNoteAllowance()

  useEffect(() => {
    const opener = document.activeElement
    panel.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [onClose])

  return createPortal(
    <div className="review-dialog-scrim" onClick={onClose}>
      <div
        ref={panel}
        className="review-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="note-limit-title"
        tabIndex={-1}
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
      >
        <header className="review-dialog-head">
          <h2 id="note-limit-title" className="review-dialog-title">Note limit reached</h2>
          <button type="button" className="review-dialog-close" onClick={onClose} aria-label="Close">
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <Paywall
          compact
          kind="note-slot"
          title={allowance ? `Your plan holds ${allowance} notes` : 'Your notebook is full'}
          itemLabel="one more note"
          onUnlocked={onClose}
        />
      </div>
    </div>,
    document.body,
  )
}
