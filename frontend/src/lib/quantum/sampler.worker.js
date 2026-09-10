// Shot sampling, off the main thread.
//
// A noisy or conditional circuit is re-simulated once per shot, and the panel
// re-samples on every edit — so at the top of the work budget the composer was
// dropping frames while the user was still typing. Nothing here touches the
// DOM, so the whole sampler moves across unchanged.

import { sampleShots } from './simulator.js'

self.onmessage = (event) => {
  const { id, circuit, shots, noise } = event.data || {}
  try {
    // Every field of the result is structured-cloneable: counts and exact are
    // plain maps, reducedStates and amplitudes plain objects.
    self.postMessage({ id, run: sampleShots(circuit, shots, { noise }) })
  } catch (error) {
    self.postMessage({ id, error: error?.message || 'Sampling failed.' })
  }
}
