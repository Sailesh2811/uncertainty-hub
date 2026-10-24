// A circuit's outcome distribution, read the way the Sandbox reads it.
//
// Exact probabilities when every measurement is at the end (or there is
// none), since repeated runs then report exactly the pre-measurement
// distribution. Sampled counts once an outcome can change what runs next,
// because then no single statevector describes the register (see
// needsTrajectorySampling). Used wherever a circuit's result leaves the
// Sandbox: a notebook circuit block's Simulate, and "Add to notebook".

import { simulate, sampleShots, needsTrajectorySampling } from './simulator.js'

export const OUTCOME_SHOTS = 1024

/**
 * { kind: 'probs', probs } or { kind: 'counts', counts, shots }.
 */
export function circuitOutcomes(circuit, { shots = OUTCOME_SHOTS } = {}) {
  if (needsTrajectorySampling(circuit)) {
    const run = sampleShots(circuit, shots)
    return { kind: 'counts', counts: run.counts, shots: run.shots }
  }
  const { probs } = simulate(circuit, { ignoreMeasurement: true })
  return { kind: 'probs', probs }
}
