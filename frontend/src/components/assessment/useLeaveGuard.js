import { useEffect, useRef } from 'react'

/**
 * Ask before leaving a page that holds unsubmitted work.
 *
 * Two exits are covered: closing or reloading the tab (`beforeunload`, where
 * the browser shows its own wording) and clicking an in-app link (a capture
 * listener on the document that runs before React Router's own click
 * handler, so a cancelled confirm stops the navigation outright).
 *
 * Not covered: the browser's Back button inside the app. Blocking that needs
 * react-router's `useBlocker`, which only works under a data router, and the
 * app mounts a plain <BrowserRouter>. Callers therefore also keep their work
 * in sessionStorage, so going Back and returning restores it.
 *
 * `onLeave` runs when the reader confirms (or when the tab is hidden for
 * unload), so a caller can flush a pending save on the way out.
 */
export function useLeaveGuard(active, message, onLeave) {
  const state = useRef({ active, message, onLeave })
  useEffect(() => {
    state.current = { active, message, onLeave }
  })

  useEffect(() => {
    function onBeforeUnload(event) {
      if (!state.current.active) return
      state.current.onLeave?.()
      event.preventDefault()
      event.returnValue = ''
    }

    function onClick(event) {
      if (!state.current.active) return
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return
      let url
      try {
        url = new URL(anchor.href, window.location.href)
      } catch {
        return
      }
      const here = window.location
      if (url.origin === here.origin && url.pathname === here.pathname && url.search === here.search) return
      // A native confirm on purpose: a leave guard must block synchronously,
      // before the router's own click handler runs.
      if (window.confirm(state.current.message)) {
        state.current.onLeave?.()
        return
      }
      event.preventDefault()
      event.stopPropagation()
    }

    window.addEventListener('beforeunload', onBeforeUnload)
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      document.removeEventListener('click', onClick, true)
    }
  }, [])
}
