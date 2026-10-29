/**
 * Matrices and operators: the maths of the third lesson of QTM 01,
 * Mathematical Methods for Quantum Technologies.
 *
 * Small and self-contained on purpose, like its siblings in this folder. A
 * complex number is { re, im }, a ket is an array of two complex numbers and
 * a matrix is an array of rows. Everything here is 2 × 2, because the lesson
 * is about one qubit; the functions that do not care about size (matMul,
 * adjoint, matVec) work for any square matrix.
 *
 * Every number the chapter, its figures and MatrixLab quote comes from here,
 * and the chapter test and the lab test pin them.
 */

// ── complex numbers ─────────────────────────────────────────────────────

export const C = (re, im = 0) => ({ re, im })
export const toC = (z) => (typeof z === 'number' ? C(z, 0) : z)
export const cadd = (a, b) => C(a.re + b.re, a.im + b.im)
export const csub = (a, b) => C(a.re - b.re, a.im - b.im)
export const cmul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
export const conj = (z) => C(z.re, -z.im)
export const cscale = (z, s) => C(z.re * s, z.im * s)
export const cabs2 = (z) => z.re * z.re + z.im * z.im
export const cabs = (z) => Math.sqrt(cabs2(z))
export function cdiv(a, b) {
  const d = cabs2(b)
  return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d)
}
/** The principal square root of a complex number. */
export function csqrt(z) {
  const r = cabs(z)
  const re = Math.sqrt(Math.max(0, (r + z.re) / 2))
  const im = Math.sqrt(Math.max(0, (r - z.re) / 2))
  return C(re, z.im < 0 ? -im : im)
}
export const expi = (rad) => C(Math.cos(rad), Math.sin(rad))

// ── matrices ────────────────────────────────────────────────────────────

/** A matrix from rows of numbers or complex numbers. */
export const mat = (rows) => rows.map((row) => row.map(toC))

const R = Math.SQRT1_2

export const I2 = mat([[1, 0], [0, 1]])
export const X = mat([[0, 1], [1, 0]])
export const Y = mat([[0, C(0, -1)], [C(0, 1), 0]])
export const Z = mat([[1, 0], [0, -1]])
export const H = mat([[R, R], [R, -R]])
export const S = mat([[1, 0], [0, C(0, 1)]])
export const T = mat([[1, 0], [0, expi(Math.PI / 4)]])

/** A turn of the plane by θ degrees: real, unitary, not Hermitian. */
export function rotation(thetaDeg) {
  const t = (thetaDeg * Math.PI) / 180
  return mat([[Math.cos(t), -Math.sin(t)], [Math.sin(t), Math.cos(t)]])
}

/** The symmetric matrix the chapter finds eigenvalues of by hand. */
export const SYM = mat([[2, 1], [1, 2]])
/** The matrix the adjoint part takes apart. */
export const SAMPLE = mat([[1, C(0, 2)], [3, 4]])
/** A stretch and a shear: not unitary, used to show what unitarity forbids. */
export const STRETCH = mat([[1.5, 0], [0, 0.5]])
export const SHEAR = mat([[1, 1], [0, 1]])

export const GATES = { I: I2, X, Y, Z, H, S, T }
export const PAULIS = { I: I2, X, Y, Z }

export const matVec = (A, v) => A.map((row) => row.reduce((s, a, j) => cadd(s, cmul(a, toC(v[j]))), C(0)))
export const matMul = (A, B) => A.map((row) => B[0].map((_, j) => row.reduce((s, a, k) => cadd(s, cmul(a, B[k][j])), C(0))))
export const matAdd = (A, B) => A.map((row, i) => row.map((a, j) => cadd(a, B[i][j])))
export const matSub = (A, B) => A.map((row, i) => row.map((a, j) => csub(a, B[i][j])))
export const matScale = (A, s) => A.map((row) => row.map((a) => cmul(a, toC(s))))
export const transpose = (A) => A[0].map((_, j) => A.map((row) => row[j]))
export const conjugate = (A) => A.map((row) => row.map(conj))
/** A†: transpose, then take the complex conjugate of every entry. */
export const adjoint = (A) => conjugate(transpose(A))
export const trace = (A) => A.reduce((s, row, i) => cadd(s, row[i]), C(0))
export const det2 = (A) => csub(cmul(A[0][0], A[1][1]), cmul(A[0][1], A[1][0]))

/** The largest entry-by-entry distance between two matrices (or kets). */
export function maxDiff(A, B) {
  const a = A.flat()
  const b = B.flat()
  return a.reduce((m, z, i) => Math.max(m, cabs(csub(toC(z), toC(b[i])))), 0)
}

export const isHermitian = (A, tol = 1e-9) => maxDiff(A, adjoint(A)) < tol
export const identity = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => C(i === j ? 1 : 0)))
export const isUnitary = (A, tol = 1e-9) => maxDiff(matMul(adjoint(A), A), identity(A.length)) < tol
export const commutator = (A, B) => matSub(matMul(A, B), matMul(B, A))
export const commutes = (A, B, tol = 1e-9) => maxDiff(matMul(A, B), matMul(B, A)) < tol

/** Row i of A times the column v, as the two products and their sum. */
export function rowTimesColumn(A, v, i) {
  const terms = A[i].map((a, j) => cmul(a, toC(v[j])))
  return { terms, sum: terms.reduce(cadd, C(0)) }
}

// ── kets ────────────────────────────────────────────────────────────────

export const ket = (alpha, beta) => [toC(alpha), toC(beta)]
export const KET0 = ket(1, 0)
export const KET1 = ket(0, 1)
export const PLUS = ket(R, R)
export const MINUS = ket(R, -R)
export const PLUS_I = ket(R, C(0, R))
export const MINUS_I = ket(R, C(0, -R))
/** The worked example's state, 0.6|0⟩ + 0.8|1⟩. */
export const SIX_EIGHT = ket(0.6, 0.8)

export const STATES = {
  '|0⟩': KET0,
  '|1⟩': KET1,
  '|+⟩': PLUS,
  '|−⟩': MINUS,
  '|+i⟩': PLUS_I,
  '|−i⟩': MINUS_I,
}

/** ⟨φ|ψ⟩: conjugate the left one. */
export const inner = (phi, psi) => phi.reduce((s, a, i) => cadd(s, cmul(conj(toC(a)), toC(psi[i]))), C(0))
export const norm = (psi) => Math.sqrt(inner(psi, psi).re)
export function normalise(psi) {
  const n = norm(psi)
  return n > 0 ? psi.map((z) => cscale(toC(z), 1 / n)) : psi
}

/** ⟨ψ|A|ψ⟩, a complex number in general and a real one for Hermitian A. */
export const expectation = (A, psi) => inner(psi, matVec(A, psi))

// ── eigenvalues and eigenvectors ────────────────────────────────────────

/** λ² − (tr A)λ + det A = 0, the characteristic equation of a 2 × 2. */
export function characteristic(A) {
  return { trace: trace(A), det: det2(A) }
}

/**
 * The two eigenvalues of a 2 × 2 from the quadratic formula, sorted by real
 * part and then imaginary part, largest first.
 */
export function eigenvalues(A) {
  const { trace: t, det: d } = characteristic(A)
  const disc = csqrt(csub(cmul(t, t), cscale(d, 4)))
  const l1 = cscale(cadd(t, disc), 0.5)
  const l2 = cscale(csub(t, disc), 0.5)
  return sortValues([l1, l2])
}

function sortValues(ls) {
  return [...ls].sort((a, b) => (Math.abs(b.re - a.re) > 1e-9 ? b.re - a.re : b.im - a.im))
}

/** Fix the phase so the first nonzero entry is real and positive. */
function tidy(v) {
  const n = normalise(v)
  const lead = cabs(n[0]) > 1e-9 ? n[0] : n[1]
  const phase = cscale(conj(lead), 1 / cabs(lead))
  return n.map((z) => cmul(z, phase))
}

/**
 * Eigenpairs [{ value, vector }] of a 2 × 2, largest eigenvalue first. A
 * matrix with only one eigen-direction (a shear) reports `defective: true`
 * and the same direction twice.
 */
export function eigen(A, tol = 1e-9) {
  const [a, b] = A[0]
  const [c, d] = A[1]
  if (cabs(b) < tol && cabs(c) < tol) {
    const pairs = [{ value: a, vector: KET0 }, { value: d, vector: KET1 }]
    const sorted = sortValues([a, d])
    const out = sorted[0] === a ? pairs : [pairs[1], pairs[0]]
    return { pairs: out, defective: false }
  }
  const pairs = eigenvalues(A).map((value) => {
    const v = cabs(b) >= tol ? [b, csub(value, a)] : [csub(value, d), c]
    return { value, vector: tidy(v) }
  })
  const defective = maxDiff(pairs[0].vector, pairs[1].vector) < 1e-6
  return { pairs, defective }
}

/**
 * f(A) = Σ f(λ) |v⟩⟨v| for a Hermitian 2 × 2, from its eigenpairs. f takes
 * and returns a complex number { re, im }. Only for Hermitian A, whose
 * eigenvectors are orthonormal; the chapter's part 06 uses it for A² and
 * for e^{−iHt}.
 */
export function hermitianFunction(A, f) {
  const { pairs } = eigen(A)
  let out = mat([[0, 0], [0, 0]])
  for (const { value, vector } of pairs) {
    const fv = f(value)
    const outer = vector.map((x) => vector.map((y) => cmul(fv, cmul(x, conj(y)))))
    out = matAdd(out, outer)
  }
  return out
}

/** Is v an eigenvector of A? Returns λ if so, else null. */
export function eigenvalueOf(A, v, tol = 1e-9) {
  const Av = matVec(A, v)
  const k = cabs(v[0]) > tol ? 0 : 1
  const lambda = cdiv(Av[k], toC(v[k]))
  return maxDiff(Av, v.map((z) => cmul(lambda, toC(z)))) < tol ? lambda : null
}

/**
 * The expectation value as a weighted average: for each eigenpair, the
 * probability p = |⟨v|ψ⟩|² of reading λ. Sum λ p over the pairs gives ⟨ψ|A|ψ⟩.
 */
export function readings(A, psi) {
  const { pairs } = eigen(A)
  const rows = pairs.map(({ value, vector }) => ({ value: value.re, vector, p: cabs2(inner(vector, psi)) }))
  return { rows, mean: rows.reduce((s, r) => s + r.value * r.p, 0) }
}

/** The state cos θ|0⟩ + sin θ|1⟩, a real unit arrow at angle θ degrees. */
export function realState(thetaDeg) {
  const t = (thetaDeg * Math.PI) / 180
  return ket(Math.cos(t), Math.sin(t))
}

/** A real 2 × 2 acting on a real arrow (x, y): what the plane figures draw. */
export function applyReal(A, [x, y]) {
  return [A[0][0].re * x + A[0][1].re * y, A[1][0].re * x + A[1][1].re * y]
}

// ── the Pauli multiplication table ──────────────────────────────────────

/**
 * PQ for two Paulis as a phase times a Pauli: XY = iZ, YX = −iZ, and so on.
 * Returns { phase, name } with phase one of 1, −1, i, −i (as a complex
 * number) found by comparing the product with each Pauli.
 */
export function pauliProduct(p, q) {
  const M = matMul(PAULIS[p], PAULIS[q])
  for (const name of ['I', 'X', 'Y', 'Z']) {
    for (const phase of [C(1), C(-1), C(0, 1), C(0, -1)]) {
      if (maxDiff(M, matScale(PAULIS[name], phase)) < 1e-9) return { phase, name }
    }
  }
  return null
}

export function phaseLabel(phase) {
  if (phase.re > 0.5) return ''
  if (phase.re < -0.5) return '−'
  return phase.im > 0 ? 'i' : '−i'
}

// ── formatting ──────────────────────────────────────────────────────────

/** A real number to d places with a real minus sign, and no "−0.000". */
export function fmt(x, d = 3) {
  const tiny = 0.5 * 10 ** -d
  const v = Math.abs(x) < tiny ? 0 : x
  return `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`
}

/** A complex number as "a", "bi" or "a + bi". */
export function fmtC(z, d = 3) {
  const w = toC(z)
  const tiny = 0.5 * 10 ** -d
  const re = Math.abs(w.re) < tiny ? 0 : w.re
  const im = Math.abs(w.im) < tiny ? 0 : w.im
  if (im === 0) return fmt(re, d)
  if (re === 0) return `${fmt(im, d)}i`
  return `${fmt(re, d)} ${im < 0 ? '−' : '+'} ${Math.abs(im).toFixed(d)}i`
}

export const fmtKet = (v, d = 3) => `(${fmtC(v[0], d)}, ${fmtC(v[1], d)})`
