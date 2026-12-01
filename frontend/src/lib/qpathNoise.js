// The numbers behind Q-Path unit 5, noise and the real machine: a point
// that shrinks when left alone, counts that spill into the wrong bin, and a
// bit sent down a wire that flips.
//
// The shrinking is on the Bloch point of lib/qpathBloch.js: the sideways
// parts (x and y) fade with one clock, T2, and the height (z) relaxes
// toward the north pole, |0>, with another, T1. The Globe draws a point
// shorter than 1 inside the sphere.

import { dot } from './qpathBloch'
import { bitOfN, patternsN, probsN, qubitsOf } from './qpathMany'

/** The point after waiting `t` with forgetting times T1 and T2 (same units). */
export function shrink(p, t, T1, T2) {
  const sideways = T2 > 0 ? Math.exp(-t / T2) : 0
  const up = T1 > 0 ? Math.exp(-t / T1) : 0
  return [p[0] * sideways, p[1] * sideways, 1 + (p[2] - 1) * up]
}

/** How close a (possibly shrunk) point is to the pure point it should be: (1 + p . q) / 2. */
export function fidelityB(p, ideal) {
  return (1 + dot(p, ideal)) / 2
}

/** The length of a point: 1 for a pure state, less once it has forgotten. */
export function lengthOf(p) {
  return Math.hypot(p[0], p[1], p[2])
}

/**
 * Readout error on one qubit: a true 0 is read as 1 with chance e0, a true
 * 1 as 0 with chance e1. The read chance of 1 from a true chance p1.
 */
export function smearOne(p1, e0, e1) {
  return p1 * (1 - e1) + (1 - p1) * e0
}

/** The true chance of 1 from the read one, undoing smearOne. */
export function unsmearOne(pRead1, e0, e1) {
  const denom = 1 - e0 - e1
  if (denom <= 0) return pRead1
  return Math.max(0, Math.min(1, (pRead1 - e0) / denom))
}

/** Smear a whole pattern distribution: every qubit misread independently. */
export function smear(probs, e0, e1) {
  const n = Math.round(Math.log2(probs.length))
  const out = new Array(probs.length).fill(0)
  for (let truth = 0; truth < probs.length; truth++) {
    if (probs[truth] === 0) continue
    for (let read = 0; read < probs.length; read++) {
      let p = probs[truth]
      for (let q = 0; q < n; q++) {
        const t = bitOfN(truth, q, n)
        const r = bitOfN(read, q, n)
        if (t === 0) p *= r === 0 ? 1 - e0 : e0
        else p *= r === 1 ? 1 - e1 : e1
      }
      out[read] += p
    }
  }
  return out
}

/** Measure `shots` copies with readout error, keyed by pattern string. */
export function sampleWithReadout(state, shots, e0, e1, random = Math.random) {
  const n = qubitsOf(state)
  const read = smear(probsN(state), e0, e1)
  const names = patternsN(n)
  const counts = {}
  for (const p of names) counts[p] = 0
  for (let i = 0; i < shots; i++) {
    let r = random()
    let index = read.length - 1
    for (let k = 0; k < read.length; k++) {
      if (r < read[k]) {
        index = k
        break
      }
      r -= read[k]
    }
    counts[names[index]]++
  }
  return counts
}

/** Each bit down a wire flips with chance p. */
export function flipWire(bits, p, random = Math.random) {
  return bits.map((b) => (random() < p ? 1 - b : b))
}

/** A majority of three copies is wrong when two or three flip. */
export function majorityErrorRate(p) {
  return 3 * p * p * (1 - p) + p * p * p
}

/** Which of three copies disagrees with the other two, or null when all agree. */
export function oddOneOut(bits) {
  const ones = bits.reduce((s, b) => s + b, 0)
  if (ones === 0 || ones === 3) return null
  const minority = ones === 1 ? 1 : 0
  return bits.indexOf(minority)
}

/** The two parity lights of the three-copy code: do copies 0 and 1 agree, do 1 and 2. */
export function parityLights(bits) {
  return [bits[0] !== bits[1] ? 1 : 0, bits[1] !== bits[2] ? 1 : 0]
}

/** The copy the lights name: (1, 0) copy 0, (1, 1) copy 1, (0, 1) copy 2, (0, 0) none. */
export function copyFromLights(lights) {
  if (lights[0] === 1 && lights[1] === 0) return 0
  if (lights[0] === 1 && lights[1] === 1) return 1
  if (lights[0] === 0 && lights[1] === 1) return 2
  return null
}
