// A one-time note on /learn for readers who had an account before the
// courses were reorganised (2026-10-31). The rest of the app never names the
// source curriculum; this popup is the one place it is mentioned, and only to
// the people who saw the old layout. A new account never sees it.
//
// Shown once per account per browser: dismissal is a localStorage key keyed
// by uid, wrapped because storage can throw. A missing `createdAt` (a mirror
// written before the field existed, corrected by the next session check)
// shows nothing rather than guessing.
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useDialog } from '../lib/useDialog.js'
import './ReviewDialog.css'

/** Accounts created before this instant are "existing users". */
const NOTICE_CUTOFF = Date.parse('2026-11-01T00:00:00Z')
const KEY = 'qcb-curriculum-notice-v1'

const seenKey = (uid) => `${KEY}:${uid}`

function alreadySeen(uid) {
  try { return localStorage.getItem(seenKey(uid)) === '1' } catch { return true }
}

function markSeen(uid) {
  try { localStorage.setItem(seenKey(uid), '1') } catch { /* private window: shown again next time */ }
}

/** Whether this account should see the notice: existing, and not yet dismissed. */
function shouldShowNotice(user) {
  if (!user?.id || !user.createdAt) return false
  const created = Date.parse(user.createdAt)
  if (!Number.isFinite(created) || created >= NOTICE_CUTOFF) return false
  return !alreadySeen(user.id)
}

export default function CurriculumNotice({ user }) {
  const [open, setOpen] = useState(false)
  const panel = useRef(null)

  useEffect(() => {
    setOpen(shouldShowNotice(user))
  }, [user])

  const close = useCallback(() => {
    if (user?.id) markSeen(user.id)
    setOpen(false)
  }, [user])

  useDialog(panel, { open, onClose: close })

  if (!open) return null

  return createPortal(
    <div className="review-dialog-scrim" onClick={close}>
      <div
        ref={panel}
        className="review-dialog curriculum-notice"
        role="dialog"
        aria-modal="true"
        aria-labelledby="curriculum-notice-title"
        tabIndex={-1}
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
      >
        <header className="review-dialog-head">
          <h2 id="curriculum-notice-title" className="review-dialog-title">The courses have a new shape</h2>
          <button type="button" className="review-dialog-close" onClick={close} aria-label="Close">
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="curriculum-notice-body">
          <p>
            We have rebuilt the courses to follow the AICTE curriculum for Quantum
            Technologies, so the platform now covers the whole field: the mathematics,
            quantum mechanics, sensing, materials, computing and communication.
          </p>
          <p>
            Your progress is kept. We are still refining the lessons, so expect
            improvements to the content over the coming weeks.
          </p>
          <button type="button" className="btn-primary" onClick={close} data-autofocus>
            Got it
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
