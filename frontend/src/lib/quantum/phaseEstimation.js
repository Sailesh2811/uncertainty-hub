// Quantum phase estimation as a circuit that actually runs.
//
// The lesson's simulation was `H H CNOT Z H M`, which contains no controlled-U,
// no eigenstate and no inverse QFT — qubit 1 sat in |+> untouched the whole
// time and the measured bit came from HZH = X on the counting qubit. This
// builds the real thing, so the distribution the lab draws is one the simulator
// produced rather than a formula typed alongside a circuit that disagrees.
//
// U is the phase gate P(2*pi*phi), whose eigenvector is |1> with eigenvalue
// e^{2 pi i phi}. That makes the eigenstate preparation a single X, and
// controlled-U^(2^j) a single controlled-phase of 2*pi*phi*2^j — so the whole
// circuit stays inside the client simulator's gate set.
//
// Register: counting qubits q0…q(n-1), eigenstate qubit qn.

import { inverseQftOps } from './qft.js'

/** The full circuit: prepare, kick back, invert the transform, measure. */
export function qpeOps(phi, n, { measure = true } = {}) {
  const eigen = n
  const ops = [{ gate: 'X', target: eigen, label: 'X' }]

  for (let q = 0; q < n; q += 1) ops.push({ gate: 'H', target: q, label: 'H' })

  // Counting qubit j controls U^(2^j). Doubling the exponent doubles the angle,
  // which is exactly what writes bit j of the phase into the register.
  for (let j = 0; j < n; j += 1) {
    ops.push({
      gate: 'CP',
      control: j,
      target: eigen,
      angle: 2 * Math.PI * phi * 2 ** j,
      label: `U^${2 ** j}`,
    })
  }

  ops.push(...inverseQftOps(n))

  if (measure) for (let q = 0; q < n; q += 1) ops.push({ gate: 'MEASURE', target: q })

  return ops
}

/**
 * Textbook distribution, kept for the ideal-vs-sampled comparison:
 *   P(k) = |(1/N) sum_j e^{2 pi i j (phi - k/N)}|^2
 * A single spike when phi is exactly k/N, spread otherwise.
 */
export function idealProbability(phi, k, n) {
  const N = 2 ** n
  const delta = phi - k / N
  const denominator = Math.sin(Math.PI * delta)
  if (Math.abs(denominator) < 1e-12) return 1
  return (Math.sin(Math.PI * N * delta) / (N * denominator)) ** 2
}

/** Best n-bit estimate of phi, and the error that rounding leaves behind. */
export function bestEstimate(phi, n) {
  const N = 2 ** n
  const k = Math.round(phi * N) % N
  return { k, value: k / N, error: Math.abs(k / N - phi) }
}
