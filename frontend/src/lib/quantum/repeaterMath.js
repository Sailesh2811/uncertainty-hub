// Entanglement swapping, purification and nested repeaters, for the lesson
// quantum_repeaters ("Entanglement Swapping and Purification"), its figures
// (components/chapters/figures/Rep*.jsx) and its lab (RepeaterLab.jsx).
//
// The research lesson quantum_networking STATES the Werner swap formula, the
// BBPSSW map and its threshold at 1/2. This module DERIVES them: every closed
// form here has an explicit density-matrix simulation beside it, and the test
// holds the two equal. Where the literature's labellings disagree (DEJMPS
// above all), the simulation is the authority and the closed form was written
// to match it.
//
// Conventions (on top of densityMatrix.js):
//   * the left tensor factor is the high bit, as in densityMatrix.js;
//   * fidelity is ⟨Φ+|ρ|Φ+⟩;
//   * a Bell-diagonal state is a vector of four weights in the ORDER
//       index 0: Φ+, 1: Ψ+, 2: Φ−, 3: Ψ−,
//     which is index = x + 2z, where |B⟩ = (I ⊗ XˣZᶻ)|Φ+⟩ up to a sign: x says
//     whether the two bits differ (a bit flip), z whether there is a phase
//     flip. With this labelling the Pauli group is XOR on the index, so
//     swapping convolves the two weight vectors over i ⊕ j;
//   * a Werner state of fidelity F has weights (F, (1 − F)/3, (1 − F)/3, (1 − F)/3).
//
// Plain voice: strings here can reach the page, so no em dashes.

import {
  kron, matMul, dagger, densityOf, PAIRS, PAULI, zeros, probabilityOf, matAdd, matScale,
  identity, seededRng,
} from './densityMatrix.js'
import { wernerDecay } from './repeaterChain.js'

export { wernerDecay, seededRng }

const cx = (re, im = 0) => [re, im]
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const cconj = (a) => [a[0], -a[1]]
const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]]

// ── Bell basis ──────────────────────────────────────────────────────────────

/** Bell-state names in index order x + 2z. */
export const BELL_ORDER = ['Φ+', 'Ψ+', 'Φ−', 'Ψ−']
export const BELL_KETS = BELL_ORDER.map((k) => PAIRS[k])

/** The Pauli on the second qubit that turns Φ+ into each Bell state (up to sign). */
export const BELL_PAULI = ['I', 'X', 'Z', 'XZ']

/**
 * The correction Bob applies to qubit 4 after outcome k, written in the order
 * it is applied: nothing, X, Z, and X then Z (the matrix ZX).
 */
export const CORRECTION_LABELS = ['I', 'X', 'Z', 'X then Z']
export const CORRECTIONS = [PAULI.I, PAULI.X, PAULI.Z, matMul(PAULI.Z, PAULI.X)]

/** The four weights ⟨B_k|ρ|B_k⟩ of a two-qubit ρ, in index order. */
export function bellWeights(rho) {
  return BELL_KETS.map((k) => probabilityOf(rho, k))
}

/** Σ p_k |B_k⟩⟨B_k|. */
export function bellDiagonal(p) {
  return BELL_KETS.reduce((acc, k, i) => matAdd(acc, matScale(densityOf(k), p[i])), zeros(4))
}

/** Werner weights (F, (1 − F)/3, (1 − F)/3, (1 − F)/3). */
export const werner = (F) => [F, (1 - F) / 3, (1 - F) / 3, (1 - F) / 3]

/** ⟨Φ+|ρ|Φ+⟩. */
export const fidelityOf = (rho) => probabilityOf(rho, PAIRS['Φ+'])

// ── part 01: swapping, gate by gate ─────────────────────────────────────────
//
// Four qubits 1, 2, 3, 4, qubit 1 the high bit. Pairs (1, 2) and (3, 4) start
// in Φ+. A Bell measurement on (2, 3) projects onto B_k; the state left on
// (1, 4) is computed by contracting the amplitudes with ⟨B_k| on the middle.

const bit = (i, n, q) => (i >> (n - 1 - q)) & 1

/** ⟨B_k|₂₃ applied to a four-qubit ket: the unnormalised ket on (1, 4). */
function projectMiddle(psi, bellKet) {
  const out = [cx(0), cx(0), cx(0), cx(0)]
  for (let i = 0; i < 16; i += 1) {
    const a = bit(i, 4, 0)
    const b = bit(i, 4, 1)
    const c = bit(i, 4, 2)
    const d = bit(i, 4, 3)
    out[2 * a + d] = cadd(out[2 * a + d], cmul(cconj(bellKet[2 * b + c]), psi[i]))
  }
  return out
}

const ketKron = (a, b) => a.flatMap((x) => b.map((y) => cmul(x, y)))
const applyKet = (U, psi) => U.map((row) => row.reduce((s, u, j) => cadd(s, cmul(u, psi[j])), cx(0)))

/**
 * Swap two Φ+ pairs. For each outcome k of the Bell measurement on (2, 3):
 * its probability, the Bell state left on (1, 4) before the correction (by
 * its weights), and the fidelity with Φ+ after the correction on qubit 4.
 */
export function swapOutcomes() {
  const psi = ketKron(PAIRS['Φ+'], PAIRS['Φ+'])
  return BELL_KETS.map((bk, k) => {
    const left = projectMiddle(psi, bk)
    const prob = left.reduce((s, a) => s + a[0] * a[0] + a[1] * a[1], 0)
    const norm = left.map((a) => [a[0] / Math.sqrt(prob), a[1] / Math.sqrt(prob)])
    const before = bellWeights(densityOf(norm))
    const fixed = applyKet(kron(PAULI.I, CORRECTIONS[k]), norm)
    return {
      outcome: BELL_ORDER[k],
      probability: prob,
      leftAs: BELL_ORDER[before.indexOf(Math.max(...before))],
      correction: CORRECTION_LABELS[k],
      fidelity: fidelityOf(densityOf(fixed)),
    }
  })
}

/**
 * Swap two arbitrary two-qubit states ρ₁₂ and ρ₃₄ by explicit 16 by 16
 * density matrix: project (2, 3) on each B_k, apply the correction on 4, and
 * add. Returns the averaged ρ₁₄ and the four outcome probabilities.
 */
export function swapDensity(rho12, rho34) {
  const R = kron(rho12, rho34)
  let out = zeros(4)
  const probs = []
  BELL_KETS.forEach((bk, k) => {
    const sub = zeros(4)
    for (let i = 0; i < 16; i += 1) {
      const ai = bit(i, 4, 0); const bi = bit(i, 4, 1); const ci = bit(i, 4, 2); const di = bit(i, 4, 3)
      const wi = cconj(bk[2 * bi + ci])
      if (wi[0] === 0 && wi[1] === 0) continue
      for (let j = 0; j < 16; j += 1) {
        const aj = bit(j, 4, 0); const bj = bit(j, 4, 1); const cj = bit(j, 4, 2); const dj = bit(j, 4, 3)
        const wj = bk[2 * bj + cj]
        if (wj[0] === 0 && wj[1] === 0) continue
        const r = 2 * ai + di
        const s = 2 * aj + dj
        sub[r][s] = cadd(sub[r][s], cmul(cmul(wi, R[i][j]), wj))
      }
    }
    probs.push(sub.reduce((t, row, i) => t + row[i][0], 0))
    const U = kron(PAULI.I, CORRECTIONS[k])
    out = matAdd(out, matMul(matMul(U, sub), dagger(U)))
  })
  return { rho: out, probabilities: probs }
}

// ── part 02: noisy pairs ────────────────────────────────────────────────────

/** r_k = Σ_{i ⊕ j = k} p_i q_j: the swap of two Bell-diagonal pairs. */
export function convolve(p, q) {
  const r = [0, 0, 0, 0]
  for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) r[i ^ j] += p[i] * q[j]
  return r
}

/** The Werner swap formula, F₁F₂ + (1 − F₁)(1 − F₂)/3. */
export const swapWerner = (F1, F2) => F1 * F2 + ((1 - F1) * (1 - F2)) / 3

/** Werner parameter w = (4F − 1)/3. It multiplies under swapping. */
export const wernerParameter = (F) => (4 * F - 1) / 3
export const fromWernerParameter = (w) => (3 * w + 1) / 4

/** Fidelity after a chain of `links` equal Werner pairs is swapped together. */
export const chainFidelity = (F, links) => fromWernerParameter(wernerParameter(F) ** links)

// ── parts 03 and 04: purification ───────────────────────────────────────────

/** Rx(θ) = exp(−iθX/2). */
function rx(theta) {
  const c = Math.cos(theta / 2)
  const s = Math.sin(theta / 2)
  return [[cx(c), cx(0, -s)], [cx(0, -s), cx(c)]]
}

/**
 * One purification round by explicit simulation. Qubits in the order
 * (a1, b1, a2, b2): pair 1 is (a1, b1), pair 2 is (a2, b2), Alice holds the
 * a's and Bob the b's. If `rotate`, Alice applies Rx(π/2) and Bob Rx(−π/2) to
 * each of their qubits first (DEJMPS). Then each side does CNOT from pair 1
 * to pair 2, both measure their pair 2 qubit in Z, and the round is kept when
 * the two results agree. Returns the kept ρ on (a1, b1), normalised, and the
 * success probability.
 */
export function purifySimulate(rho1, rho2, { rotate = false } = {}) {
  let p1 = rho1
  let p2 = rho2
  if (rotate) {
    const U = kron(rx(Math.PI / 2), rx(-Math.PI / 2))
    p1 = matMul(matMul(U, p1), dagger(U))
    p2 = matMul(matMul(U, p2), dagger(U))
  }
  const R = kron(p1, p2)
  // Bilateral CNOT: a2 ^= a1, b2 ^= b1. A permutation of the 16 indices.
  const perm = (i) => {
    const a1 = bit(i, 4, 0); const b1 = bit(i, 4, 1); const a2 = bit(i, 4, 2) ^ a1; const b2 = bit(i, 4, 3) ^ b1
    return 8 * a1 + 4 * b1 + 2 * a2 + b2
  }
  const out = zeros(4)
  for (let i = 0; i < 16; i += 1) {
    const pi = perm(i)
    if (bit(pi, 4, 2) !== bit(pi, 4, 3)) continue
    for (let j = 0; j < 16; j += 1) {
      const pj = perm(j)
      if (bit(pj, 4, 2) !== bit(pj, 4, 3) || bit(pj, 4, 2) !== bit(pi, 4, 2)) continue
      const r = (pi >> 2) & 3
      const s = (pj >> 2) & 3
      out[r][s] = cadd(out[r][s], R[i][j])
    }
  }
  const success = out.reduce((t, row, i) => t + row[i][0], 0)
  return { rho: matScale(out, 1 / success), success }
}

/**
 * The bilateral CNOT on every pair of pure Bell states, by simulation:
 * table[i][j] for control B_i and target B_j is { kept, out } where `kept`
 * says the two Z results always agree and `out` is the Bell index pair 1 is
 * left in. In the x + 2z labelling: kept exactly when x_i = x_j, and then
 * out = (x_i, z_i ⊕ z_j), which is i ⊕ (j with its x bit cleared).
 */
export function cnotTable() {
  return BELL_KETS.map((a) => BELL_KETS.map((b) => {
    const { rho, success } = purifySimulate(densityOf(a), densityOf(b))
    if (success < 0.5) return { kept: false, out: null, success }
    const w = bellWeights(rho)
    return { kept: true, out: w.indexOf(Math.max(...w)), success }
  }))
}

/** Depolarising twirl: keep F, spread the rest evenly. Returns Werner weights. */
export const twirl = (p) => werner(p[0])

/**
 * BBPSSW (Bennett, Brassard, Popescu, Schumacher, Smolin and Wootters 1996),
 * one round on two Werner pairs of fidelity F, written for Φ+:
 * N = F² + 2F(1 − F)/3 + 5((1 − F)/3)², F' = (F² + ((1 − F)/3)²)/N.
 */
export function bbpssw(F) {
  const e = (1 - F) / 3
  const success = F * F + (2 * F * (1 - F)) / 3 + 5 * e * e
  return { fidelity: (F * F + e * e) / success, success }
}

/** One BBPSSW round on Werner pairs by explicit simulation, then twirled. */
export function bbpsswSimulate(F) {
  const rho = bellDiagonal(werner(F))
  const { rho: out, success } = purifySimulate(rho, rho)
  return { fidelity: fidelityOf(out), success, weights: bellWeights(out) }
}

/**
 * DEJMPS (Deutsch, Ekert, Jozsa, Macchiavello, Popescu and Sanpera 1996) on
 * two copies of a Bell-diagonal state with weights p in this module's order
 * (Φ+, Ψ+, Φ−, Ψ−). Derived from the simulation: the rotations exchange the
 * Φ− and Ψ− weights and leave Φ+ and Ψ+; the CNOTs keep the round when the
 * two bit-flip labels agree and multiply the phase labels. So, with
 * N = (p₀ + p₃)² + (p₁ + p₂)²:
 *   Φ+ ← (p₀² + p₃²)/N,  Ψ+ ← (p₁² + p₂²)/N,  Φ− ← 2p₀p₃/N,  Ψ− ← 2p₁p₂/N.
 * In the paper's letters A = Φ+, B = Ψ−, C = Ψ+, D = Φ−, this is
 * A' = (A² + B²)/N, B' = 2CD/N, C' = (C² + D²)/N, D' = 2AB/N.
 */
export function dejmps(p) {
  const [a, b, c, d] = p
  const success = (a + d) ** 2 + (b + c) ** 2
  return {
    weights: [(a * a + d * d) / success, (b * b + c * c) / success, (2 * a * d) / success, (2 * b * c) / success],
    success,
  }
}

/** One DEJMPS round by explicit simulation. */
export function dejmpsSimulate(p) {
  const rho = bellDiagonal(p)
  const { rho: out, success } = purifySimulate(rho, rho, { rotate: true })
  return { weights: bellWeights(out), success }
}

/** One round of either protocol on a weight vector. BBPSSW twirls first. */
export function purifyRound(protocol, p) {
  if (protocol === 'dejmps') return dejmps(p)
  const { fidelity, success } = bbpssw(p[0])
  return { weights: werner(fidelity), success }
}

/** Fidelity after each round, starting from Werner F, up to `rounds`. */
export function purifyTrace(protocol, F, rounds) {
  let p = werner(F)
  const out = [{ round: 0, fidelity: F, success: 1, pairs: 1 }]
  let pairs = 1
  for (let r = 1; r <= rounds; r += 1) {
    const step = purifyRound(protocol, p)
    p = step.weights
    pairs = (2 * pairs) / step.success
    out.push({ round: r, fidelity: p[0], success: step.success, pairs })
  }
  return out
}

/** Rounds needed to reach `target` from Werner F, or null within `max`. */
export function roundsToReach(protocol, F, target, max = 50) {
  const t = purifyTrace(protocol, F, max)
  const hit = t.find((r) => r.fidelity >= target)
  return hit ? hit.round : null
}

export const PURIFY_THRESHOLD = 0.5
export const TELEPORT_BOUND = 2 / 3

// ── part 05: heralded links and waiting ─────────────────────────────────────

/** Light in fibre, km per second. */
export const FIBRE_KM_PER_S = 2e5
export const DB_PER_KM = 0.2

/**
 * A heralded link of `km`: success probability per attempt is the fibre
 * transmission 10^(−0.02 km) (every other efficiency set to 1), and each
 * attempt waits a round trip 2L/c for the herald.
 */
export function heraldedLink(km) {
  return { p: 10 ** (-(DB_PER_KM * km) / 10), attemptSeconds: (2 * km) / FIBRE_KM_PER_S }
}

/** Mean attempts until one link succeeds: 1/p. */
export const expectedAttempts = (p) => 1 / p

/** Mean attempts until two independent links have both succeeded: (3 − 2p)/(p(2 − p)). */
export const bothReady = (p) => (3 - 2 * p) / (p * (2 - p))

/** Mean attempts the earlier link waits for the later one: 2(1 − p)/(p(2 − p)). */
export const meanIdle = (p) => (2 * (1 - p)) / (p * (2 - p))

/**
 * E[xᵂ] for the idle time W = |T₁ − T₂| of two geometric links:
 * (p/(2 − p)) (1 + qx)/(1 − qx), q = 1 − p. With x = e^{−τ/T} this is the
 * average factor by which the stored pair's Werner parameter decays.
 */
export function idleDecayFactor(p, x) {
  const q = 1 - p
  return (p / (2 - p)) * ((1 + q * x) / (1 - q * x))
}

/** Geometric attempts until success, from a seeded rng. */
function geometric(p, rng) {
  let n = 1
  while (rng() >= p) n += 1
  return n
}

/** Seeded simulation of two links: mean of max(T₁, T₂), and mean of x^|T₁ − T₂|. */
export function simulateTwoLinks(p, { trials = 20000, seed = 7, x = 1 } = {}) {
  const rng = seededRng(seed)
  let sumMax = 0
  let sumDecay = 0
  for (let t = 0; t < trials; t += 1) {
    const a = geometric(p, rng)
    const b = geometric(p, rng)
    sumMax += Math.max(a, b)
    sumDecay += x ** Math.abs(a - b)
  }
  return { meanMax: sumMax / trials, meanDecay: sumDecay / trials }
}

/** Werner decay on a weight vector: every weight moves towards 1/4 by factor g. */
export const decayWeights = (p, g) => p.map((v) => 0.25 + (v - 0.25) * g)

// ── part 06: nested repeater ────────────────────────────────────────────────

/**
 * The nested repeater of Briegel, Dür, Cirac and Zoller (1998), in its
 * simplest bookkeeping. 2ⁿ elementary links of fidelity f0 and length
 * segmentKm. At level 1 two neighbouring links are swapped; one of them has
 * waited in memory for the other, which decays it by the average factor
 * idleDecayFactor (memory time memoryMs). Higher levels ignore memory. After
 * each swap, `rounds` purification rounds of `protocol` are applied; each
 * consumes two pairs of that level and succeeds with its own probability.
 * Swaps are deterministic. Returns the fidelity after each level and the
 * expected number of elementary pairs per delivered pair.
 */
export function nestedRepeater({ f0 = 0.95, levels = 3, rounds = 1, protocol = 'bbpssw', memoryMs = 1000, segmentKm = 25 } = {}) {
  const { p, attemptSeconds } = heraldedLink(segmentKm)
  const x = memoryMs > 0 ? Math.exp(-attemptSeconds / (memoryMs / 1000)) : 0
  const g = idleDecayFactor(p, x)
  let w = werner(f0)
  let pairs = 1
  const trace = [{ level: 0, fidelity: f0, afterSwap: f0, pairs: 1 }]
  for (let lvl = 1; lvl <= levels; lvl += 1) {
    const other = lvl === 1 ? decayWeights(w, g) : w
    w = convolve(w, other)
    pairs *= 2
    const afterSwap = w[0]
    for (let r = 0; r < rounds; r += 1) {
      const step = purifyRound(protocol, w)
      w = step.weights
      pairs = (2 * pairs) / step.success
    }
    trace.push({ level: lvl, fidelity: w[0], afterSwap, pairs })
  }
  const segments = 2 ** levels
  return {
    trace,
    fidelity: w[0],
    rawPairs: pairs,
    segments,
    totalKm: segments * segmentKm,
    p,
    attemptSeconds,
    storedFactor: g,
    waitSeconds: bothReady(p) * attemptSeconds,
    // Every segment works in parallel and nothing else waits: a lower bound.
    deliverSeconds: (pairs / segments) * (attemptSeconds / p),
    directAttempts: 1 / heraldedLink(segments * segmentKm).p,
  }
}

/** Exponent k in rawPairs ∝ Lᵏ for fixed per-level cost c: k = log₂ c. */
export const costExponent = (perLevelCost) => Math.log2(perLevelCost)

/** A fresh identity, for tests that build states by hand. */
export const I4 = identity(4)
