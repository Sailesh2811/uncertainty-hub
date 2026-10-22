/**
 * The advanced chapter "Hamiltonian Simulation": arithmetic shared by every
 * figure.
 *
 * The running example throughout is H = X + Z on one qubit, imported from
 * lib/quantum/hamiltonianSim.js, which HamiltonianLab.jsx (the guided lab at
 * the foot of this chapter) also imports. Every number a figure here draws is
 * therefore the same arithmetic the lab runs, never a second implementation
 * that could quietly disagree with it.
 *
 * A second, two-qubit example (H = X0 + Z0 + 0.5 Z0Z1, a two-site transverse
 * field Ising piece) is used only where the chapter needs more than one term
 * to make a structural point: the Pauli decomposition figure and the circuit
 * for exponentiating a two-qubit term. Nothing there needs a 4x4 matrix
 * exponential, because the point of that figure is the circuit each term
 * builds into, not the state it produces, and the CNOT-staircase
 * construction for e^{-i theta P} is exact by construction for any Pauli
 * string P, independent of whether the terms of H commute.
 */

import {
  OMEGA, exactState, trotter1State, trotter2State,
  infidelity, pOne, gateCount1, gateCount2,
} from '../../../lib/quantum/hamiltonianSim.js'

export {
  OMEGA, exactState, trotter1State, trotter2State,
  infidelity, pOne, gateCount1, gateCount2,
}

/* ── The one-qubit running example, H = X + Z ────────────── */

/** The two terms of the running example, in the shape the VQE-style cards use. */
export const TERMS_1Q = [
  { pauli: 'X', coeff: 1, note: 'Exponentiates to a single Rx rotation.' },
  { pauli: 'Z', coeff: 1, note: 'Exponentiates to a single Rz rotation.' },
]

/** [X, Z] = -2iY, computed directly rather than quoted. */
export const COMMUTATOR_NORM = 2

/* ── The two-qubit structural example ────────────────────── */

/** H = X0 + Z0 + 0.5 Z0Z1, a two-site transverse-field Ising piece. */
export const TERMS_2Q = [
  { pauli: 'X0', coeff: 1, weight: 2, note: 'Single-qubit term. Exponentiates to one Rx on qubit 0.' },
  { pauli: 'Z0', coeff: 1, weight: 2, note: 'Single-qubit term. Exponentiates to one Rz on qubit 0.' },
  { pauli: 'Z0 Z1', coeff: 0.5, weight: 5, note: 'Two-qubit term. Needs the CNOT staircase: CNOT, Rz, CNOT.' },
]

/** State-vector storage for n qubits, at 16 bytes per amplitude. */
export function stateBytes(n) {
  return 2 ** n * 16
}

function humanBytes(bytes) {
  const units = ['bytes', 'kB', 'MB', 'GB', 'TB', 'PB', 'EB']
  let value = bytes
  let unit = 0
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000
    unit += 1
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`
}
export { humanBytes }

/**
 * Term exponentials in one Trotter run. First order applies each of the T
 * terms once per step. The symmetric second-order formula applies T - 1 of
 * them as half steps on either side of the last one, so 2T - 1 per step:
 * 3 for the two-term example, which is what gateCount2 counts, and close to
 * twice first order once T is large.
 */
export function circuitDepth(steps, termCount, order = 1) {
  return steps * (order === 2 ? 2 * termCount - 1 : termCount)
}

/**
 * Trotter error at time t = 1.6 (a bit more than a quarter turn of omega), for
 * a given step count and order.
 *
 * Returned as the square root of the infidelity, which behaves like a state
 * distance (0 when the two states agree up to phase, small when they are
 * close) and is the quantity that matches the usual literature bound: it
 * falls as roughly 1/m for the first-order formula and 1/m^2 for the second
 * order one, measured directly below rather than asserted.
 */
const T_REF = 1.6

export function errorAt(m, order = 1) {
  const exact = exactState(T_REF)
  const approx = order === 1 ? trotter1State(T_REF, m) : trotter2State(T_REF, m)
  return Math.sqrt(infidelity(exact, approx))
}

/** The error curve over a range of step counts, for one order. */
export function errorCurve(steps, order = 1) {
  return steps.map((m) => ({ m, error: errorAt(m, order) }))
}

/* ── Landmarks and claims ─────────────────────────────────── */

export const QUBIT_LANDMARKS = [
  { upTo: 20, what: 'One time step fits on a laptop without noticing.' },
  { upTo: 30, what: 'One time step needs a workstation, with care about memory.' },
  { upTo: 40, what: 'One time step alone fills a large cluster, and there are hundreds of steps to take.' },
  { upTo: 999, what: 'Past every machine that has ever been built, and the simulation has not taken a single step yet.' },
]

export const SYSTEMS = [
  { n: 4, name: 'A 4-site spin chain', note: 'Small enough to check the Trotter circuit against an exact diagonalisation by hand.' },
  { n: 12, name: 'A 12-site Heisenberg chain', note: 'Still routine to store classically, one vector at a time.' },
  { n: 30, name: 'A 30-orbital molecule\'s active space', note: 'Heavy, and where digital quantum simulation starts to be argued for.' },
  { n: 50, name: 'A modest lattice field theory patch', note: 'Past what any classical machine can hold as a dense vector.' },
]

/** Sentences a reader might repeat after a short account of this chapter. */
export const CLAIMS = [
  {
    id: 'apply-h',
    claim: 'Simulating a Hamiltonian means applying H as a gate.',
    holds: false,
    why: 'H is Hermitian, not unitary, so it cannot be a gate at all. The circuit implements U(t) = e^{-iHt}, the operator the Schrodinger equation actually produces, and it is H being Hermitian that makes this U unitary in the first place.',
  },
  {
    id: 'split-free',
    claim: 'Splitting H into Pauli terms and exponentiating each one is exact.',
    holds: false,
    why: 'It is exact only if the terms commute. H = X + Z does not, so e^{-iXt} e^{-iZt} disagrees with e^{-i(X+Z)t} by an amount that grows with t, and Trotterization exists entirely to control that disagreement.',
  },
  {
    id: 'more-steps',
    claim: 'More Trotter steps always make the simulation more accurate.',
    holds: true,
    why: 'For a fixed evolution time, more and smaller steps bring the product formula closer to the exact operator. What is not free is the circuit depth, which grows linearly with the step count and directly with it, unlike a shot count that only improves as its square root.',
  },
  {
    id: 'higher-order-strictly-better',
    claim: 'A higher-order product formula is strictly better than first order.',
    holds: false,
    why: 'It is better per step, at a fixed step count. It is not free: second order costs about one and a half times the gates per step. Whether it wins depends on the accuracy target, and for a loose target the extra gates can cost more than they save.',
  },
  {
    id: 'dynamics-vs-ground',
    claim: 'Hamiltonian simulation and VQE compute the same kind of answer.',
    holds: false,
    why: 'VQE searches for one number, the lowest energy a Hamiltonian can have. This chapter tracks a full quantum state as it changes in time. They share a Hamiltonian and a Pauli decomposition and answer two different questions.',
  },
  {
    id: 'depth-free',
    claim: 'Circuit depth is not a real constraint for this algorithm.',
    holds: false,
    why: 'A useful simulation needs many Trotter steps over many Hamiltonian terms, and every one of them is more gates the qubits have to stay coherent through. This is exactly the resource that limits how far Hamiltonian simulation can be pushed on hardware today.',
  },
]
