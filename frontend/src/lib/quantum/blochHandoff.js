import { useSyncExternalStore } from 'react'
import { blochToSandboxPath } from './blochCircuit.js'

/**
 * The Bloch sphere on the home page publishes the state it is aiming at, and a
 * redirector anywhere on the page reads it. A tiny external store rather than
 * lifted React state, so a drag (which updates the target on every pointer
 * move) re-renders the one link and not the page that holds the figure.
 */
let state = { theta: 1.0, phi: 2.55 }
const listeners = new Set()

export function publishBlochState(next) {
  if (next.theta === state.theta && next.phi === state.phi) return
  state = { theta: next.theta, phi: next.phi }
  listeners.forEach((l) => l())
}

function subscribe(l) {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** The /sandbox path that opens with the sphere's current state prepared. */
export function useBlochSandboxPath() {
  const s = useSyncExternalStore(subscribe, () => state)
  return blochToSandboxPath(s)
}
