/**
 * Closed forms that check the QuTiP programs in the QTM 05 lesson
 * "Simulating Quantum Systems in QuTiP" (qutip_simulations).
 *
 * Every program the chapter prints was run in the sandboxed worker
 * (backend/app/services/executor_worker.py) with QuTiP 5.3, and every number
 * it prints is computed here a second way, without QuTiP. The chapter test
 * holds the two equal, so a figure, a worked example and a listing's output
 * cannot drift apart. Units throughout are ħ = 1: an energy is an angular
 * frequency, and time is in the units the program chose.
 *
 * Conventions match QuTiP: basis(2, 0) = |0⟩ has σz = +1, and destroy(2)
 * lowers |1⟩ to |0⟩. (QuTiP's sigmam() lowers basis(2, 0) to basis(2, 1),
 * the spin convention; the chapter's trap card is about exactly that.)
 */
import { t2Of } from '../qm/openSystems.js'

export { t2Of }

// ── a driven two-level system: H = (Δ/2)σz + (Ω/2)σx ──────────────────────

/** The generalised Rabi frequency √(Ω² + Δ²). */
export const rabiRate = (omega, delta = 0) => Math.hypot(omega, delta)

/** The two eigenenergies of H, lowest first: ∓½√(Δ² + Ω²). */
export function qubitEnergies(delta, omega) {
  const e = rabiRate(omega, delta) / 2
  return [-e, e]
}

/** |⟨1|ground⟩|², the weight of |1⟩ in the ground state of H: (1 + Δ/E)/2. */
export function groundWeightOn1(delta, omega) {
  const E = rabiRate(omega, delta)
  return E === 0 ? 0.5 : (1 + delta / E) / 2
}

/** P(1) at time t, starting in |0⟩: (Ω²/Ω_R²) sin²(Ω_R t/2). */
export function rabiP1(t, omega, delta = 0) {
  const r = rabiRate(omega, delta)
  if (r === 0) return 0
  return ((omega * omega) / (r * r)) * Math.sin((r * t) / 2) ** 2
}

/** The largest P(1) the drive reaches: Ω²/(Ω² + Δ²). */
export const rabiContrast = (omega, delta = 0) => (omega * omega) / (omega * omega + delta * delta)

/** The first time P(1) peaks: π/Ω_R. */
export const firstPeak = (omega, delta = 0) => Math.PI / rabiRate(omega, delta)

// ── a decaying qubit (mesolve with √(1/T1) a and √(1/(2Tφ)) σz) ────────────

/** P(1) of a qubit that starts in |+⟩: half of e^(−t/T1). */
export const plusExcited = (t, T1) => 0.5 * Math.exp(-t / T1)

/** ⟨X⟩ of a qubit that starts in |+⟩ with no drive: e^(−t/T2). */
export const plusCoherence = (t, T1, Tphi) => Math.exp(-t / t2Of(T1, Tphi))

// ── a damped cavity ──────────────────────────────────────────────────────

/** ⟨n⟩ of a coherent state |α⟩ leaking at rate κ: |α|² e^(−κt). */
export const cavityMeanN = (alpha, kappa, t) => alpha * alpha * Math.exp(-kappa * t)

/** The Poisson weight a coherent state |α⟩ puts on photon numbers N and up. */
export function poissonTail(alpha, N) {
  const mu = alpha * alpha
  let term = Math.exp(-mu)
  let below = 0
  for (let n = 0; n < N; n += 1) {
    below += term
    term *= mu / (n + 1)
  }
  return Math.max(0, 1 - below)
}

/** e^A for a small real matrix, by scaling and squaring a Taylor series. */
function expm(A) {
  const n = A.length
  const norm = Math.max(...A.map((row) => row.reduce((s, v) => s + Math.abs(v), 0)))
  const k = Math.max(0, Math.ceil(Math.log2(norm || 1)) + 1)
  const scale = 2 ** k
  const B = A.map((row) => row.map((v) => v / scale))
  const I = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
  const mul = (X, Y) => X.map((row) => Y[0].map((_, j) => row.reduce((s, v, m) => s + v * Y[m][j], 0)))
  let term = I
  let sum = I.map((row) => row.slice())
  for (let m = 1; m <= 30; m += 1) {
    term = mul(term, B).map((row) => row.map((v) => v / m))
    sum = sum.map((row, i) => row.map((v, j) => v + term[i][j]))
  }
  for (let s = 0; s < k; s += 1) sum = mul(sum, sum)
  return sum
}

/**
 * ⟨n⟩ of qt.coherent(N, α) for real α: QuTiP's default builds the state as
 * D(α)|0⟩ with the displacement operator exp(α a† − α a) of the truncated
 * space, so the cut changes the state, not only its tail.
 */
export function truncatedCoherentMeanN(N, alpha) {
  const G = Array.from({ length: N }, () => new Array(N).fill(0))
  for (let n = 0; n + 1 < N; n += 1) {
    const r = Math.sqrt(n + 1)
    G[n + 1][n] = alpha * r // α a†
    G[n][n + 1] = -alpha * r // −α a
  }
  const D = expm(G)
  const amps = D.map((row) => row[0])
  return amps.reduce((s, c, n) => s + n * c * c, 0)
}

// ── Jaynes-Cummings on resonance: H = g(a†σ + aσ†) ──────────────────────────

/** P(excited) from |n photons, excited⟩: cos²(g√(n + 1) t). */
export const jcExcited = (t, g, n = 0) => Math.cos(g * Math.sqrt(n + 1) * t) ** 2

/**
 * The same quantity in a cavity cut at N levels (0 to N − 1). When the cut
 * leaves no room for the photon the qubit would emit (N ≤ n + 1), the excited
 * state has nothing to couple to and stays put: the truncation error the
 * chapter warns about.
 */
export const jcExcitedTruncated = (t, g, n, N) => (N <= n + 1 ? 1 : jcExcited(t, g, n))

/** Round to 3 decimals, as the programs print. */
export const r3 = (x) => Math.round(x * 1000) / 1000
