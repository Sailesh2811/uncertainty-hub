import { photonStream, correlate } from '../../../lib/optics/coherence.js'

/**
 * Number formatting shared by the Optical Coherence figures (Oc*.jsx) and
 * CoherenceLab. A real minus sign, fixed digits, and '·' for no value.
 */
export function fmt(v, d = 2) {
  if (v == null || !Number.isFinite(v)) return '·'
  if (Math.abs(v) < 0.5 * 10 ** -d) return (0).toFixed(d)
  return `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`
}

/** The correlator run Fig. 5 draws: 10 µs of counting, seed 1. */
export const OC_HIST = { duration: 10000, rate: 0.4, tauC: 1, omega: 1, gamma: 1, dt: 0.02, seed: 1, tauMax: 6, bin: 0.25 }

export function histogramFor(source) {
  const times = photonStream(source, OC_HIST)
  return correlate(times, OC_HIST.duration, OC_HIST)
}
