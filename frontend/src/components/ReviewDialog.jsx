// Today's review as a popup over whatever page the reader is on.
//
// Mounted lazily by Layout the first time openReview() is called, so the
// Daily Five and its maths renderer stay out of the eager payload. The panel
// is DailyFive ungated: it loads the queue, says when nothing is due, and
// shows its own finished state, so this file is only the frame around it.
// Escape and the scrim close it, focus moves into it on open and back to
// whatever opened it on close, and the panel opts out of Lenis so a long
// question scrolls inside the popup instead of moving the page behind it.
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import DailyFive from './DailyFive'
import { closeReview } from '../lib/reviewDialog.js'
import './ReviewDialog.css'

export default function ReviewDialog() {
  const panel = useRef(null)

  useEffect(() => {
    const opener = document.activeElement
    panel.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape') closeReview() }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [])

  return createPortal(
    <div className="review-dialog-scrim" onClick={closeReview}>
      <div
        ref={panel}
        className="review-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-dialog-title"
        tabIndex={-1}
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
      >
        <header className="review-dialog-head">
          <h2 id="review-dialog-title" className="review-dialog-title">Today's review</h2>
          <button type="button" className="review-dialog-close" onClick={closeReview} aria-label="Close review">
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <DailyFive />
      </div>
    </div>,
    document.body,
  )
}
