/**
 * The Postulates in Dirac Notation: the teaching module behind the first
 * lesson of QTM 02, Principles of Quantum Mechanics.
 *
 * States are arrays of complex numbers { re, im } (the convention of
 * lib/toolkit/matricesAndOperators.js, whose helpers this reuses), and
 * observables are square matrices of them. Units: ħ = 1, so an energy is an
 * angular frequency, and the evolution examples use ω = 2π per microsecond
 * (1 MHz), with time in microseconds.
 *
 * Every number the chapter, its figures, the lab and the quiz quote comes
 * from here; PostulatesChapter.test.jsx and PostulatesLab.test.jsx pin them.
 */
import {
  C, toC, cadd, cmul, conj, cscale, cabs, cabs2, expi, mat, matVec, matMul, matSub, adjoint,
  inner, X, Y, Z,
} from '../toolkit/matricesAndOperators.js'
import { hermitianEigen, seededRng } from '../quantum/tomography.js'

export { C, inner, X, Y, Z, seededRng }

const EPS = 1e-9
const R2 = Math.SQRT1_2

// ── states ──────────────────────────────────────────────────────────────────

export const vec = (...xs) => xs.map(toC)

/** The bra's entries: the complex conjugates of the ket's. */
export const bra = (psi) => psi.map((z) => conj(toC(z)))

export const norm = (psi) => Math.sqrt(psi.reduce((s, z) => s + cabs2(toC(z)), 0))

export function normalise(psi) {
  const n = norm(psi)
  return psi.map((z) => cscale(toC(z), 1 / n))
}

/** cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩, angles in degrees (the Bloch angles). */
export function qubitState(thetaDeg, phiDeg) {
  const t = (thetaDeg * Math.PI) / 360
  return [C(Math.cos(t)), cscale(expi((phiDeg * Math.PI) / 180), Math.sin(t))]
}

/** The worked state of part 01: (3|0⟩ + 4i|1⟩)/5. */
export const PSI_EXAMPLE = [C(0.6), C(0, 0.8)]

export const KETS = {
  zero: vec(1, 0),
  one: vec(0, 1),
  plus: vec(R2, R2),
  minus: vec(R2, -R2),
  plusI: [C(R2), C(0, R2)],
}

/** Probability of finding psi in phi: |⟨φ|ψ⟩|². */
export const overlap2 = (phi, psi) => cabs2(inner(phi, psi))

/** Multiply every entry by e^{iγ}: a global phase. */
export const globalPhase = (psi, gammaRad) => psi.map((z) => cmul(expi(gammaRad), toC(z)))

// ── observables ─────────────────────────────────────────────────────────────

/** The chapter's observable A, eigenvalues 2 and −3. */
export const A_OBS = mat([[1, 2], [2, -2]])

/** Spin one, ħ = 1: Sz and Sx. */
export const SZ1 = mat([[1, 0, 0], [0, 0, 0], [0, 0, -1]])
export const SX1 = mat([[0, R2, 0], [R2, 0, R2], [0, R2, 0]])
/** A three-level observable with a repeated eigenvalue: +1 twice, −1 once. */
export const D_OBS = mat([[1, 0, 0], [0, 1, 0], [0, 0, -1]])

export const QUTRIT_STATES = {
  ground: { label: '|0⟩', psi: vec(1, 0, 0) },
  tilted: { label: '(|0⟩ + |1⟩ + √2|2⟩)/2', psi: vec(0.5, 0.5, R2) },
  even: { label: '(|0⟩ + |1⟩ + |2⟩)/√3', psi: vec(1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)) },
}

export const OBSERVABLES = {
  qubit: { Z: { label: 'Z', m: Z }, X: { label: 'X', m: X }, Y: { label: 'Y', m: Y }, A: { label: 'A', m: A_OBS } },
  qutrit: { Sz: { label: 'Sz', m: SZ1 }, Sx: { label: 'Sx', m: SX1 }, D: { label: 'D', m: D_OBS } },
}

const toPair = (z) => [z.re, z.im]
const fromPair = ([re, im]) => C(re, im)

/** Fix the phase so the first entry that is not zero is real and positive. */
function tidy(v) {
  const lead = v.find((z) => cabs(z) > 1e-7)
  if (!lead) return v
  const ph = cscale(conj(lead), 1 / cabs(lead))
  return v.map((z) => cmul(z, ph))
}

/**
 * Eigenpairs of a Hermitian matrix, largest eigenvalue first, each vector
 * normalised with its leading entry real and positive.
 */
export function eigenpairs(A) {
  const { values, vectors } = hermitianEigen(A.map((row) => row.map((z) => toPair(toC(z)))))
  return values.map((value, k) => ({
    value: Math.abs(value) < EPS ? 0 : value,
    vector: tidy(vectors.map((row) => fromPair(row[k]))),
  }))
}

/**
 * The spectrum grouped by eigenvalue: [{ value, vectors, projector }]. A
 * repeated eigenvalue gets every one of its eigenvectors, and its projector
 * is the sum of their outer products.
 */
export function spectrum(A, tol = 1e-7) {
  const groups = []
  for (const { value, vector } of eigenpairs(A)) {
    const g = groups.find((x) => Math.abs(x.value - value) < tol)
    if (g) g.vectors.push(vector)
    else groups.push({ value, vectors: [vector] })
  }
  return groups.map((g) => ({ ...g, projector: projectorOf(g.vectors) }))
}

/** Σ |v⟩⟨v| over orthonormal vectors. */
export function projectorOf(vectors) {
  const n = vectors[0].length
  const P = Array.from({ length: n }, () => Array.from({ length: n }, () => C(0)))
  for (const v of vectors) {
    for (let i = 0; i < n; i += 1) for (let j = 0; j < n; j += 1) P[i][j] = cadd(P[i][j], cmul(v[i], conj(v[j])))
  }
  return P
}

/** Σ λ P: the spectral decomposition put back together. */
export function fromSpectrum(groups) {
  const n = groups[0].projector.length
  let out = Array.from({ length: n }, () => Array.from({ length: n }, () => C(0)))
  for (const g of groups) out = out.map((row, i) => row.map((z, j) => cadd(z, cscale(g.projector[i][j], g.value))))
  return out
}

export function isHermitian(A, tol = 1e-9) {
  const D = matSub(A, adjoint(A))
  return D.every((row) => row.every((z) => cabs(z) < tol))
}

// ── measurement ─────────────────────────────────────────────────────────────

/**
 * The Born rule and the projection postulate. For each distinct outcome a:
 * p(a) = ⟨ψ|P_a|ψ⟩, and the state after reading a is P_a|ψ⟩/√p(a) (null when
 * p(a) is zero, since that outcome never happens).
 */
export function outcomes(A, psi) {
  const s = normalise(psi.map(toC))
  return spectrum(A).map((g) => {
    const Ps = matVec(g.projector, s)
    const p = Math.max(0, inner(s, Ps).re)
    return { value: g.value, vectors: g.vectors, p, post: p > EPS ? tidy(Ps.map((z) => cscale(z, 1 / Math.sqrt(p)))) : null }
  })
}

/** ⟨ψ|A|ψ⟩, which is real for a Hermitian A. */
export const expectation = (A, psi) => inner(psi, matVec(A, psi)).re

/** ⟨A²⟩ − ⟨A⟩². */
export function variance(A, psi) {
  const m = expectation(A, psi)
  return Math.max(0, expectation(matMul(A, A), psi) - m * m)
}

export const spread = (A, psi) => Math.sqrt(variance(A, psi))

/** Draw one outcome with a uniform number u in [0, 1). Returns its index. */
export function pickOutcome(list, u) {
  let acc = 0
  for (let i = 0; i < list.length; i += 1) {
    acc += list[i].p
    if (u < acc) return i
  }
  for (let i = list.length - 1; i >= 0; i -= 1) if (list[i].p > EPS) return i
  return list.length - 1
}

// ── commutators and uncertainty ─────────────────────────────────────────────

export const commutator = (A, B) => matSub(matMul(A, B), matMul(B, A))

export function commute(A, B, tol = 1e-9) {
  return commutator(A, B).every((row) => row.every((z) => cabs(z) < tol))
}

/**
 * Robertson's relation ΔA ΔB ≥ ½|⟨[A, B]⟩|, as the two sides for one state.
 */
export function robertson(A, B, psi) {
  const da = spread(A, psi)
  const db = spread(B, psi)
  const c = inner(psi, matVec(commutator(A, B), psi))
  return { dA: da, dB: db, product: da * db, bound: 0.5 * cabs(c) }
}

/** ΔX ΔY and its bound |⟨Z⟩| at Bloch angles (θ, φ), in closed form. */
export function xyUncertainty(thetaDeg, phiDeg) {
  const s = Math.sin((thetaDeg * Math.PI) / 180)
  const cp = Math.cos((phiDeg * Math.PI) / 180)
  const sp = Math.sin((phiDeg * Math.PI) / 180)
  const product = Math.sqrt(Math.max(0, (1 - s * s * cp * cp) * (1 - s * s * sp * sp)))
  return { product, bound: Math.abs(Math.cos((thetaDeg * Math.PI) / 180)) }
}

// ── time evolution ──────────────────────────────────────────────────────────

/** One microsecond of a 1 MHz frequency: ω = 2π rad per µs. */
export const OMEGA = 2 * Math.PI

/** U(t) = e^{−iHt} (ħ = 1), from the eigenpairs of H. */
export function evolution(H, t) {
  const n = H.length
  let U = Array.from({ length: n }, () => Array.from({ length: n }, () => C(0)))
  for (const { value, vector } of eigenpairs(H)) {
    const ph = expi(-value * t)
    U = U.map((row, i) => row.map((z, j) => cadd(z, cmul(ph, cmul(vector[i], conj(vector[j]))))))
  }
  return U
}

export const evolve = (H, t, psi) => matVec(evolution(H, t), psi)

/** H = (ω/2) M for an observable M: the Hamiltonians of part 06 and the lab. */
export const hamiltonian = (M, omega = OMEGA) => M.map((row) => row.map((z) => cscale(toC(z), omega / 2)))

export function isUnitary(U, tol = 1e-9) {
  const P = matMul(adjoint(U), U)
  return P.every((row, i) => row.every((z, j) => cabs(cadd(z, C(i === j ? -1 : 0))) < tol))
}

// ── continuous bases ────────────────────────────────────────────────────────

/** The box state ψ(x) = √2 sin(πx) on 0 ≤ x ≤ 1. */
export const boxPsi = (x) => (x < 0 || x > 1 ? 0 : Math.SQRT2 * Math.sin(Math.PI * x))

/** ∫ |ψ|² from a to b for the box state: [x − sin(2πx)/(2π)] from a to b. */
export function boxProbability(a, b) {
  const F = (x) => {
    const y = Math.min(1, Math.max(0, x))
    return y - Math.sin(2 * Math.PI * y) / (2 * Math.PI)
  }
  return F(b) - F(a)
}

/** ⟨x⟩ = ½, ⟨x²⟩ = ⅓ − 1/(2π²), so Δx = √(1/12 − 1/(2π²)); Δp = πħ. */
export const BOX = {
  meanX: 0.5,
  deltaX: Math.sqrt(1 / 12 - 1 / (2 * Math.PI ** 2)),
  deltaP: Math.PI,
}

/** Gaussian packet centred at x0 with Δx = σ: |ψ|² is a normal density. */
export const gaussianDensity = (x, x0, sigma) => Math.exp(-((x - x0) ** 2) / (2 * sigma * sigma)) / (sigma * Math.sqrt(2 * Math.PI))

/** erf by Abramowitz and Stegun 7.1.26, error below 1.5 × 10⁻⁷. */
export function erf(x) {
  const s = Math.sign(x)
  const a = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * a)
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)
  return s * y
}

export function gaussianProbability(a, b, x0, sigma) {
  const F = (x) => 0.5 * (1 + erf((x - x0) / (sigma * Math.SQRT2)))
  return F(b) - F(a)
}

/** A Gaussian packet has Δx Δp = ħ/2 exactly: Δp = 1/(2σ) with ħ = 1. */
export const gaussianDeltaP = (sigma) => 1 / (2 * sigma)

// ── composite systems ───────────────────────────────────────────────────────

/** |a⟩ ⊗ |b⟩ for two vectors. */
export function kron(a, b) {
  const out = []
  for (const x of a) for (const y of b) out.push(cmul(toC(x), toC(y)))
  return out
}

export const TWO_QUBIT_STATES = {
  bell: { label: '(|00⟩ + |11⟩)/√2', psi: vec(R2, 0, 0, R2) },
  three: { label: '(|00⟩ + |01⟩ + |10⟩)/√3', psi: vec(1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3), 0) },
  product: { label: '|+⟩|0⟩', psi: kron(KETS.plus, KETS.zero) },
}

/**
 * Measure the left qubit of a two-qubit state in Z. Returns p(a) =
 * ⟨ψ|(P_a ⊗ I)|ψ⟩ and the right qubit's state afterwards.
 */
export function measureLeft(psi, a) {
  const keep = a === 0 ? [psi[0], psi[1]] : [psi[2], psi[3]]
  const p = keep.reduce((s, z) => s + cabs2(toC(z)), 0)
  return { p, right: p > EPS ? tidy(keep.map((z) => cscale(toC(z), 1 / Math.sqrt(p)))) : null }
}
