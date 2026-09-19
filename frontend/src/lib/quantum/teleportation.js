// The teleportation protocol, as simulator calls rather than a rehearsed answer.
//
// Kept out of the component so the physics is testable on its own: the claim
// "Bob ends up holding exactly what Alice was given" is a fidelity of 1 for
// every input state and all four measurement outcomes, and that is worth being
// able to check.
//
// Register: q0 carries |psi>, q1 and q2 are the shared EPR pair (Alice keeps
// q1, Bob holds q2).

import { toCircuit } from './lessonCircuit.js'
import { simulate } from './simulator.js'

const cMul = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re })
const conj = a => ({ re: a.re, im: -a.im })

/** RY(theta) then RZ(phi) sweeps the whole Bloch sphere from |0>. */
export function prepOps(theta, phi, target = 0) {
  return [
    { gate: 'RY', target, angle: theta },
    { gate: 'RZ', target, angle: phi },
  ]
}

/** The protocol up to and including Alice's Bell measurement. */
export function teleportOps(theta, phi) {
  return [
    ...prepOps(theta, phi, 0),
    { gate: 'H', target: 1 },
    { gate: 'CNOT', control: 1, target: 2 },
    { gate: 'CNOT', control: 0, target: 1 },
    { gate: 'H', target: 0 },
    { gate: 'MEASURE', target: 0 },
    { gate: 'MEASURE', target: 1 },
  ]
}

/** The state Alice was handed, as a bare pair of amplitudes. */
export function sourceState(theta, phi) {
  const run = simulate(toCircuit(prepOps(theta, phi, 0)), { rng: () => 0 })
  return [run.statevector[0], run.statevector[1]]
}

/**
 * One run: Alice's two bits, Bob's qubit as the collapse left it, and Bob's
 * qubit after the correction those bits name.
 *
 * Bob's amplitudes are read straight out of the collapsed register rather than
 * assumed. After both measurements the state is |m0>|m1> tensor (a|0> + b|1>),
 * so exactly two indices are non-zero and they are Bob's qubit.
 */
export function teleportOnce(theta, phi, rng = Math.random) {
  const run = simulate(toCircuit(teleportOps(theta, phi)), { rng })
  const byQubit = new Map(run.measurements.map(m => [m.qubit, m.outcome]))
  const m0 = byQubit.get(0) ?? 0
  const m1 = byQubit.get(1) ?? 0

  const base = m0 + 2 * m1
  const raw = [run.statevector[base], run.statevector[base + 4]]

  // X first (selected by Alice's second bit), then Z (selected by her first).
  let corrected = m1 === 1 ? [raw[1], raw[0]] : [raw[0], raw[1]]
  if (m0 === 1) corrected = [corrected[0], { re: -corrected[1].re, im: -corrected[1].im }]

  return { m0, m1, raw, corrected }
}

/**
 * Rotate away the global phase so the |0> amplitude is real and non-negative.
 *
 * RZ leaves a factor of e^{-i phi/2} on the whole state, which is physically
 * nothing but turns a clean (|0> + i|1>)/sqrt(2) into
 * (e^{-i pi/4}|0> + e^{i pi/4}|1>)/sqrt(2) on screen — and makes Alice's state
 * and Bob's look different when they are identical.
 */
export function normalizeGlobalPhase(pair) {
  const lead = Math.hypot(pair[0].re, pair[0].im) > 1e-9 ? pair[0] : pair[1]
  const magnitude = Math.hypot(lead.re, lead.im)
  if (magnitude < 1e-12) return pair

  // Multiply through by conj(lead)/|lead|.
  const factor = { re: lead.re / magnitude, im: -lead.im / magnitude }
  return pair.map(amplitude => cMul(amplitude, factor))
}

/** |<psi|phi>|^2 — 1.0 means Bob holds exactly the state Alice was given. */
export function fidelity(a, b) {
  const overlap = [0, 1].reduce(
    (sum, i) => {
      const term = cMul(conj(a[i]), b[i])
      return { re: sum.re + term.re, im: sum.im + term.im }
    },
    { re: 0, im: 0 },
  )
  return overlap.re * overlap.re + overlap.im * overlap.im
}

// ── The project bench (components/projects/TeleportLab.jsx) ──────────────────
//
// Conventions, shared with the project's code track:
//   - the state is RY(theta) then RZ(phi) on q0, angles in radians, so
//     |psi> = cos(theta/2)|0> + e^{i phi} sin(theta/2)|1> up to global phase;
//   - Alice's bits are m0 (from q0) and m1 (from q1), and an outcome is written
//     "m0 m1", index m0 * 2 + m1;
//   - Bob applies X if m1 = 1, then Z if m0 = 1 (qc.x(2) before qc.z(2)).
// Either correction can be switched off, which is how the bench shows that the
// two bits are what finish the job.

/** Bloch coordinates of a normalised pair of amplitudes, each in [-1, 1]. */
export function blochVector([a, b]) {
  const ab = cMul(conj(a), b)
  return {
    x: 2 * ab.re,
    y: 2 * ab.im,
    z: a.re * a.re + a.im * a.im - (b.re * b.re + b.im * b.im),
  }
}

/** Bob's correction for one outcome, with the switched-off gates left out. */
export function applyCorrection(raw, m0, m1, { x = true, z = true } = {}) {
  let out = raw
  if (x && m1 === 1) out = [out[1], out[0]]
  if (z && m0 === 1) out = [out[0], { re: -out[1].re, im: -out[1].im }]
  return out
}

/**
 * All four outcomes of Alice's measurement, read off the simulator's state
 * just before she measures. For outcome (m0, m1) Bob's qubit is the pair of
 * amplitudes at indices m0 + 2*m1 and that + 4 (q0 is the lowest bit),
 * renormalised; its weight is the probability of that outcome.
 */
export function teleportBranches(theta, phi, corrections = {}) {
  const source = sourceState(theta, phi)
  const sv = simulate(toCircuit(teleportOps(theta, phi)), { ignoreMeasurement: true }).statevector
  const branches = []
  for (let m0 = 0; m0 < 2; m0++) {
    for (let m1 = 0; m1 < 2; m1++) {
      const base = m0 + 2 * m1
      const pair = [sv[base], sv[base + 4]]
      const prob = pair.reduce((s, c) => s + c.re * c.re + c.im * c.im, 0)
      const norm = Math.sqrt(prob) || 1
      const raw = pair.map(c => ({ re: c.re / norm, im: c.im / norm }))
      const corrected = applyCorrection(raw, m0, m1, corrections)
      branches.push({ m0, m1, key: `${m0}${m1}`, prob, raw, corrected, fidelity: fidelity(source, corrected) })
    }
  }
  return branches
}

/** Pick one outcome by its probability. */
export function sampleBranch(branches, rng = Math.random) {
  let u = rng()
  for (const b of branches) {
    if (u < b.prob) return b
    u -= b.prob
  }
  return branches[branches.length - 1]
}

/**
 * Many runs, each checked the way code step 4 checks it: undo the preparation
 * on Bob's qubit and measure, so it reads 0 with probability equal to the
 * fidelity. Also records what Bob would read if he measured his qubit before
 * the bits arrived, which is 50/50 for every input state.
 */
export function runTeleports(branches, shots, rng = Math.random) {
  const counts = [0, 0, 0, 0]
  let zeros = 0
  let rawZeros = 0
  for (let i = 0; i < shots; i++) {
    const b = sampleBranch(branches, rng)
    counts[b.m0 * 2 + b.m1]++
    if (rng() < b.fidelity) zeros++
    const p0 = b.raw[0].re ** 2 + b.raw[0].im ** 2
    if (rng() < p0) rawZeros++
  }
  return { counts, zeros, rawZeros, total: shots }
}
