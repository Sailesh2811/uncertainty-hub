/**
 * Measuring Entanglement, QTM 04 Classical and Quantum Information Theory
 * (AICTE syllabus line: "Entanglement and its measures").
 *
 * The teaching module behind the chapter, its figures and its lab. Every
 * number the chapter quotes comes from here, and
 * EntanglementMeasuresChapter.test.jsx / EntanglementMeasureLab.test.jsx pin
 * them.
 *
 * Built on lib/quantum/densityMatrix.js, the numerics of the whole course, so
 * the partial trace, the partial transpose, the entropies and the channels
 * are the ones the quantum_entropy and quantum_channels lessons already use.
 * Its conventions hold here too: two qubits with A as the left factor (the
 * high bit of the index), entropies in bits, fidelity squared.
 *
 * Measures, all for two qubits:
 *   - entanglement entropy E(ψ) = S(ρ_A) for a pure pair;
 *   - the partial transpose spectrum, the negativity N = Σ|negative λ| and
 *     the log-negativity log₂(1 + 2N) (Vidal and Werner 2002);
 *   - the concurrence C = max(0, λ1 − λ2 − λ3 − λ4) and the entanglement of
 *     formation h((1 + √(1 − C²))/2) (Wootters 1998);
 *   - the largest CHSH value 2√(m1 + m2) (Horodecki, Horodecki and
 *     Horodecki 1995);
 *   - one round of the BBPSSW recurrence for Werner pairs (Bennett et al.
 *     1996).
 */
import {
  KETS, PAIRS, kron, PAULI, densityOf, hermitianEigen, matMul, identity, matAdd, matScale, partialTrace,
  partialTranspose, spectrum, vonNeumann, binaryEntropy, sqrtPsd, applyToA, krausOf, applyUnitary,
  ketKron, probabilityOf, schmidtPair, mixEnsemble, applyKraus,
} from '../quantum/densityMatrix.js'

export { PAIRS, KETS, densityOf, partialTrace, partialTranspose, vonNeumann, binaryEntropy, schmidtPair }

const cx = (re, im = 0) => [re, im]
const S2 = Math.SQRT1_2

export const deg = (d) => (d * Math.PI) / 180

// ── states ──────────────────────────────────────────────────────────────────

/** |Φ+⟩⟨Φ+|. */
export const phiPlus = () => densityOf(PAIRS['Φ+'])

/** cos(θ/2)|00⟩ + sin(θ/2)|11⟩ as a density matrix: product at 0, Φ+ at 90°. */
export const partialPair = (theta) => densityOf(schmidtPair(theta))

/** |00⟩ or |11⟩ by a fair coin: perfectly correlated, and separable. */
export const classicalCoins = () => mixEnsemble([
  { p: 0.5, psi: ketKron(KETS['|0>'], KETS['|0>']) },
  { p: 0.5, psi: ketKron(KETS['|1>'], KETS['|1>']) },
])

/** |0⟩|+⟩: a product state. */
export const productState = () => densityOf(ketKron(KETS['|0>'], KETS['|+>']))

/**
 * The Werner pair of visibility v: v |Φ+⟩⟨Φ+| + (1 − v) I/4. Werner's 1989
 * paper wrote it around the singlet Ψ−; a local unitary turns one form into
 * the other, so every measure here is the same for both.
 */
export function werner(v) {
  return matAdd(matScale(phiPlus(), v), matScale(identity(4), (1 - v) / 4))
}

/** Φ+ with amplitude damping of strength p on qubit A. */
export const dampedHalf = (p) => applyToA(phiPlus(), krausOf('amp_damping', p))

/** Φ+ with depolarizing noise of strength p on qubit A: the Werner pair v = 1 − p. */
export const depolarisedHalf = (p) => applyToA(phiPlus(), krausOf('depolarizing', p))

// ── separability tests and measures ─────────────────────────────────────────

/** Eigenvalues of the partial transpose on B, smallest first. */
export function ptEigenvalues(rho) {
  return spectrum(partialTranspose(rho, 'B')).slice().sort((a, b) => a - b)
}

/** N(ρ): the sum of the sizes of the negative eigenvalues of the partial transpose. */
export function negativity(rho) {
  return ptEigenvalues(rho).reduce((s, l) => (l < 0 ? s - l : s), 0)
}

/** E_N = log₂ ‖ρ^TB‖₁ = log₂(1 + 2N). */
export const logNegativity = (rho) => Math.log2(1 + 2 * negativity(rho))

/** True when the partial transpose has no negative eigenvalue (to tol). */
export const isPpt = (rho, tol = 1e-9) => ptEigenvalues(rho)[0] > -tol

/** For a pure pair, S(ρ_A) in ebits. */
export const entanglementEntropy = (rho) => vonNeumann(partialTrace(rho, 'A'))

const conj = (A) => A.map((row) => row.map(([re, im]) => [re, -im]))
const YY = kron(PAULI.Y, PAULI.Y)

/**
 * The square roots of the eigenvalues of √ρ ρ̃ √ρ, largest first, where
 * ρ̃ = (Y ⊗ Y) ρ* (Y ⊗ Y) is the spin-flipped state.
 */
export function woottersLambdas(rho) {
  const tilde = matMul(matMul(YY, conj(rho)), YY)
  const r = sqrtPsd(rho)
  return spectrum(matMul(matMul(r, tilde), r))
    .map((v) => Math.sqrt(Math.max(0, v)))
    .sort((a, b) => b - a)
}

/** Wootters' concurrence C = max(0, λ1 − λ2 − λ3 − λ4). */
export function concurrence(rho) {
  const [l1, l2, l3, l4] = woottersLambdas(rho)
  return Math.max(0, l1 - l2 - l3 - l4)
}

/** Entanglement of formation from the concurrence: h((1 + √(1 − C²))/2). */
export const eofFromC = (C) => binaryEntropy((1 + Math.sqrt(Math.max(0, 1 - C * C))) / 2)

export const entanglementOfFormation = (rho) => eofFromC(concurrence(rho))

// ── Bell-type quantities ────────────────────────────────────────────────────

const SIGMAS = [PAULI.X, PAULI.Y, PAULI.Z]
const trProd = (A, B) => {
  let t = 0
  for (let i = 0; i < A.length; i += 1) for (let k = 0; k < A.length; k += 1) {
    t += A[i][k][0] * B[k][i][0] - A[i][k][1] * B[k][i][1]
  }
  return t
}

/** The correlation matrix T_ij = Tr ρ (σi ⊗ σj). */
export function correlationMatrix(rho) {
  return SIGMAS.map((a) => SIGMAS.map((b) => trProd(rho, kron(a, b))))
}

/**
 * The largest CHSH value any choice of measurements reaches on ρ:
 * 2√(m1 + m2), with m1, m2 the two largest eigenvalues of TᵀT
 * (Horodecki, Horodecki and Horodecki 1995).
 */
export function chshMax(rho) {
  const T = correlationMatrix(rho)
  const M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => cx(T[0][i] * T[0][j] + T[1][i] * T[1][j] + T[2][i] * T[2][j])))
  const m = hermitianEigen(M).values.slice().sort((a, b) => b - a)
  return 2 * Math.sqrt(Math.max(0, m[0] + m[1]))
}

/** F = ⟨Φ+|ρ|Φ+⟩. */
export const fidelityPhiPlus = (rho) => probabilityOf(rho, PAIRS['Φ+'])

/**
 * The fidelity witness W = I/2 − |Φ+⟩⟨Φ+|: Tr(Wρ) = 1/2 − F. Every separable
 * state has F ≤ 1/2, so a negative value certifies entanglement.
 */
export const witnessValue = (rho) => 0.5 - fidelityPhiPlus(rho)

/** Werner thresholds: entangled above 1/3, CHSH violation above 1/√2. */
export const WERNER_ENTANGLED = 1 / 3
export const WERNER_CHSH = S2
/** Werner's local model covers every projective measurement up to v = 1/2. */
export const WERNER_LOCAL_MODEL = 0.5

/** The closed forms for the Werner pair, which the general functions must reproduce. */
export function wernerClosedForms(v) {
  return {
    ptMin: (1 - 3 * v) / 4,
    negativity: Math.max(0, (3 * v - 1) / 4),
    concurrence: Math.max(0, (3 * v - 1) / 2),
    fidelity: (1 + 3 * v) / 4,
    chsh: 2 * Math.SQRT2 * v,
  }
}

// ── LOCC ────────────────────────────────────────────────────────────────────

const H1 = [[cx(S2), cx(S2)], [cx(S2), cx(-S2)]]

/** The local operations the LOCC figure applies to qubit A. */
export const LOCAL_OPS = {
  none: { label: 'Nothing' },
  unitary: { label: 'Hadamard on A' },
  depolarize: { label: 'Depolarize A, p = 0.5' },
  measure: { label: 'Measure A in Z' },
}

/** Apply one of LOCAL_OPS to qubit A of ρ. */
export function applyLocal(rho, op) {
  if (op === 'unitary') return applyUnitary(rho, kron(H1, identity(2)))
  if (op === 'depolarize') return applyToA(rho, krausOf('depolarizing', 0.5))
  if (op === 'measure') {
    const P0 = [[cx(1), cx(0)], [cx(0), cx(0)]]
    const P1 = [[cx(0), cx(0)], [cx(0), cx(1)]]
    return applyKraus(rho, [kron(P0, identity(2)), kron(P1, identity(2))])
  }
  return rho
}

/**
 * The Procrustean filter on cos(θ/2)|00⟩ + sin(θ/2)|11⟩ (θ ≤ 90°): Alice
 * applies diag(tan(θ/2), 1). It succeeds with probability 2 sin²(θ/2) and
 * then leaves Φ+; on failure the pair is |00⟩. The average entanglement
 * afterwards is the success probability, never more than E before.
 */
export function filterOnce(theta) {
  const s = Math.sin(theta / 2)
  const success = 2 * s * s
  const before = binaryEntropy(Math.cos(theta / 2) ** 2)
  return { success, before, afterAverage: success * 1 + (1 - success) * 0 }
}

// ── distillation ────────────────────────────────────────────────────────────

/**
 * One round of the BBPSSW recurrence on two Werner pairs of fidelity F
 * (Bennett, Brassard, Popescu, Schumacher, Smolin and Wootters 1996).
 * Each side applies a CNOT from its half of pair 1 to its half of pair 2,
 * both measure pair 2 in Z and keep pair 1 when they agree. Twirling the
 * kept pair back to Werner form gives
 *   success = F² + 2F(1 − F)/3 + 5((1 − F)/3)²
 *   F′ = (F² + ((1 − F)/3)²) / success.
 */
export function bbpsswRound(F) {
  const e = (1 - F) / 3
  const success = F * F + (2 * F * (1 - F)) / 3 + 5 * e * e
  return { F: (F * F + e * e) / success, success }
}

/**
 * Rounds of BBPSSW from fidelity F0. `yield` is the number of pairs kept
 * per starting pair: each round consumes two pairs and keeps one when it
 * succeeds.
 */
export function distill(F0, rounds) {
  const out = [{ round: 0, F: F0, success: 1, yield: 1 }]
  let F = F0
  let y = 1
  for (let r = 1; r <= rounds; r += 1) {
    const step = bbpsswRound(F)
    F = step.F
    y *= step.success / 2
    out.push({ round: r, F, success: step.success, yield: y })
  }
  return out
}

/** The Werner visibility of a pair with fidelity F to Φ+: F = (1 + 3v)/4. */
export const visibilityOfF = (F) => (4 * F - 1) / 3

// ── one summary for figures and the lab ─────────────────────────────────────

/** Every measure of one two-qubit state, for a readout. */
export function measuresOf(rho) {
  const pt = ptEigenvalues(rho)
  const C = concurrence(rho)
  return {
    pt,
    negativity: negativity(rho),
    logNegativity: logNegativity(rho),
    concurrence: C,
    eof: eofFromC(C),
    fidelity: fidelityPhiPlus(rho),
    chsh: chshMax(rho),
    entropyA: vonNeumann(partialTrace(rho, 'A')),
    entropyAB: vonNeumann(rho),
    entangled: pt[0] < -1e-9,
  }
}
