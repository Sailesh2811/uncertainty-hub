// Client for sampler.worker.js.
//
// Owns one lazily-created worker for the whole app and hands back a promise per
// request. Two rules matter to callers:
//
//   - Only the newest request resolves. A user editing a circuit outruns the
//     sampler, and an older run landing after a newer one would show a chart
//     that does not match the circuit on screen.
//   - It always works. Where Worker is unavailable — a test runner, an old
//     browser, a blocked blob URL — it falls back to sampling inline, so the
//     panel never has to carry a "no worker" branch of its own.

import { sampleShots } from './simulator.js'

let worker = null
let nextId = 1
let latestId = 0
const pending = new Map()

function ensureWorker() {
  if (worker !== null) return worker
  if (typeof Worker === 'undefined') { worker = false; return worker }
  try {
    worker = new Worker(new URL('./sampler.worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = (event) => {
      const { id, run, error } = event.data || {}
      const entry = pending.get(id)
      if (!entry) return
      pending.delete(id)
      if (id !== latestId) return          // superseded while in flight
      if (error) entry.reject(new Error(error))
      else entry.resolve(run)
    }
    worker.onerror = () => {
      // A worker that failed to boot must not strand every future request.
      for (const [, entry] of pending) entry.reject(new Error('Sampler worker failed.'))
      pending.clear()
      worker = false
    }
  } catch {
    worker = false
  }
  return worker
}

/**
 * Sample `circuit` off the main thread. Resolves only if no newer request has
 * been made since; superseded requests never settle, which is what the caller
 * wants — there is nothing to render for a circuit that no longer exists.
 */
export function requestSample(circuit, shots, noise) {
  const id = nextId++
  latestId = id
  const w = ensureWorker()

  if (!w) {
    const run = sampleShots(circuit, shots, { noise })
    return id === latestId ? Promise.resolve(run) : new Promise(() => {})
  }

  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    w.postMessage({ id, circuit, shots, noise })
  })
}

/** True when sampling really is happening off the main thread. */
export const usingWorker = () => ensureWorker() !== false
