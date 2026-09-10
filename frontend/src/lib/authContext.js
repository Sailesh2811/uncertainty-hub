import { createContext, useContext } from 'react'

/**
 * The verified user for the current route, published by RequireAuth.
 *
 * Distinct from `getUser()` in auth.js: that reads a localStorage mirror that
 * can outlive the session and exists only for a synchronous first paint. This
 * value has been confirmed against Supabase, so a guarded page can use it
 * without re-checking.
 */
export const AuthUserContext = createContext(null)

/** The signed-in user. Non-null inside a RequireAuth route, null outside one. */
export function useAuthUser() {
  return useContext(AuthUserContext)
}
