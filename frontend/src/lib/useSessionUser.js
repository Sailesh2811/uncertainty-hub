import { useEffect, useRef, useState } from 'react'
import { getUser, checkSession, onAuthChange } from './auth.js'

/**
 * The signed-in user, for surfaces that render either way.
 *
 * Starts from the localStorage mirror so the first paint is content rather
 * than a spinner, then corrects it against Supabase and keeps listening. The
 * mirror on its own is not enough: nothing clears it when a session dies in
 * another tab or a token refresh fails, so a page reading `getUser()` directly
 * can show signed-in chrome over a dead session until a request 401s.
 *
 * Use RequireAuth instead when a page has no meaningful signed-out state.
 */
export function useSessionUser() {
  const [user, setUser] = useState(getUser)

  const alive = useRef(true)
  useEffect(() => {
    // Re-arm on every mount. StrictMode runs an extra mount/unmount cycle
    // in development, so a ref that is only ever cleared stays false for
    // the real mount — silently swallowing every guarded state update.
    alive.current = true
    return () => { alive.current = false }
  }, [])

  useEffect(() => {
    checkSession()
      .then(u => { if (alive.current) setUser(u) })
      // Unreachable or timed out. Keep the cached value: signing someone out
      // of the interface over a flaky connection is the worse failure, and
      // every real request still carries a token the server validates.
      .catch(() => {})

    const subscription = onAuthChange(u => { if (alive.current) setUser(u) })
    return () => subscription?.unsubscribe()
  }, [])

  return user
}
