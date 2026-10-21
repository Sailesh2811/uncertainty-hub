import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useDialog } from '../../lib/useDialog.js'
import './ConfirmDialog.css'

/**
 * The admin portal's confirmation for anything that changes someone else's
 * account or content: suspend, restore, promote, demote, revoke, delete,
 * start, end, release. It replaces window.confirm / window.prompt, which
 * could not say the consequence with any structure, could not take a reason
 * in a labelled field, and could not be styled or read in dark mode.
 *
 *   <ConfirmDialog
 *     title="Suspend Ada Lovelace?"
 *     confirmLabel="Suspend account"
 *     tone="danger"
 *     reason={{ label: 'Reason (optional, seen only by administrators)' }}
 *     onConfirm={reason => ...}
 *     onCancel={...}
 *   >
 *     <p>They will be signed out on their next page load.</p>
 *   </ConfirmDialog>
 *
 * Focus starts on Cancel (or the reason field), Escape cancels, and focus
 * returns to the button that opened it (lib/useDialog.js).
 */
export default function ConfirmDialog({
  title, children, confirmLabel = 'Confirm', cancelLabel = 'Cancel', tone = 'primary', reason, onConfirm, onCancel,
}) {
  const panelRef = useRef(null)
  const [text, setText] = useState('')
  const id = useId()
  const cancelRef = useRef(onCancel)
  useEffect(() => { cancelRef.current = onCancel })
  const close = useCallback(() => cancelRef.current?.(), [])
  useDialog(panelRef, { onClose: close })

  function submit(event) {
    event.preventDefault()
    onConfirm(reason ? text.trim() : undefined)
  }

  return createPortal(
    <div className="admin-dialog-scrim" role="presentation" onClick={close}>
      <form
        ref={panelRef}
        className="admin-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-body`}
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
        onSubmit={submit}
      >
        <h2 className="admin-dialog-title" id={`${id}-title`}>{title}</h2>
        <div className="admin-dialog-body" id={`${id}-body`}>{children}</div>
        {reason && (
          <label className="admin-field admin-dialog-reason">
            <span>{reason.label}</span>
            <textarea
              className="admin-input"
              rows={3}
              maxLength={reason.maxLength || 500}
              value={text}
              onChange={e => setText(e.target.value)}
              data-autofocus
            />
          </label>
        )}
        <div className="admin-dialog-actions">
          <button type="button" className="admin-button admin-button--quiet" onClick={close} data-autofocus={reason ? undefined : true}>
            {cancelLabel}
          </button>
          <button type="submit" className={`admin-button${tone === 'danger' ? ' admin-button--danger' : ''}`}>
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  )
}
