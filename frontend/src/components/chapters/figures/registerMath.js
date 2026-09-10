/**
 * Chapter 6's bridge to the project's real simulator.
 *
 * Chapters 2, 4 and 5 each carried their own small algebra module, which was
 * right for them: one and two qubit arithmetic is a few lines, and writing it
 * out is part of what those figures teach. That argument stops working at n
 * qubits. A general statevector engine is not a teaching aid, it is a piece of
 * infrastructure, and this project already has one that the sandbox and most
 * of the labs run on.
 *
 * So chapter 6's figures call lib/quantum/simulator.js instead. Two things
 * follow and both are worth having. The numbers in these figures come from the
 * same code the sandbox runs, so a reader who rebuilds a figure's circuit
 * there gets the same answer. And there is no third implementation of gate
 * application to drift out of step with the other two.
 *
 * What lives here is only the glue: a compact way to write a circuit down, and
 * the few derived quantities the figures need that `simulate` does not return.
 *
 * Bit order, which matters more here than anywhere else in the course and is
 * the one thing to get right before reading any of this. The simulator is
 * little-endian, the same as Qiskit: qubit q is bit q of the index, and
 * `labelOf` writes the highest-numbered qubit first. So on three qubits the
 * label |100> means q2 = 1 and q0 = 0, and qubit 0 is the RIGHTMOST character.
 *
 * That is the opposite of the way chapters 1 to 5 wrote their two qubit kets,
 * where the first qubit was on the left. Those chapters own their arithmetic
 * and are self-consistent; this one displays the engine's own output, so it
 * follows the engine. Part 01 tells the reader so rather than leaving them to
 * find out from a reversed answer.
 */

import { simulate } from '../../../lib/quantum/simulator.js'
import { INIT_ORDER } from '../../../lib/quantum/gates.js'

let seq = 0

/**
 * Build a circuit from a compact list.
 *
 * Each step is [type, targets, controls?, param?], with column numbers filled
 * in by position so the figures never have to think about layout. `simulate`
 * orders gates by column, so one gate per column keeps the sequence exactly as
 * written, which is what a step-through figure needs.
 *
 * `param` is the angle for a rotation gate. Figure 9 needs it because the
 * engine has no T-dagger and RZ(-pi/4) is the same operation up to a global
 * phase, which no measurement and no later gate can see.
 */
export function circuitOf(numQubits, steps = []) {
  seq += 1
  return {
    numQubits,
    inits: Array.from({ length: numQubits }, () => INIT_ORDER[0]),
    gates: steps.map(([type, targets, controls = [], param], i) => ({
      id: `ch6_${seq}_${i}`,
      type,
      targets: Array.isArray(targets) ? targets : [targets],
      controls,
      column: i,
      ...(param !== undefined ? { params: [param] } : {}),
    })),
  }
}

/** Run a circuit, ignoring any measurement so the state can be shown. */
export const run = (circuit) => simulate(circuit, { ignoreMeasurement: true })

/**
 * The label of basis state `i`, exactly as the simulator writes it.
 *
 * Highest-numbered qubit first, so qubit 0 is the last character. Duplicated
 * from the simulator rather than imported because it is not exported there,
 * and a figure that labelled its axes differently from the engine feeding it
 * would be worse than no figure.
 */
export function labelOf(i, numQubits) {
  let s = ''
  for (let q = numQubits - 1; q >= 0; q -= 1) s += (i >> q) & 1
  return s
}

/** The value of qubit `q` in basis state `i`. Little-endian: bit q. */
export const bitOf = (i, q) => (i >> q) & 1

/** Where qubit `q` appears in a label string, given the register size. */
export const labelPos = (q, numQubits) => numQubits - 1 - q

/**
 * Which basis states carry any amplitude, as {index, label, prob, amp}.
 *
 * Read off `statevector` rather than `probs`. The simulator's `probs` is an
 * object keyed by label that already omits the empty states, which is the
 * right shape for a histogram and the wrong one here: these figures need the
 * index, they need the amplitude's sign, and several of them need to say how
 * many basis states are empty, which a map of the non-empty ones cannot
 * answer.
 */
export function populated(result, numQubits, tol = 1e-9) {
  const out = []
  for (let i = 0; i < result.statevector.length; i += 1) {
    const amp = result.statevector[i]
    const prob = amp.re * amp.re + amp.im * amp.im
    if (prob > tol) out.push({ index: i, label: labelOf(i, numQubits), prob, amp })
  }
  return out
}

/** Every amplitude, empty ones included, in index order. */
export function allStates(result, numQubits) {
  return result.statevector.map((amp, i) => ({
    index: i,
    label: labelOf(i, numQubits),
    prob: amp.re * amp.re + amp.im * amp.im,
    amp,
  }))
}

/**
 * How entangled one qubit is with everything else, from 0 to 1.
 *
 * A qubit with a state of its own sits on the surface of its Bloch sphere and
 * its vector has length 1. A qubit entangled with the rest of the register has
 * a shorter vector, and half of a Bell pair has none at all. So one minus the
 * length is a usable per qubit reading, and `simulate` already returns the
 * vectors, so nothing new has to be computed.
 *
 * It says how entangled a qubit is with the rest of the register taken
 * together, and deliberately not with any particular partner. Part 07 makes
 * that limitation the point rather than hiding it.
 */
export function entangledness(result, qubit) {
  const r = result.reducedStates[qubit]
  const len = Math.hypot(r.x, r.y, r.z)
  return Math.max(0, 1 - len)
}

/** Every qubit's reading, in wire order. */
export const entanglementProfile = (result, numQubits) =>
  Array.from({ length: numQubits }, (_, q) => entangledness(result, q))

/**
 * Collapse one qubit onto a chosen outcome and return what is left.
 *
 * The figures need the branch rather than a sampled shot: part 08 asks what
 * remains of a GHZ state when one qubit reads 0, and an answer that changed on
 * every render would be unreadable. The returned state is renormalised and
 * drops the measured wire, so a three qubit register comes back as a two qubit
 * one that chapter 5's helpers can read.
 */
export function collapseOn(result, numQubits, qubit, outcome) {
  const size = 2 ** numQubits
  const kept = []
  let norm = 0
  for (let i = 0; i < size; i += 1) {
    if (bitOf(i, qubit) !== outcome) continue
    const amp = result.statevector[i]
    norm += amp.re * amp.re + amp.im * amp.im
    // Drop bit `qubit`, closing the gap so the remaining qubits keep their
    // order and their little-endian numbering in the smaller register.
    const high = i >> (qubit + 1)
    const low = i & ((1 << qubit) - 1)
    kept.push({ index: (high << qubit) | low, amp })
  }
  const out = Array.from({ length: 2 ** (numQubits - 1) }, () => ({ re: 0, im: 0 }))
  if (norm < 1e-12) return { p: 0, state: out }
  const s = 1 / Math.sqrt(norm)
  for (const { index, amp } of kept) out[index] = { re: amp.re * s, im: amp.im * s }
  return { p: norm, state: out }
}

/** How many bytes a classical simulator needs for n qubits, at 16 per amplitude. */
export const bytesFor = (n) => 16 * 2 ** n

/** A byte count written the way a person would say it. */
export function humanBytes(bytes) {
  const units = ['bytes', 'kB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']
  if (bytes < 1000) return `${bytes} bytes`
  let v = bytes
  let u = 0
  while (v >= 1000 && u < units.length - 1) { v /= 1000; u += 1 }
  if (u === units.length - 1 && v >= 1000) return `${v.toExponential(1)} ${units[u]}`
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${units[u]}`
}
