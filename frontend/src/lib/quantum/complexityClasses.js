// Complexity classes, computed: the numbers behind the BQP, NP and sampling
// hardness chapter and its lab.
//
// Four small engines, each the honest computation behind one claim:
//
//  - SAT: checking a certificate (one pass over the clauses) against brute
//    force (up to 2^n assignments). That gap is what NP means.
//  - Amplification: the exact chance that a majority of k independent runs,
//    each wrong with probability p, is wrong. A binomial tail, plus the
//    Hoeffding bound exp(−2k(½ − p)²) the textbook proof uses.
//  - Path sum: the Feynman sum over basis-state paths for a circuit of H, T,
//    S, X, Z, CNOT and CZ gates. Only H branches, so there are 2^h paths for h
//    Hadamards; a depth-first walk holds one path at a time (memory grows with
//    the gate count), while a statevector holds 2^n amplitudes. This is the
//    BQP ⊆ PSPACE argument, run. Each path's phase is a multiple of π/4, so
//    the amplitude is 2^(−h/2) Σ_k N_k e^(iπk/4), a signed count of paths:
//    the GapP form behind BQP ⊆ PP.
//  - Porter-Thomas: output probabilities of a seeded random circuit (read
//    from lib/research/rcsXeb.js, not copied), against the exponential law
//    Pr[2^n p > t] = e^(−t).
//
// Bit convention: little-endian, qubit q is bit q of the basis index, as in
// rcsXeb.js. A bitstring label prints qubit n − 1 first.

import { mulberry32, idealDistribution, distributionMetrics, porterThomasHistogram } from '../research/rcsXeb.js'

// --- SAT --------------------------------------------------------------------

// A CNF formula is a list of clauses; a clause is a list of literals, +v for
// variable v and −v for its negation (variables numbered from 1).
// (¬x1 ∨ x2 ∨ x4) ∧ (x1 ∨ x2 ∨ x4) ∧ (x1 ∨ ¬x2 ∨ x3) ∧ (¬x1 ∨ ¬x2 ∨ ¬x3)
//   ∧ (¬x1 ∨ ¬x2 ∨ x3) ∧ (x1 ∨ ¬x2 ∨ ¬x3) ∧ (x2 ∨ x3 ∨ ¬x4)
// Two of its sixteen assignments satisfy it: x2 = 0, x3 = x4 = 1, either x1.
export const EXAMPLE_CNF = [
  [-1, 2, 4],
  [1, 2, 4],
  [1, -2, 3],
  [-1, -2, -3],
  [-1, -2, 3],
  [1, -2, -3],
  [2, 3, -4],
]
export const EXAMPLE_VARS = 4

export const literalLabel = (lit) => `${lit < 0 ? '¬' : ''}x${Math.abs(lit)}`
export const clauseLabel = (clause) => `(${clause.map(literalLabel).join(' ∨ ')})`

// Check one assignment (array of booleans, index v − 1). Returns whether it
// satisfies the formula, which clauses fail, and how many literals were read.
export function verify(cnf, assignment) {
  let reads = 0
  const failed = []
  cnf.forEach((clause, i) => {
    let sat = false
    for (const lit of clause) {
      reads++
      const val = assignment[Math.abs(lit) - 1]
      if ((lit > 0 && val) || (lit < 0 && !val)) { sat = true; break }
    }
    if (!sat) failed.push(i)
  })
  return { ok: failed.length === 0, failed, reads }
}

// Assignment number a: variable v is bit v − 1 of a.
export const assignmentOf = (a, n) => Array.from({ length: n }, (_, v) => ((a >> v) & 1) === 1)

// Try every assignment in order 0, 1, ..., 2^n − 1.
export function bruteForce(cnf, n) {
  const total = 2 ** n
  const satisfying = []
  let firstAt = null
  let reads = 0
  for (let a = 0; a < total; a++) {
    const r = verify(cnf, assignmentOf(a, n))
    reads += r.reads
    if (r.ok) {
      satisfying.push(a)
      if (firstAt === null) firstAt = a + 1
    }
  }
  return { total, satisfying, firstAt, reads }
}

// --- amplification by majority vote ----------------------------------------------

function logChoose(n, k) {
  let s = 0
  for (let i = 1; i <= k; i++) s += Math.log(n - k + i) - Math.log(i)
  return s
}

// Exact probability that the majority of k runs (k odd) is wrong, when each
// run is wrong independently with probability p.
export function majorityError(p, k) {
  if (k % 2 === 0) throw new Error('use an odd number of runs, so there is no tie')
  if (p <= 0) return 0
  if (p >= 1) return 1
  // First term in log space, then the ratio t(j+1)/t(j) = (k − j)/(j + 1) · p/(1 − p).
  const j0 = (k + 1) / 2
  let logT = logChoose(k, j0) + j0 * Math.log(p) + (k - j0) * Math.log(1 - p)
  const r = Math.log(p) - Math.log(1 - p)
  let s = 0
  for (let j = j0; j <= k; j++) {
    s += Math.exp(logT)
    logT += Math.log(k - j) - Math.log(j + 1) + r
  }
  return Math.min(1, s)
}

// Hoeffding's bound on the same tail: exp(−2k(½ − p)²).
export const chernoffBound = (p, k) => Math.exp(-2 * k * (0.5 - p) ** 2)

// The smallest odd k whose exact majority error is at most `target`. The
// error falls as k grows (for p < ½), so a binary search over odd k works.
export function runsFor(p, target, kMax = 200001) {
  if (p >= 0.5 || majorityError(p, kMax) > target) return Infinity
  let lo = 0 // index i stands for k = 2i + 1
  let hi = (kMax - 1) / 2
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (majorityError(p, 2 * mid + 1) <= target) hi = mid
    else lo = mid + 1
  }
  return 2 * lo + 1
}

// --- path sum ---------------------------------------------------------------

const SQ = Math.SQRT1_2
// Phases are multiples of π/4, stored as an integer k mod 8.
const PHASE = { Z: 4, S: 2, T: 1 }

export const GATE_NAMES = ['H', 'T', 'S', 'X', 'Z', 'CNOT', 'CZ']

// Branches of one gate applied to basis state b: a list of [b', phase k, branches].
function step(g, b) {
  if (g.type === 'H') {
    const bit = (b >> g.q) & 1
    const b0 = b & ~(1 << g.q)
    const b1 = b | (1 << g.q)
    return [[b0, 0], [b1, bit ? 4 : 0]]
  }
  if (g.type === 'X') return [[b ^ (1 << g.q), 0]]
  if (g.type in PHASE) return [[b, ((b >> g.q) & 1) ? PHASE[g.type] : 0]]
  if (g.type === 'CNOT') return [[((b >> g.c) & 1) ? b ^ (1 << g.t) : b, 0]]
  if (g.type === 'CZ') return [[b, (((b >> g.c) & 1) && ((b >> g.t) & 1)) ? 4 : 0]]
  throw new Error(`unknown gate ${g.type}`)
}

export const hadamardCount = (circuit) => circuit.filter((g) => g.type === 'H').length
export const pathCount = (circuit) => 2 ** hadamardCount(circuit)

// The amplitude ⟨y|U|x⟩ as a sum over paths, walked depth first. Returns the
// amplitude, every path counted (2^h), the paths that end on y grouped by
// phase (N[k] paths with phase e^(iπk/4)), and the most stack levels held at
// once (one basis state and one phase per gate, plus the start).
export function pathSum(circuit, x, y, { maxPaths = 2 ** 20 } = {}) {
  const h = hadamardCount(circuit)
  const total = 2 ** h
  if (total > maxPaths) return { tooMany: true, h, paths: total }
  const N = new Array(8).fill(0)
  let paths = 0
  let deepest = 0
  const walk = (i, b, k) => {
    if (i + 1 > deepest) deepest = i + 1
    if (i === circuit.length) {
      paths++
      if (b === y) N[k]++
      return
    }
    for (const [b2, dk] of step(circuit[i], b)) walk(i + 1, b2, (k + dk) % 8)
  }
  walk(0, x, 0)
  const scale = SQ ** h
  let re = 0
  let im = 0
  N.forEach((c, k) => {
    re += c * Math.cos((Math.PI * k) / 4)
    im += c * Math.sin((Math.PI * k) / 4)
  })
  return {
    re: re * scale,
    im: im * scale,
    h,
    paths,
    ending: N.reduce((a, c) => a + c, 0),
    N,
    plus: N[0],
    minus: N[4],
    stack: deepest,
  }
}

// The whole statevector U|x⟩, gate by gate, for comparison: 2^n amplitudes held.
export function statevector(circuit, n, x = 0) {
  const dim = 2 ** n
  let re = new Float64Array(dim)
  let im = new Float64Array(dim)
  re[x] = 1
  let updates = 0
  for (const g of circuit) {
    const nr = new Float64Array(dim)
    const ni = new Float64Array(dim)
    for (let b = 0; b < dim; b++) {
      if (re[b] === 0 && im[b] === 0) continue
      const branches = step(g, b)
      const amp = g.type === 'H' ? SQ : 1
      for (const [b2, k] of branches) {
        const c = Math.cos((Math.PI * k) / 4) * amp
        const s = Math.sin((Math.PI * k) / 4) * amp
        nr[b2] += re[b] * c - im[b] * s
        ni[b2] += re[b] * s + im[b] * c
      }
    }
    updates += dim
    re = nr
    im = ni
  }
  return { re, im, dim, updates }
}

// A seeded random circuit for the lab: `depth` layers, each a random one-qubit
// gate (or nothing) on every qubit and then one CNOT between neighbours.
const LAYER_GATES = [['H', 0.35], ['T', 0.2], ['X', 0.15], ['Z', 0.1], [null, 0.2]]
export function randomCircuit(n, depth, seed = 1) {
  const rng = mulberry32(seed * 7919 + n * 131) // no depth: a deeper circuit extends a shallower one
  const gates = []
  for (let d = 0; d < depth; d++) {
    for (let q = 0; q < n; q++) {
      let u = rng()
      for (const [type, w] of LAYER_GATES) {
        if (u < w) { if (type) gates.push({ type, q }); break }
        u -= w
      }
    }
    if (n >= 2) {
      const a = Math.floor(rng() * (n - 1))
      const flip = rng() < 0.5
      gates.push({ type: 'CNOT', c: flip ? a + 1 : a, t: flip ? a : a + 1 })
    }
  }
  return gates
}

export function gateLabel(g) {
  if (g.type === 'CNOT') return `CNOT q${g.c}→q${g.t}`
  if (g.type === 'CZ') return `CZ q${g.c},q${g.t}`
  return `${g.type} q${g.q}`
}

// Three small circuits the path-sum figure draws as trees.
export const TINY_CIRCUITS = {
  hh: { label: 'H then H', n: 1, gates: [{ type: 'H', q: 0 }, { type: 'H', q: 0 }] },
  hzh: { label: 'H, Z, H', n: 1, gates: [{ type: 'H', q: 0 }, { type: 'Z', q: 0 }, { type: 'H', q: 0 }] },
  bell: { label: 'H, CNOT, H', n: 2, gates: [{ type: 'H', q: 0 }, { type: 'CNOT', c: 0, t: 1 }, { type: 'H', q: 0 }] },
}

// Every path of a tiny circuit, for drawing: the basis state after each gate
// and the phase index at the end.
export function enumeratePaths(circuit, x = 0) {
  const out = []
  const walk = (i, b, k, trail) => {
    if (i === circuit.length) { out.push({ states: trail, k }); return }
    for (const [b2, dk] of step(circuit[i], b)) walk(i + 1, b2, (k + dk) % 8, [...trail, b2])
  }
  walk(0, x, 0, [x])
  return out
}

export const bitLabel = (b, n) => Array.from({ length: n }, (_, i) => (b >> (n - 1 - i)) & 1).join('')

// Bytes for a statevector of n qubits at 16 bytes an amplitude (two doubles).
export const statevectorBytes = (n) => 16 * 2 ** n

// --- factoring as a decision problem ------------------------------------------------

export function isPrime(m) {
  if (m < 2) return false
  for (let d = 2; d * d <= m; d++) if (m % d === 0) return false
  return true
}

export function primeFactors(N) {
  const out = []
  let m = N
  for (let d = 2; d * d <= m; d++) while (m % d === 0) { out.push(d); m /= d }
  if (m > 1) out.push(m)
  return out
}

// "Does N have a factor d with 1 < d ≤ k?" Yes: the certificate is such a d.
// No: the certificate is the prime factorisation, every factor above k. Both
// are checked fast (multiply, and test each prime in polynomial time).
export function factorDecision(N, k) {
  const fs = primeFactors(N)
  const small = fs.find((p) => p <= k && p < N)
  if (small !== undefined) return { answer: 'yes', certificate: [small], check: `${N} = ${small} × ${N / small}` }
  return { answer: 'no', certificate: fs, check: `${N} = ${fs.join(' × ')}, each prime and above ${k}` }
}

// --- Porter-Thomas --------------------------------------------------------------

// Under Porter-Thomas, y = 2^n p is exponential with mean 1.
export const porterThomasTail = (t) => Math.exp(-t)

export function fractionAbove(probs, t) {
  const dim = probs.length
  let c = 0
  for (let i = 0; i < dim; i++) if (dim * probs[i] > t) c++
  return c / dim
}

export function porterThomasRun(n, depth, seed = 1) {
  const { probs } = idealDistribution(n, depth, seed)
  const m = distributionMetrics(probs)
  return {
    probs,
    Z: m.Z,
    zHaar: m.zHaar,
    above2: fractionAbove(probs, 2),
    above1: fractionAbove(probs, 1),
    hist: porterThomasHistogram(probs, 24, 6),
  }
}

// --- what is proved and what is believed -----------------------------------------------

export const STATUS = {
  theorem: 'Theorem',
  oracle: 'Theorem relative to an oracle',
  conjecture: 'Conjecture',
}

export const CLAIMS = [
  { s: 'P ⊆ NP and BPP ⊆ BQP', status: 'theorem', who: 'Bernstein and Vazirani 1997 for BPP ⊆ BQP' },
  { s: 'BQP ⊆ PP ⊆ PSPACE', status: 'theorem', who: 'Adleman, DeMarrais and Huang 1997' },
  { s: 'Factoring is in BQP', status: 'theorem', who: 'Shor 1994' },
  { s: 'Factoring is in NP ∩ coNP', status: 'theorem', who: 'Pratt 1975; Agrawal, Kayal and Saxena 2002' },
  { s: 'PostBQP = PP', status: 'theorem', who: 'Aaronson 2005' },
  { s: 'Exact classical sampling of IQP or boson sampling circuits would collapse PH to its third level', status: 'theorem', who: 'Bremner, Jozsa and Shepherd 2011; Aaronson and Arkhipov 2011' },
  { s: 'BQP ⊄ BPP', status: 'oracle', who: 'Simon 1994; Bernstein and Vazirani 1997' },
  { s: 'NP ⊄ BQP', status: 'oracle', who: 'Bennett, Bernstein, Brassard and Vazirani 1997' },
  { s: 'BQP ⊄ PH', status: 'oracle', who: 'Raz and Tal 2018; so BQP ⊄ NP relative to the same oracle' },
  { s: 'P ≠ NP', status: 'conjecture', who: 'Open since 1971' },
  { s: 'BPP ≠ BQP', status: 'conjecture', who: 'A proof would also prove P ≠ PSPACE' },
  { s: 'NP ⊄ BQP', status: 'conjecture', who: 'Supported by the oracle result above' },
  { s: 'Factoring is not NP-complete', status: 'conjecture', who: 'Otherwise NP = coNP' },
  { s: 'PH does not collapse', status: 'conjecture', who: 'Generalises P ≠ NP' },
  { s: 'Approximate sampling of random circuits is classically hard', status: 'conjecture', who: 'Needs PH not to collapse, plus anticoncentration and average-case hardness' },
]
