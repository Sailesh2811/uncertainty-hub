/**
 * Quantum Measurement Theory, QTM 08 Introduction to Quantum Sensing.
 *
 * The teaching module behind MeasurementTheoryChapter.jsx and
 * MeasurementTheoryLab.jsx. Every number the chapter, the lab and the quiz
 * quote comes from here, and the chapter and lab tests pin them.
 *
 * Conventions. Qubit states are real and live on the x-z circle of the Bloch
 * sphere: a state at Bloch angle θ (from |0⟩) is cos(θ/2)|0⟩ + sin(θ/2)|1⟩.
 * Two such states θ apart have overlap |⟨ψ1|ψ2⟩| = cos(θ/2). A meter reading
 * x of σz is Gaussian about +1 (for |0⟩) or −1 (for |1⟩) with spread σ.
 *
 * Sections:
 *  - telling two states apart: Helstrom, a Z guess, unambiguous discrimination,
 *    and the trine, where a three-outcome POVM beats every projective guess;
 *  - the Gaussian meter: Kraus operators, Bayes update, the coherence factor;
 *  - continuous measurement as many weak steps, seeded trajectories;
 *  - the standard quantum limit for a free mass;
 *  - repeatability: QND against a non-commuting Hamiltonian.
 */
import { seededRng } from '../quantum/densityMatrix.js'
import { normalCdf, gaussian } from '../toolkit/statisticsNoise.js'

export { seededRng }

/** CODATA 2018 reduced Planck constant, J s. */
export const HBAR = 1.054571817e-34

export const deg = (d) => (d * Math.PI) / 180

// ── telling two states apart ────────────────────────────────────────────────

/** The real qubit state at Bloch angle θ (radians) on the x-z circle. */
export const stateAt = (theta) => [Math.cos(theta / 2), Math.sin(theta / 2)]

/** |⟨ψ1|ψ2⟩| for two states θ apart on the Bloch sphere. */
export const overlapOf = (theta) => Math.abs(Math.cos(theta / 2))

/** Helstrom's best single guess between two pure states, equal priors. */
export const helstromSuccess = (s) => 0.5 * (1 + Math.sqrt(Math.max(0, 1 - s * s)))

/**
 * A fixed Z measurement between |0⟩ and the state θ away: guess |0⟩ on
 * outcome 0 and the other state on outcome 1. P = ½(1 + sin²(θ/2)).
 */
export const zGuessSuccess = (theta) => 0.5 * (1 + Math.sin(theta / 2) ** 2)

/**
 * Unambiguous discrimination (Ivanovic, Dieks, Peres): never wrong, sometimes
 * "don't know". With equal priors the best success is 1 − s and the
 * inconclusive rate s.
 */
export const unambiguous = (s) => ({ success: 1 - s, inconclusive: s, error: 0 })

const outer = (u) => [[u[0] * u[0], u[0] * u[1]], [u[1] * u[0], u[1] * u[1]]]
const scale = (M, k) => M.map((r) => r.map((v) => v * k))
const sub = (A, B) => A.map((r, i) => r.map((v, j) => v - B[i][j]))
const quad = (M, u) => u[0] * (M[0][0] * u[0] + M[0][1] * u[1]) + u[1] * (M[1][0] * u[0] + M[1][1] * u[1])

/** Eigenvalues of a real symmetric 2 × 2 matrix, smallest first. */
export function eig2(M) {
  const tr = M[0][0] + M[1][1]
  const det = M[0][0] * M[1][1] - M[0][1] * M[1][0]
  const d = Math.sqrt(Math.max(0, (tr * tr) / 4 - det))
  return [tr / 2 - d, tr / 2 + d]
}

/**
 * The three POVM elements of the best unambiguous measurement between |0⟩
 * and the state θ away. E1 says "it was |ψ1⟩" and is built on the state
 * orthogonal to |ψ2⟩, so |ψ2⟩ never triggers it; E2 likewise; E? is the rest.
 * Each of E1, E2 has weight 1/(1 + s), the largest that keeps E? ≥ 0.
 */
export function unambiguousPovm(theta) {
  const s = overlapOf(theta)
  const psi1 = stateAt(0)
  const psi2 = stateAt(theta)
  const perp = (u) => [-u[1], u[0]]
  const w = 1 / (1 + s)
  const E1 = scale(outer(perp(psi2)), w)
  const E2 = scale(outer(perp(psi1)), w)
  const E0 = sub(sub([[1, 0], [0, 1]], E1), E2)
  const probs = (psi) => ({ one: quad(E1, psi), two: quad(E2, psi), unsure: quad(E0, psi) })
  return { E1, E2, E0, s, weight: w, given1: probs(psi1), given2: probs(psi2), minEig: eig2(E0)[0] }
}

/** The trine: three real states 120° apart on the Bloch circle. */
export const TRINE = [0, 120, 240].map((d) => deg(d))

/**
 * The trine POVM: Ek = (2/3)|ψk⟩⟨ψk|. The three add to the identity, and
 * guessing k on outcome k succeeds with probability 2/3.
 */
export function trinePovm() {
  const E = TRINE.map((t) => scale(outer(stateAt(t)), 2 / 3))
  const sum = E.reduce((A, B) => A.map((r, i) => r.map((v, j) => v + B[i][j])), [[0, 0], [0, 0]])
  const success = TRINE.reduce((acc, t, k) => acc + quad(E[k], stateAt(t)), 0) / 3
  return { E, sum, success }
}

/**
 * The best projective guess among the three trine states: measure along a
 * Bloch axis α and name one state per outcome. Searched over α on a 0.1°
 * grid and over every assignment of two distinct states to the outcomes.
 */
export function trineProjectiveBest() {
  let best = { success: 0, alpha: 0 }
  for (let k = 0; k < 3600; k += 1) {
    const a = deg(k / 10)
    const up = stateAt(a)
    const pUp = TRINE.map((t) => quad(outer(up), stateAt(t)))
    for (let i = 0; i < 3; i += 1) {
      for (let j = 0; j < 3; j += 1) {
        if (i === j) continue
        const s = (pUp[i] + (1 - pUp[j])) / 3
        if (s > best.success + 1e-12) best = { success: s, alpha: k / 10 }
      }
    }
  }
  return best
}

// ── the Gaussian meter ──────────────────────────────────────────────────────

/** Likelihood of reading x when σz = z (z = ±1), meter spread σ. */
const like = (x, z, sigma) => Math.exp(-((x - z) ** 2) / (2 * sigma * sigma))

/**
 * One reading x of σz on a pure real state with P(0) = p0, meter spread σ.
 * The Kraus operator is diagonal (√like(x, +1), √like(x, −1)), so a pure
 * state stays pure; Bayes' rule moves the populations.
 */
export function weakUpdate(p0, x, sigma) {
  const a = p0 * like(x, 1, sigma)
  const b = (1 - p0) * like(x, -1, sigma)
  const p = a / (a + b)
  return { p0: p, z: 2 * p - 1, coherence: Math.sqrt(p * (1 - p)) }
}

/** Averaged over every reading, the coherence is multiplied by exp(−1/(2σ²)). */
export const coherenceFactor = (sigma) => Math.exp(-1 / (2 * sigma * sigma))

/** Chance that the sign of one reading names the right eigenstate: Φ(1/σ). */
export const signCorrect = (sigma) => normalCdf(1 / sigma)

// ── continuous measurement ──────────────────────────────────────────────────

/** Default trajectory settings: measurement dephasing rate Γ = 1 per µs, 0.01 µs steps. */
export const TRAJ = { gamma: 1, dt: 0.01 }

/**
 * Meter spread per step for a measurement that dephases at rate Γ: each step
 * multiplies the coherence by exp(−Γ dt), so σ² = 1/(2Γ dt).
 */
export const stepSigma = (gamma, dt) => Math.sqrt(1 / (2 * gamma * dt))

/** After time t the readings add up to one reading of spread 1/√(2Γt). */
export const effectiveSigma = (gamma, t) => 1 / Math.sqrt(2 * gamma * t)

/** The time at which the accumulated readings have spread 1: t = 1/(2Γ). */
export const learnTime = (gamma) => 1 / (2 * gamma)

/** Ensemble coherence of a state that starts at Bloch angle θ0: ½ sin θ0 exp(−Γt). */
export const ensembleCoherence = (theta0, gamma, t) => 0.5 * Math.abs(Math.sin(theta0)) * Math.exp(-gamma * t)

/**
 * Seeded trajectories. Each step draws the true eigenvalue with the current
 * Born probability, adds Gaussian meter noise, and updates by Bayes. Returns
 * ⟨σz⟩ for every trajectory at every `every`-th step, plus the mean
 * conditional coherence over trajectories at those times.
 */
export function trajectories({ theta0 = Math.PI / 2, gamma = TRAJ.gamma, dt = TRAJ.dt, tEnd = 3, count = 200, seed = 1, every = 5 }) {
  const rng = seededRng(seed)
  const sigma = stepSigma(gamma, dt)
  const steps = Math.round(tEnd / dt)
  const p0Start = Math.cos(theta0 / 2) ** 2
  const ps = Array(count).fill(p0Start)
  const times = [0]
  const z = [ps.map((p) => 2 * p - 1)]
  const coh = [ps.reduce((s, p) => s + Math.sqrt(p * (1 - p)), 0) / count]
  for (let n = 1; n <= steps; n += 1) {
    for (let k = 0; k < count; k += 1) {
      const zTrue = rng() < ps[k] ? 1 : -1
      const x = zTrue + sigma * gaussian(rng)
      ps[k] = weakUpdate(ps[k], x, sigma).p0
    }
    if (n % every === 0) {
      times.push(n * dt)
      z.push(ps.map((p) => 2 * p - 1))
      coh.push(ps.reduce((s, p) => s + Math.sqrt(p * (1 - p)), 0) / count)
    }
  }
  const last = z[z.length - 1]
  return {
    times,
    z,
    coherence: coh,
    fractionUp: last.filter((v) => v > 0).length / count,
    meanZ: last.reduce((s, v) => s + v, 0) / count,
    bornUp: p0Start,
  }
}

// ── the standard quantum limit for a free mass ──────────────────────────────

/**
 * Measure a free mass m's position with imprecision Δx, wait τ, and predict
 * the position again. The measurement kicks the momentum by at least
 * ħ/(2Δx), which spreads the position by ħτ/(2mΔx). Imprecision and kick add
 * in quadrature.
 */
export function freeMassNoise({ m, tau, dx }) {
  const backAction = (HBAR * tau) / (2 * m * dx)
  return { imprecision: dx, backAction, total: Math.hypot(dx, backAction) }
}

/** The best total, √(ħτ/m), reached at imprecision √(ħτ/2m). */
export const sqlFreeMass = (m, tau) => Math.sqrt((HBAR * tau) / m)

/** The imprecision that reaches the SQL. */
export const optimalImprecision = (m, tau) => Math.sqrt((HBAR * tau) / (2 * m))

/** The masses the figure and the lab offer. */
export const MASSES = {
  mirror: { label: '40 kg mirror', m: 40, tau: 0.01 },
  membrane: { label: '1 ng membrane', m: 1e-12, tau: 1e-3 },
}

// ── repeatability: QND ──────────────────────────────────────────────────────

/**
 * Measure σz, wait t, measure σz again. With H = (ω/2)σz the observable
 * commutes with H and the second result always repeats. With H = (ω/2)σx it
 * does not commute, the state precesses away, and the repeat probability is
 * (1 + cos ωt)/2.
 */
export function repeatProbability(kind, omega, t) {
  if (kind === 'qnd') return 1
  return (1 + Math.cos(omega * t)) / 2
}
