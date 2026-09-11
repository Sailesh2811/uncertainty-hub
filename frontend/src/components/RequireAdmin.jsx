import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { getAccountStatus } from '../lib/auth.js'
import { AdminStatusContext } from '../lib/adminContext.js'

// Lazy, and not merely for weight. App.jsx code-splits NotFound too, and a
// static import here would defeat that split — rollup cannot move a module
// into its own chunk while something in the eager graph still imports it, so
// the 404 page would ride along in whatever chunk this guard lands in.
const NotFound = lazy(() => import('../pages/NotFound.jsx'))

/**
 * Route guard for the admin portal. Sits inside RequireAuth, so by the time
 * this mounts there is a verified session and the only question left is the
 * role.
 *
 * A NON-ADMIN GETS THE 404 PAGE, NOT A REDIRECT. Bouncing them to the
 * dashboard, or showing "you are not an administrator", confirms that /admin
 * is a real address with something behind it — which is a small thing to hand
 * someone who typed it to see what happened. This is about not advertising the
 * portal and nothing more: the actual protection is `public.is_admin()` in
 * migration 0008 and `require_admin` in the API, both of which would refuse
 * the requests these screens make even if this component were deleted.
 *
 * A failed status check is treated as "not an admin" for the same reason
 * RequireAuth treats an unreachable session check as signed out: we cannot
 * confirm the claim, so we must not act on it. The screens behind here would
 * 403 anyway.
 */
export default function RequireAdmin() {
  // undefined = still resolving; null = not an admin; object = an admin.
  const [status, setStatus] = useState(undefined)

  const alive = useRef(true)
  useEffect(() => {
    // Re-armed on every mount: StrictMode's extra development mount/unmount
    // cycle would otherwise leave this false for the real mount and swallow
    // the result. Same reasoning as RequireAuth.
    alive.current = true
    return () => { alive.current = false }
  }, [])

  useEffect(() => {
    getAccountStatus()
      .then(result => { if (alive.current) setStatus(result?.isAdmin ? result : null) })
      .catch(() => { if (alive.current) setStatus(null) })
  }, [])

  if (status === undefined) {
    return (
      <div className="admin-boot" aria-busy="true">
        <Loader2 size={22} className="spin" aria-hidden="true" />
        <span>Checking your permissions…</span>
      </div>
    )
  }

  // No fallback: this is the moment a non-admin is told the address does not
  // exist, and a spinner before it would be a hint that something was there.
  if (!status) return <Suspense fallback={null}><NotFound /></Suspense>

  return (
    <AdminStatusContext.Provider value={status}>
      <Outlet />
    </AdminStatusContext.Provider>
  )
}
