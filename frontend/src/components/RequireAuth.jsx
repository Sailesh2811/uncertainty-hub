import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { checkSession, onAuthChange } from '../lib/auth.js'
import { AuthUserContext } from '../lib/authContext.js'

/**
 * Route guard for pages that require a verified session.
 *
 * Each protected page used to run its own checkSession-then-redirect, which
 * meant the page mounted, started fetching, and painted before the redirect
 * landed. Gating at the route means guarded content never renders signed-out,
 * and the check is written once instead of per page.
 *
 * The return path travels in the URL (`?next=`) rather than in router state,
 * because state does not survive a reload — and the Google round-trip is a
 * full page load.
 */
/** The fields a page can render; `signedInAt` is restamped on every event. */
const SAME_ACCOUNT_KEYS = ['id', 'name', 'email', 'initials', 'avatar', 'provider']

/**
 * Keep the previous object when the account has not changed. Supabase fires
 * an auth event on the initial session, on every token refresh and when the
 * tab regains focus, and each one builds a new user object; pages that load
 * their data in an effect keyed on the user re-fetched everything each time.
 */
function sameAccount(prev, next) {
  if (!prev || !next) return prev === next
  return SAME_ACCOUNT_KEYS.every(k => prev[k] === next[k])
}

export default function RequireAuth() {
  const location = useLocation()
  // undefined = still resolving; null = signed out; object = signed in.
  const [user, setUserState] = useState(undefined)
  const setUser = useCallback(u => setUserState(prev => (sameAccount(prev, u) ? prev : u)), [])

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
      // Unreachable or timed out is not a licence to show protected content;
      // the pages behind this guard need a token to fetch anything anyway.
      .then(u => { if (alive.current) setUser(u) })
      .catch(() => { if (alive.current) setUser(null) })

    // Keep watching: a token refresh failing, or a sign-out in another tab,
    // should eject the user from a guarded page rather than leave them on a
    // shell whose every request 401s.
    const subscription = onAuthChange(u => { if (alive.current) setUser(u) })
    return () => subscription?.unsubscribe()
  }, [setUser])

  if (user === undefined) {
    return (
      <div className="dash-loading" role="status" aria-busy="true">
        <Loader2 size={22} className="spin" aria-hidden="true" /> Checking your session.
      </div>
    )
  }

  if (!user) {
    const next = `${location.pathname}${location.search}`
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />
  }

  return (
    <AuthUserContext.Provider value={user}>
      <Outlet />
    </AuthUserContext.Provider>
  )
}
