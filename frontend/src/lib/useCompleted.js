import { useEffect, useState } from 'react'
import { getCompletedLessons, getProgressDB } from './progress.js'

/**
 * The set of completed lesson ids, from the one source that is true for the
 * reader in front of us.
 *
 * Signed in, that is the server, and until it answers the value is `null`:
 * the caller draws a placeholder. It used to start from the localStorage
 * mirror and then swap, so /learn opened on "22 of 31 complete" and settled
 * on "1 of 31" a second later, two answers to one question on one screen.
 * Signed out, the device's own record is the only source, so it is used at
 * once.
 */
export function useCompleted(userId) {
  const [state, setState] = useState(() => ({
    forUser: userId ?? null,
    completed: userId ? null : getCompletedLessons(),
  }))

  useEffect(() => {
    let alive = true
    if (userId) {
      getProgressDB().then((set) => { if (alive) setState({ forUser: userId, completed: set }) })
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState({ forUser: null, completed: getCompletedLessons() })
    }
    return () => { alive = false }
  }, [userId])

  // A value resolved for a different account is not this account's value.
  return state.forUser === (userId ?? null) ? state.completed : null
}
