// The QFT lab's periodic input: a comb of period r, run through the real circuit.
//
// The lab's basis mode reads every dial off a simulation of the H + controlled
// rotation + swap circuit. The periodic mode keeps that rule. A comb is an
// equal superposition of basis states r apart, and the transform is linear, so
// QFT of the comb is the sum of QFT|x⟩ over its teeth, divided by root M. Each
// QFT|x⟩ is one simulator run of the same circuit the basis mode draws, so the
// peaks on screen are the circuit's own output rather than a formula's.

import { runLocalSimulation } from '../../lib/quantum/lessonCircuit.js'
import { prepareBasisState, qftOps } from '../../lib/quantum/qft.js'

/** The teeth of a comb with period r starting at offset, below N. */
export function combTeeth(size, period, offset = 0) {
  const teeth = []
  for (let x = offset % period; x < size; x += period) teeth.push(x)
  return teeth
}

/**
 * QFT of the comb, as one {re, im} amplitude per outcome k = 0 .. N-1.
 * The register label is read as a binary integer, q_(n-1) leftmost, which is
 * the convention qft.js and the simulator share.
 */
export function periodicQft(n, period, offset = 0) {
  const size = 2 ** n
  const teeth = combTeeth(size, period, offset)
  const scale = 1 / Math.sqrt(teeth.length)
  const out = Array.from({ length: size }, () => ({ re: 0, im: 0 }))
  for (const x of teeth) {
    const circuit = [...prepareBasisState(x, n), ...qftOps(n)]
    const amps = runLocalSimulation(circuit, { shots: 1, minQubits: n })?.result?.amplitudes || {}
    for (const [label, a] of Object.entries(amps)) {
      const k = parseInt(label, 2)
      out[k].re += scale * a.real
      out[k].im += scale * a.imag
    }
  }
  return out
}

/** Outcome probabilities after the transform. */
export const periodicProbabilities = (n, period, offset = 0) =>
  periodicQft(n, period, offset).map((a) => a.re * a.re + a.im * a.im)

/** Where the peaks sit when r divides N, or null when it does not. */
export function expectedPeaks(size, period) {
  const spacing = size / period
  if (!Number.isInteger(spacing)) return null
  return Array.from({ length: period }, (_, m) => m * spacing)
}
