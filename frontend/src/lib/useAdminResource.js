import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Fetch once, expose {data, error, loading, reload}.
 *
 * IT DOES NOT FALL BACK. lib/progress.js swallows a sync failure and reads
 * localStorage, because a reader must not lose their lesson over it. Nothing
 * on these screens has a local copy to fall back to, and an operator deciding
 * something on a number needs to know when the number did not arrive — a
 * silent zero is the one answer that is worse than an error.
 */
export function useAdminResource(loader, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true })

  // The newest request wins. Typing in the users search box fires one fetch
  // per keystroke-debounce, and a slow early one landing after a fast later
  // one would paint results for a query the box no longer contains.
  const generation = useRef(0)

  const run = useCallback(() => {
    const mine = ++generation.current
    setState(prev => ({ ...prev, loading: true, error: null }))
    Promise.resolve()
      .then(loader)
      .then(data => {
        if (generation.current === mine) setState({ data, error: null, loading: false })
      })
      .catch(err => {
        if (generation.current === mine) {
          setState({ data: null, error: err?.message || 'Something went wrong.', loading: false })
        }
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    run()
    // Captured, because the cleanup runs after the render that replaced this
    // effect and lint cannot know a ref object is stable. Bumping the counter
    // on the way out is what retires an in-flight request whose screen has
    // already gone.
    const counter = generation
    return () => { counter.current++ }
  }, [run])

  return { ...state, reload: run }
}
