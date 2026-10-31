/**
 * Formatting shared by the Quantum Memories figures (Qm...) and
 * QuantumMemoryLab. Plain JS, no JSX.
 */

import { num, sci } from './nlShared.js'

export { num, sci }

/** A time in seconds in the most readable unit, three significant figures. */
export function time(s) {
  if (!Number.isFinite(s)) return 'no limit'
  if (s < 1e-6) return `${sci(s * 1e9, 2)} ns`
  if (s < 1e-3) return `${sci(s * 1e6, 2)} µs`
  if (s < 1) return `${sci(s * 1e3, 2)} ms`
  return `${sci(s, 2)} s`
}

/** A delay in seconds, always in microseconds: "0.772 µs". */
export const micro = (s) => `${sci(s * 1e6, 2)} µs`

/** A share as a percentage with no decimals, "86 %". */
export const pct = (v) => `${Math.round(v * 100)} %`

/** A speed in m/s as km/s or m/s. */
export const speed = (v) => (v >= 1e3 ? `${sci(v / 1e3, 2)} km/s` : `${sci(v, 2)} m/s`)

/** Control Rabi frequencies the EIT figures and the lab offer, in MHz (times 2π). */
export const CONTROL_MHZ = [2, 5, 10]
