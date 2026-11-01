/**
 * Tensor products for QTM 01, Mathematical Methods for Quantum Technologies.
 *
 * A small, self-contained teaching module: complex numbers as { re, im },
 * vectors as arrays of them, matrices as arrays of rows. The chapter, its
 * figures and TensorLab all compute from here, and the chapter test pins the
 * worked examples against it.
 *
 * Ordering. kronVec(u, v) puts u's index first: entry (i, j) lands at
 * position i * len(v) + j, which is the textbook rule (a, b) ⊗ (c, d) =
 * (ac, ad, bc, bd). Two conventions then say which qubit is u:
 *  - 'textbook': the state of q0 is written first, |q0 q1⟩ = |q0⟩ ⊗ |q1⟩.
 *  - 'qiskit':   little-endian, q0 is written last, |q1 q0⟩ = |q1⟩ ⊗ |q0⟩.
 * The app's simulator (lib/quantum/simulator.js) is little-endian: qubit q is
 * bit q of the state index, and labelOf writes bits from qubit n − 1 down to
 * qubit 0, so q0 is the rightmost character. The test holds this module's
 * 'qiskit' order equal to simulate().
 */

export const c = (re, im = 0) => ({ re, im })
export const cadd = (a, b) => c(a.re + b.re, a.im + b.im)
export const csub = (a, b) => c(a.re - b.re, a.im - b.im)
export const cmul = (a, b) => c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
export const cconj = (a) => c(a.re, -a.im)
export const cabs = (a) => Math.hypot(a.re, a.im)
export const cscale = (a, s) => c(a.re * s, a.im * s)
const asC = (x) => (typeof x === 'number' ? c(x) : x)

const R = Math.SQRT1_2

/** One-qubit states the figures and the lab offer, by label. */
export const STATES = {
  '|0⟩': [c(1), c(0)],
  '|1⟩': [c(0), c(1)],
  '|+⟩': [c(R), c(R)],
  '|−⟩': [c(R), c(-R)],
  '|+i⟩': [c(R), c(0, R)],
}
export const STATE_ORDER = Object.keys(STATES)

/** One-qubit gates, by name. */
export const GATES = {
  I: [[c(1), c(0)], [c(0), c(1)]],
  X: [[c(0), c(1)], [c(1), c(0)]],
  Y: [[c(0), c(0, -1)], [c(0, 1), c(0)]],
  Z: [[c(1), c(0)], [c(0), c(-1)]],
  H: [[c(R), c(R)], [c(R), c(-R)]],
  S: [[c(1), c(0)], [c(0), c(0, 1)]],
}
export const GATE_ORDER = Object.keys(GATES)

/** CNOT with the first-written qubit as control: |x y⟩ → |x, x XOR y⟩. */
export const CNOT = [
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 0, 1],
  [0, 0, 1, 0],
].map((r) => r.map((x) => c(x)))

export const toVec = (xs) => xs.map(asC)

/** u ⊗ v: every entry of u times every entry of v, u's index first. */
export function kronVec(u, v) {
  const out = []
  for (const a of u.map(asC)) for (const b of v.map(asC)) out.push(cmul(a, b))
  return out
}

/** A ⊗ B: the block matrix whose (i, j) block is A[i][j] · B. */
export function kronMat(A, B) {
  const n = B.length
  const m = B[0].length
  const out = []
  for (let i = 0; i < A.length; i += 1) {
    for (let r = 0; r < n; r += 1) {
      const row = []
      for (let j = 0; j < A[0].length; j += 1) {
        for (let s = 0; s < m; s += 1) row.push(cmul(asC(A[i][j]), asC(B[r][s])))
      }
      out.push(row)
    }
  }
  return out
}

export function matVec(M, v) {
  return M.map((row) => row.reduce((acc, x, j) => cadd(acc, cmul(asC(x), asC(v[j]))), c(0)))
}

export function matMul(A, B) {
  return A.map((row) => B[0].map((_, j) => row.reduce((acc, x, k) => cadd(acc, cmul(asC(x), asC(B[k][j]))), c(0))))
}

export function maxDiff(a, b) {
  const fa = a.flat()
  const fb = b.flat()
  let d = 0
  for (let i = 0; i < fa.length; i += 1) d = Math.max(d, cabs(csub(asC(fa[i]), asC(fb[i]))))
  return d
}

export const normSquared = (v) => v.reduce((s, x) => s + cabs(asC(x)) ** 2, 0)

export function normalise(v) {
  const n = Math.sqrt(normSquared(v))
  return n > 0 ? v.map((x) => cscale(asC(x), 1 / n)) : v.map(asC)
}

/** Amplitudes needed for n qubits, and for n separate (product) qubits. */
export const dimension = (n) => 2 ** n
export const productNumbers = (n) => 2 * n
/** Bytes to store a general n-qubit state at 16 bytes per complex amplitude. */
export const stateBytes = (n) => 16 * 2 ** n

const UNITS = ['bytes', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB']
/** A byte count in powers of 1024: 2^34 bytes is "16 GiB". */
export function bytesText(b) {
  let k = 0
  let v = b
  while (v >= 1024 && k < UNITS.length - 1) { v /= 1024; k += 1 }
  return `${Number.isInteger(v) ? v : v.toFixed(1)} ${UNITS[k]}`
}

/** The label of index i on n qubits: i in binary, n characters. */
export const bitLabel = (i, n) => i.toString(2).padStart(n, '0')
export const LABELS_2 = ['00', '01', '10', '11']

/**
 * The factor test value α00 α11 − α01 α10 of a two-qubit state
 * (α00, α01, α10, α11). It is zero exactly when the state is a product.
 */
export function factorDet(a) {
  const [a00, a01, a10, a11] = a.map(asC)
  return csub(cmul(a00, a11), cmul(a01, a10))
}

export const FACTOR_TOL = 1e-3

/**
 * Split a two-qubit state into (a, b) ⊗ (c, d), or return null when the
 * factor test fails. The proof in the chapter is the algorithm: take a
 * nonzero row (α_x0, α_x1) as (c, d), normalised, then each row is a
 * multiple of it, and the multiples are (a, b). The global phase is fixed by
 * making the first nonzero entry of (c, d) real and positive.
 */
export function factorise(amps, tol = FACTOR_TOL) {
  const a = normalise(amps)
  if (cabs(factorDet(a)) > tol) return null
  const r0 = [a[0], a[1]]
  const r1 = [a[2], a[3]]
  let second = normSquared(r0) >= normSquared(r1) ? r0 : r1
  second = normalise(second)
  const lead = cabs(second[0]) > 1e-12 ? second[0] : second[1]
  const phase = cscale(cconj(lead), 1 / cabs(lead))
  second = second.map((x) => cmul(x, phase))
  const dot = (row) => cadd(cmul(cconj(second[0]), row[0]), cmul(cconj(second[1]), row[1]))
  const first = [dot(r0), dot(r1)]
  return { first, second }
}

/** Is the two-qubit state a product state? */
export const isProduct = (amps, tol = FACTOR_TOL) => factorise(amps, tol) !== null

/**
 * The two-qubit vector for qubit q0 in state s0 and q1 in state s1. The
 * textbook writes q0 first (q0 ⊗ q1); Qiskit and this app write q1 first
 * (q1 ⊗ q0), so q0 is the rightmost character of every label.
 */
export function twoQubitState(s0, s1, order = 'textbook') {
  return order === 'qiskit' ? kronVec(s1, s0) : kronVec(s0, s1)
}

/** The 4 × 4 matrix of a one-qubit gate G on qubit q of two. */
export function gateOnQubit(G, q, order = 'textbook') {
  const firstWritten = order === 'qiskit' ? q === 1 : q === 0
  return firstWritten ? kronMat(G, GATES.I) : kronMat(GATES.I, G)
}

/** Which qubit each character of a two-qubit label names, left to right. */
export const labelQubits = (order = 'textbook') => (order === 'qiskit' ? ['q1', 'q0'] : ['q0', 'q1'])

/** The Bell state Φ+ = (|00⟩ + |11⟩)/√2. */
export const BELL = [c(R), c(0), c(0), c(R)]

/** Concurrence of a pure two-qubit state, 2|α00 α11 − α01 α10| (Wootters 1998). */
export const concurrence = (amps) => 2 * cabs(factorDet(normalise(amps)))

/** A number for display: three decimals, a real minus sign, an i for the imaginary part. */
export function fmt(x, d = 3) {
  const z = asC(x)
  const eps = 0.5 * 10 ** -d
  const num = (v) => `${v < -eps ? '−' : ''}${Math.abs(v).toFixed(d)}`
  const hasRe = Math.abs(z.re) >= eps
  const hasIm = Math.abs(z.im) >= eps
  if (!hasIm) return num(z.re)
  if (!hasRe) return `${num(z.im)}i`
  return `${num(z.re)} ${z.im < 0 ? '−' : '+'} ${Math.abs(z.im).toFixed(d)}i`
}

/** A matrix entry: 0, 1, −1, i and −i written plainly, anything else to three places. */
export function entryText(x) {
  const z = asC(x)
  if (cabs(z) < 5e-4) return '0'
  if (Math.abs(cabs(z) - 1) < 5e-4) {
    if (Math.abs(z.im) < 5e-4) return z.re > 0 ? '1' : '−1'
    if (Math.abs(z.re) < 5e-4) return z.im > 0 ? 'i' : '−i'
  }
  return fmt(z, 3)
}
