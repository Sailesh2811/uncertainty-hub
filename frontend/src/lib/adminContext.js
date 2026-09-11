import { createContext, useContext } from 'react'

/**
 * The confirmed admin status for the current route, published by RequireAdmin.
 *
 * Separate from AuthUserContext because it answers a different question and is
 * resolved by a different check: that one says who is signed in, this one says
 * what they are allowed to do. Keeping them apart means a page outside the
 * portal cannot accidentally read a role that was never verified for it.
 *
 * Null outside a RequireAdmin route.
 */
export const AdminStatusContext = createContext(null)

/** The calling admin's status. Non-null inside the portal. */
export function useAdminStatus() {
  return useContext(AdminStatusContext)
}
