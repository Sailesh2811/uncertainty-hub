// Lattice-surgery logical CNOT, simulated exactly at the logical level.
//
// Lattice surgery (Horsman, Fowler, Devitt, Van Meter, arXiv 1111.4022) runs
// two-qubit logical gates on surface-code patches by MERGING two patches along
// a boundary, which measures a joint logical parity, and SPLITTING them again.
// A merge along a rough (Z-type) boundary measures Z_L Z_L; along a smooth
// (X-type) boundary, X_L X_L. Neither reveals one logical qubit on its own.
//
// Each patch is modelled here by one qubit: its logical code space. That is the
// exact logical-level description of the protocol, and it is all this module
// claims. It says nothing about the physical cost of a merge (d rounds of
// stabiliser measurement, so that a faulty round cannot flip the parity
// unnoticed) or about errors; surfaceCode.js has the cost model.
//
// Convention: little-endian, qubit q is bit q of the basis index. In the
// 3-qubit register, qubit 0 = control, 1 = ancilla, 2 = target. Two-qubit
// (control, target) vectors use index k = c | (t << 1).
//
// Protocol: ancilla in |+>; measure Z_c Z_a (m1); measure X_a X_t (m2);
// measure the ancilla in Z (m3). Byproducts: Z on the control if m2 = 1, X on
// the target if m1 xor m3 = 1. With them undone the map is exactly CNOT, for
// every input and every outcome branch (pinned in the test).

function zero(n) { return { re: new Float64Array(1 << n), im: new Float64Array(1 << n), n } }

function applyH(s, q) {
  const { re, im, n } = s
  const inv = Math.SQRT1_2
  const mask = 1 << q
  for (let i = 0; i < (1 << n); i++) {
    if (i & mask) continue
    const j = i | mask
    const ar = re[i], ai = im[i], br = re[j], bi = im[j]
    re[i] = (ar + br) * inv; im[i] = (ai + bi) * inv
    re[j] = (ar - br) * inv; im[j] = (ai - bi) * inv
  }
}

function applyX(s, q) {
  const { re, im, n } = s
  const mask = 1 << q
  for (let i = 0; i < (1 << n); i++) {
    if (i & mask) continue
    const j = i | mask
    let t = re[i]; re[i] = re[j]; re[j] = t
    t = im[i]; im[i] = im[j]; im[j] = t
  }
}

function applyZ(s, q) {
  const { re, im, n } = s
  const mask = 1 << q
  for (let i = 0; i < (1 << n); i++) if (i & mask) { re[i] = -re[i]; im[i] = -im[i] }
}

// Project onto one parity of Z on `qubits`. The outcome is sampled with `rng`
// unless `force` (0 or 1) is given. Returns { outcome, prob }, the probability
// of the outcome that happened. A forced outcome of probability 0 leaves the
// state unnormalised (all zero); callers check `prob`.
function measureZParity(s, qubits, rng, force = null) {
  const { re, im, n } = s
  let p1 = 0
  for (let i = 0; i < (1 << n); i++) {
    let par = 0
    for (const q of qubits) par ^= (i >> q) & 1
    if (par) p1 += re[i] * re[i] + im[i] * im[i]
  }
  const outcome = force !== null ? force : (rng() < p1 ? 1 : 0)
  const prob = outcome ? p1 : 1 - p1
  for (let i = 0; i < (1 << n); i++) {
    let par = 0
    for (const q of qubits) par ^= (i >> q) & 1
    if (par !== outcome) { re[i] = 0; im[i] = 0 }
  }
  if (prob > 1e-12) {
    const inv = 1 / Math.sqrt(prob)
    for (let i = 0; i < (1 << n); i++) { re[i] *= inv; im[i] *= inv }
  }
  return { outcome, prob: Math.max(0, prob) }
}

const mergeZZ = (s, a, b, rng, force) => measureZParity(s, [a, b], rng, force)

function mergeXX(s, a, b, rng, force) {
  applyH(s, a); applyH(s, b)
  const m = measureZParity(s, [a, b], rng, force)
  applyH(s, a); applyH(s, b)
  return m
}

// Ideal CNOT on a (control, target) vector: swaps |c=1,t=0> and |c=1,t=1>.
export function idealCNOT(re4, im4) {
  return { re: [re4[0], re4[3], re4[2], re4[1]], im: [im4[0], im4[3], im4[2], im4[1]] }
}

// |<a|b>|^2 for normalised 4-vectors; global phase does not matter, relative
// phase does.
export function fidelity(a, b) {
  let r = 0, i = 0
  for (let k = 0; k < 4; k++) {
    r += a.re[k] * b.re[k] + a.im[k] * b.im[k]
    i += a.re[k] * b.im[k] - a.im[k] * b.re[k]
  }
  return r * r + i * i
}

// The ancilla ends in a Z eigenstate, so the register factorises; return the
// (control, target) part from the populated ancilla slice.
export function controlTargetAmplitudes({ re, im }) {
  const pick = (a) => {
    const out = { re: new Float64Array(4), im: new Float64Array(4) }
    for (let i = 0; i < 8; i++) {
      if (((i >> 1) & 1) !== a) continue
      const k = (i & 1) | (((i >> 2) & 1) << 1)
      out.re[k] = re[i]; out.im[k] = im[i]
    }
    return out
  }
  const s0 = pick(0)
  let n0 = 0
  for (let k = 0; k < 4; k++) n0 += s0.re[k] ** 2 + s0.im[k] ** 2
  return n0 > 1e-9 ? s0 : pick(1)
}

// Run the protocol on a (control, target) input. `forced` = [m1, m2, m3] picks
// a branch; `correct` = false skips the byproduct corrections, to show why
// they matter. Returns the corrected output, the outcomes and the probability
// of this branch.
export function logicalCNOTfromState(re4, im4, { forced = null, correct = true, rng = Math.random } = {}) {
  const s = zero(3)
  for (let k = 0; k < 4; k++) {
    const i = (k & 1) | (((k >> 1) & 1) << 2)
    s.re[i] = re4[k]; s.im[i] = im4[k]
  }
  applyH(s, 1)
  const a = mergeZZ(s, 0, 1, rng, forced ? forced[0] : null)
  const b = mergeXX(s, 1, 2, rng, forced ? forced[1] : null)
  const c = measureZParity(s, [1], rng, forced ? forced[2] : null)
  const m1 = a.outcome, m2 = b.outcome, m3 = c.outcome
  if (correct) {
    if (m2) applyZ(s, 0)
    if (m1 ^ m3) applyX(s, 2)
  }
  return { out: controlTargetAmplitudes(s), m1, m2, m3, prob: a.prob * b.prob * c.prob }
}

// All eight outcome branches for one input: probability, and the fidelity
// with the ideal CNOT with and without the corrections.
export function branchTable(re4, im4) {
  const ideal = idealCNOT(re4, im4)
  const rows = []
  for (let b = 0; b < 8; b++) {
    const forced = [b & 1, (b >> 1) & 1, (b >> 2) & 1]
    const fixed = logicalCNOTfromState(re4, im4, { forced, correct: true })
    if (fixed.prob < 1e-12) {
      rows.push({ m: forced, prob: 0, fCorrected: null, fRaw: null })
      continue
    }
    const raw = logicalCNOTfromState(re4, im4, { forced, correct: false })
    rows.push({ m: forced, prob: fixed.prob, fCorrected: fidelity(ideal, fixed.out), fRaw: fidelity(ideal, raw.out) })
  }
  return rows
}

// A random normalised (control, target) state from `rng`, for testing the
// protocol on inputs with relative phases.
export function randomState(rng) {
  const g = () => {
    const u = Math.max(rng(), 1e-12), v = rng()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  }
  const re = [g(), g(), g(), g()]
  const im = [g(), g(), g(), g()]
  const n = Math.hypot(...re, ...im)
  return { re: re.map((x) => x / n), im: im.map((x) => x / n) }
}
