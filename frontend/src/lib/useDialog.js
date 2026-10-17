import { useEffect } from 'react'

/**
 * The behaviour every modal surface needs, written once.
 *
 * On open: remember what had focus, move focus into the panel, and make the
 * app behind it inert, so Tab cannot wander onto the page underneath and a
 * screen reader does not read it. On Escape: call onClose. On close: lift the
 * inert and put focus back where it was.
 *
 * `inert` on #root is the whole focus trap. It works because dialogs are
 * portalled to <body>, outside #root; a panel rendered inside #root must pass
 * `inertRoot: false` or it would make itself inert too.
 */
export function useDialog(panelRef, { open = true, onClose, inertRoot = true } = {}) {
  useEffect(() => {
    if (!open) return undefined
    const opener = document.activeElement
    const root = inertRoot ? document.getElementById('root') : null
    if (root) root.inert = true

    const panel = panelRef.current
    const first = panel?.querySelector('[data-autofocus]') || panel
    first?.focus?.({ preventScroll: true })

    const onKey = (e) => {
      if (e.key === 'Escape' && onClose) {
        e.stopPropagation()
        onClose()
      }
    }
    document.addEventListener('keydown', onKey)

    return () => {
      document.removeEventListener('keydown', onKey)
      if (root) root.inert = false
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [open, onClose, inertRoot, panelRef])
}
