import { useCallback, useState } from 'react'
import ConfirmDialog from './ConfirmDialog.jsx'

/**
 * Ask with a ConfirmDialog and get the answer back as a promise:
 *
 *   const [confirmDialog, confirm] = useConfirm()
 *   const answer = await confirm({ title, body, confirmLabel, tone, reason })
 *   if (answer === null) return            // cancelled
 *   // answer is '' or the reason text when `reason` was asked for, else true
 *
 * Render `confirmDialog` once anywhere in the screen.
 */
export function useConfirm() {
  const [pending, setPending] = useState(null)

  const confirm = useCallback((options) => new Promise(resolve => {
    setPending({ ...options, resolve })
  }), [])

  const dialog = pending ? (
    <ConfirmDialog
      title={pending.title}
      confirmLabel={pending.confirmLabel}
      tone={pending.tone}
      reason={pending.reason}
      onCancel={() => { pending.resolve(null); setPending(null) }}
      onConfirm={(reason) => { pending.resolve(pending.reason ? reason : true); setPending(null) }}
    >
      {typeof pending.body === 'string' ? <p>{pending.body}</p> : pending.body}
    </ConfirmDialog>
  ) : null

  return [dialog, confirm]
}
