/**
 * The teleportation protocol, written down once.
 *
 * Same reasoning as superdense.js: nine figures in chapter 8 run some part of
 * this protocol and they must all agree about which wire is whose, which
 * outcome calls for which correction, and what counts as success. A figure
 * that used a different correction table would look plausible and be wrong on
 * half the branches.
 *
 * Wires throughout: q0 carries the unknown state, q1 is Alice's half of the
 * shared pair, q2 is Bob's half. Alice can touch q0 and q1 and nothing else.
 * Little-endian as everywhere in the intermediate track, so a label prints q2
 * first and the wires are read individually rather than off the ket.
 */

import { c } from './gateMath.js'
import { circuitOf, run, collapseOn } from './registerMath.js'

/** Put an arbitrary pure state on q0, as a Bloch angle pair. */
export const prepare = (theta, phi) => [
  ['RY', [0], [], theta],
  ['RZ', [0], [], phi],
]

/** The shared pair, on Alice's q1 and Bob's q2. */
export const PAIR = [['H', 1], ['CX', [2], [1]]]

/**
 * Alice's Bell measurement, as the entangling circuit reversed.
 *
 * Exactly the decoder from chapter 7, pointed at a different pair of wires.
 * She is unbuilding a pair that was never built, which is what projects the
 * three qubit state onto one of four branches.
 */
export const BELL_MEAS = [['CX', [1], [0]], ['H', 0]]

/**
 * What Bob must do, for each pair of bits Alice reports.
 *
 * Verified against the engine rather than copied from a book: q1 decides
 * whether an X is needed and q0 decides whether a Z is needed, which is the
 * rule the chapter states. The `bloch` field records how Bob's qubit is
 * distorted before the correction, as sign flips on the three axes.
 */
export const BRANCHES = [
  { q0: 0, q1: 0, bits: '00', fix: 'nothing', gates: [], flip: { x: 1, y: 1, z: 1 } },
  { q0: 0, q1: 1, bits: '01', fix: 'X', gates: ['X'], flip: { x: 1, y: -1, z: -1 } },
  { q0: 1, q1: 0, bits: '10', fix: 'Z', gates: ['Z'], flip: { x: -1, y: -1, z: 1 } },
  { q0: 1, q1: 1, bits: '11', fix: 'Z then X', gates: ['X', 'Z'], flip: { x: -1, y: 1, z: -1 } },
]

export const branchFor = (q0, q1) => BRANCHES.find((b) => b.q0 === q0 && b.q1 === q1)

/** The Bloch vector of the state |psi> the chapter is teleporting. */
export const blochOf = (theta, phi) => ({
  x: Math.sin(theta) * Math.cos(phi),
  y: Math.sin(theta) * Math.sin(phi),
  z: Math.cos(theta),
})

/** The Bloch vector of a bare two amplitude state. */
export function blochOfAmps([a, b]) {
  const re = a.re * b.re + a.im * b.im
  const im = a.re * b.im - a.im * b.re
  return {
    x: 2 * re,
    y: 2 * im,
    z: (a.re * a.re + a.im * a.im) - (b.re * b.re + b.im * b.im),
  }
}

/** Apply a named single qubit correction to a bare state. */
export function correct(amps, gates) {
  let [a, b] = amps
  for (const g of gates) {
    if (g === 'X') [a, b] = [b, a]
    if (g === 'Z') b = { re: -b.re, im: -b.im }
  }
  return [a, b]
}

/**
 * Run the protocol and return what Bob holds on one branch.
 *
 * Collapses q0 then q1 onto the given outcomes and hands back the single
 * remaining amplitude pair, along with the probability of that branch. The
 * two collapses are sequential because after the first one the register is a
 * two qubit state and Alice's remaining wire has moved to index 0.
 */
export function branchState(theta, phi, q0, q1) {
  const full = run(circuitOf(3, [...prepare(theta, phi), ...PAIR, ...BELL_MEAS]))
  const first = collapseOn(full, 3, 0, q0)
  const second = collapseOn({ statevector: first.state }, 2, 0, q1)
  return { p: first.p * second.p, amps: second.state }
}

/** How close two Bloch vectors are, as a fidelity between 0 and 1. */
export const fidelityOf = (a, b) => (1 + a.x * b.x + a.y * b.y + a.z * b.z) / 2

/**
 * The best average fidelity achievable without entanglement.
 *
 * Measure the unknown qubit, send the classical result, prepare that state at
 * the far end. Averaged over states uniform on the sphere this gives exactly
 * 2/3, and it is the benchmark every teleportation experiment has to beat to
 * claim it did anything quantum. The value is checked by simulation in the
 * chapter's test rather than taken on trust.
 */
export const CLASSICAL_FIDELITY = 2 / 3

/** A partially entangled pair for Alice and Bob, for the part on real links. */
export const partialPair = (theta) => [['RY', [1], [], 2 * theta], ['CX', [2], [1]]]

/** A few named states to teleport, so the figures share their examples. */
export const SAMPLE_STATES = [
  { id: '|0>', label: '|0⟩', theta: 0, phi: 0 },
  { id: '|+>', label: '|+⟩', theta: Math.PI / 2, phi: 0 },
  { id: '|i>', label: '|i⟩', theta: Math.PI / 2, phi: Math.PI / 2 },
  { id: 'odd', label: 'an odd one', theta: 1.1, phi: 0.7 },
]

/** A single qubit state as amplitudes, for figures that draw the ket. */
export const ketOf = (theta, phi) => [
  c(Math.cos(theta / 2)),
  c(Math.sin(theta / 2) * Math.cos(phi), Math.sin(theta / 2) * Math.sin(phi)),
]
