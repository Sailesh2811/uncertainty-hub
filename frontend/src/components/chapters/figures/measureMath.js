/**
 * The measurement arithmetic chapter 4's figures share.
 *
 * Chapter 2 put its 2x2 gate algebra in gateMath.js for one reason: nine
 * figures that each did their own multiplication would eventually disagree
 * with each other about what H|1> is. The same argument applies here and the
 * stakes are higher, because chapter 4's whole subject is a rule (the Born
 * rule) applied in several different bases, and two figures that computed an
 * overlap differently would be teaching two different physics.
 *
 * So this module owns exactly three ideas, and every figure reads them from
 * here: what a basis is, what the Born rule says about one, and what is left
 * of the state afterwards.
 *
 * Complex numbers are gateMath's plain {re, im} objects. Nothing here needs a
 * representation of its own.
 */

import { c, cmul, cadd, abs2, cabs } from './gateMath.js'

const R2 = Math.SQRT1_2

/** The complex conjugate, which is the only thing a bra does to a ket. */
const conj = (z) => ({ re: z.re, im: -z.im })

/** <phi|psi>, the amplitude for answering `phi` when asked in phi's basis. */
export function ip(phi, psi) {
  return cadd(cmul(conj(phi[0]), psi[0]), cmul(conj(phi[1]), psi[1]))
}

/**
 * The Born rule in the form this chapter actually teaches.
 *
 * Chapter 1 wrote it as |alpha|^2, which is correct and is a special case:
 * alpha is <0|psi>, so |alpha|^2 is this function with phi = |0>. Writing it
 * as an overlap is what makes the basis visible, and the basis is the whole
 * subject here.
 */
export const born = (phi, psi) => abs2(ip(phi, psi))

/**
 * A measurement axis in the x-z plane of the Bloch sphere, as its two answers.
 *
 * theta is measured from the z axis, so theta = 0 is the usual 0-or-1 question
 * and theta = 90 degrees is the +-or-- question. Every angle between them is a
 * legal measurement that real hardware can perform, which is the point of
 * part 04: the two named bases are not two options, they are two settings of
 * one dial.
 */
export function axisBasis(theta) {
  const co = Math.cos(theta / 2)
  const si = Math.sin(theta / 2)
  return [
    [c(co), c(si)],
    [c(si), c(-co)],
  ]
}

/** The three bases hardware and textbooks both name. */
export const BASES = {
  z: {
    id: 'z',
    label: 'Z',
    question: 'Is it 0 or 1?',
    outcomes: ['0', '1'],
    vectors: [[c(1), c(0)], [c(0), c(1)]],
    // Readout is always in Z, so the Z question needs no rotation at all.
    pre: [],
    preLabel: 'nothing',
  },
  x: {
    id: 'x',
    label: 'X',
    question: 'Is it + or −?',
    outcomes: ['+', '−'],
    vectors: [[c(R2), c(R2)], [c(R2), c(-R2)]],
    pre: ['H'],
    preLabel: 'H',
  },
  y: {
    id: 'y',
    label: 'Y',
    question: 'Is it i or −i?',
    outcomes: ['i', '−i'],
    vectors: [[c(R2), c(0, R2)], [c(R2), c(0, -R2)]],
    pre: ['S†', 'H'],
    preLabel: 'S† then H',
  },
}

/** Both probabilities for one basis, in outcome order. */
export const distribution = (basisVectors, psi) => basisVectors.map((v) => born(v, psi))

/**
 * What the qubit is after an outcome: the answer itself, renormalised.
 *
 * For a basis measurement the projected state is always a multiple of the
 * basis vector that was reported, so "renormalise the projection" and "the
 * answer you got" are the same state. Returning the basis vector directly is
 * therefore exact rather than a shortcut, and it is also the honest picture:
 * a measurement leaves behind the answer, not a trace of what was asked.
 */
export const collapse = (basisVector) => basisVector

/**
 * A seeded generator, so a run of shots is stable until it is re-rolled.
 *
 * Every sampling figure in this chapter uses it rather than Math.random. A
 * figure that re-rolled on every render would change its numbers when the
 * reader dragged an unrelated slider, and a reader cannot tell that apart from
 * the slider having done something.
 */
export function rng(seed) {
  let x = (seed | 0) || 1
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296
    return x / 4294967296
  }
}

/** One outcome index, drawn according to `probs`. */
export function draw(probs, next) {
  let r = next()
  for (let i = 0; i < probs.length; i += 1) {
    r -= probs[i]
    if (r <= 0) return i
  }
  return probs.length - 1
}

/** How far a state leans towards the first answer of an axis, as a length. */
export const overlapLength = (phi, psi) => cabs(ip(phi, psi))
