// Numerics for the qGAN project: load a price distribution into 3 qubits with a
// trained circuit, then price a call option from it with amplitude estimation.
//
// Convention, shared with the brief's code track (backend/content/projects/
// quantum-gan-financial-distributions.json) and checked against Qiskit:
//
//   * Little-endian like Qiskit: bin x = b0 + 2 b1 + 4 b2, qubit q is bit q.
//   * Generator: (layers + 1) rotation layers of RY(theta[p]) on qubits 0, 1, 2
//     (p counts up qubit by qubit), with a CZ ring cz(0,1) cz(1,2) cz(2,0)
//     between consecutive rotation layers. Amplitudes stay real.
//   * Discriminator: one logit per bin, D(x) = sigmoid(w[x]). Each epoch it
//     takes two ascent steps w += 0.5 (pr (1 - D) - pg D), then the generator
//     takes one descent step of 0.5 on L = -sum_x pg(x) log D(x), with the
//     gradient from the parameter-shift rule (shift pi/2, factor 1/2).
//   * Bins map to prices 100 + 20 x. A call with strike K pays max(price - K, 0),
//     scaled by its maximum to f(x) in [0, 1]. The pricing circuit A puts
//     sqrt(f(x)) of the amplitude of bin x onto ancilla qubit 3, so
//     P(ancilla = 1) = sum_x p(x) f(x) = E[payoff] / max payoff.
//   * Grover iterate Q = A S0 A^dag S_chi; after Q^m, P(ancilla = 1) is
//     sin^2((2m+1) theta_a) with sin^2 theta_a = a.
//   * Noise model for pricing: the whole circuit survives with fidelity
//     (1 - eps)^(two-qubit gates), otherwise the ancilla reads 0 or 1 at random.
//     Two-qubit gate counts are Qiskit's transpile of A and Q: A has 3L CZ plus
//     8 CX for the payoff multiplexor, Q has twice A plus 14 CX for S0.

export const N_QUBITS = 3
export const DIM = 8
export const PRICES = Array.from({ length: DIM }, (_, x) => 100 + 20 * x)
export const MAX_EPOCHS = 300
export const D_LR = 0.5
export const G_LR = 0.5
export const SHOT_OPTIONS = [0, 1024, 256, 64] // 0 = exact probabilities

export const TARGETS = [
  { id: 'lognormal', label: 'Log-normal', blurb: 'right-skewed, like asset prices' },
  { id: 'bimodal', label: 'Bimodal', blurb: 'two market regimes' },
  { id: 'normal', label: 'Normal', blurb: 'symmetric about the middle' },
]

export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function gaussian(rng) {
  const u = Math.max(rng(), 1e-12)
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng())
}

export function targetDist(kind) {
  const xs = Array.from({ length: DIM }, (_, x) => x)
  let v
  if (kind === 'bimodal') v = xs.map((k) => Math.exp(-((k - 1.3) ** 2) / (2 * 0.7 ** 2)) + 0.85 * Math.exp(-((k - 5.2) ** 2) / (2 * 0.9 ** 2)))
  else if (kind === 'normal') v = xs.map((k) => Math.exp(-((k - 3.5) ** 2) / (2 * 1.1 ** 2)))
  else v = xs.map((k) => Math.exp(-((Math.log(k + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (k + 1))
  const s = v.reduce((a, b) => a + b, 0)
  return v.map((z) => z / s)
}

export const paramCount = (layers) => N_QUBITS * (layers + 1)
export const czCount = (layers) => N_QUBITS * layers

export function initTheta(layers, rng = Math.random) {
  return Array.from({ length: paramCount(layers) }, () => 0.3 * gaussian(rng))
}

// ── Generator (real amplitudes) ────────────────────────────────────────────

function applyRY(psi, q, t) {
  const c = Math.cos(t / 2)
  const s = Math.sin(t / 2)
  const bit = 1 << q
  for (let i = 0; i < psi.length; i++) {
    if (i & bit) continue
    const a = psi[i]
    const b = psi[i | bit]
    psi[i] = c * a - s * b
    psi[i | bit] = s * a + c * b
  }
}

function applyCZ(psi, a, b) {
  for (let i = 0; i < psi.length; i++) if (((i >> a) & 1) && ((i >> b) & 1)) psi[i] = -psi[i]
}

/** The generator applied to a given 8-amplitude state (in place). */
function runGenerator(psi, theta, layers) {
  let p = 0
  for (let l = 0; l <= layers; l++) {
    for (let q = 0; q < N_QUBITS; q++) applyRY(psi, q, theta[p++])
    if (l < layers) for (let q = 0; q < N_QUBITS; q++) applyCZ(psi, q, (q + 1) % N_QUBITS)
  }
  return psi
}

export function generatorAmps(theta, layers) {
  const psi = new Float64Array(DIM)
  psi[0] = 1
  return runGenerator(psi, theta, layers)
}

export function generatorProbs(theta, layers) {
  return Array.from(generatorAmps(theta, layers), (a) => a * a)
}

export function totalVariation(p, q) {
  let s = 0
  for (let i = 0; i < p.length; i++) s += Math.abs(p[i] - q[i])
  return 0.5 * s
}

/** Exact gradient of sum_x p_theta(x) f(x) by the parameter-shift rule. */
export function shiftGradient(theta, layers, f, probs = generatorProbs) {
  return theta.map((_, i) => {
    const up = theta.slice()
    const dn = theta.slice()
    up[i] += Math.PI / 2
    dn[i] -= Math.PI / 2
    const eu = probs(up, layers).reduce((s, v, x) => s + v * f[x], 0)
    const ed = probs(dn, layers).reduce((s, v, x) => s + v * f[x], 0)
    return 0.5 * (eu - ed)
  })
}

/** Empirical distribution of `shots` samples from p. */
export function sampleProbs(p, shots, rng = Math.random) {
  const cum = []
  let c = 0
  for (const v of p) { c += v; cum.push(c) }
  const counts = new Array(p.length).fill(0)
  for (let k = 0; k < shots; k++) {
    const u = rng() * c
    let i = 0
    while (i < cum.length - 1 && u > cum[i]) i++
    counts[i]++
  }
  return counts.map((n) => n / shots)
}

export const sigmoid = (z) => 1 / (1 + Math.exp(-z))

/**
 * One adversarial epoch, mutating theta and w. With `shots` > 0 every
 * probability the loop reads (the generator's, and each shifted circuit's for
 * the gradient) is a histogram of that many shots. Returns the circuit
 * evaluations it used.
 */
export function trainEpoch(theta, w, pr, layers, { shots = 0, rng = Math.random } = {}) {
  const probs = shots > 0 ? (t, l) => sampleProbs(generatorProbs(t, l), shots, rng) : generatorProbs
  const pg = probs(theta, layers)
  for (let k = 0; k < 2; k++) {
    for (let x = 0; x < DIM; x++) {
      const d = sigmoid(w[x])
      w[x] += D_LR * (pr[x] * (1 - d) - pg[x] * d)
    }
  }
  const f = w.map((z) => -Math.log(sigmoid(z) + 1e-9))
  const g = shiftGradient(theta, layers, f, probs)
  for (let i = 0; i < theta.length; i++) theta[i] -= G_LR * g[i]
  return 1 + 2 * theta.length
}

/** Train from a given start for `epochs`, returning the history of TV distances. */
export function train(pr, layers, theta0, epochs = MAX_EPOCHS, opts = {}) {
  const theta = theta0.slice()
  const w = new Array(DIM).fill(0)
  const tv = []
  let calls = 0
  for (let e = 0; e < epochs; e++) {
    calls += trainEpoch(theta, w, pr, layers, opts)
    tv.push(totalVariation(pr, generatorProbs(theta, layers)))
  }
  return { theta, w, tv, calls }
}

// ── Exact loading (Grover-Rudolph) ─────────────────────────────────────────

/**
 * Angles for exact loading, top qubit first: level k holds 2^k angles, one per
 * value of the k bits already fixed, with theta = 2 arccos sqrt(P(next bit 0 | prefix)).
 */
export function groverRudolphAngles(p) {
  const n = Math.round(Math.log2(p.length))
  const out = []
  for (let k = 0; k < n; k++) {
    const size = p.length >> k
    const level = []
    for (let prefix = 0; prefix < (1 << k); prefix++) {
      let tot = 0
      let zero = 0
      for (let j = 0; j < size; j++) {
        tot += p[prefix * size + j]
        if (j < size / 2) zero += p[prefix * size + j]
      }
      level.push(tot > 0 ? 2 * Math.acos(Math.sqrt(Math.min(1, zero / tot))) : 0)
    }
    out.push(level)
  }
  return out
}

export function groverRudolphProbs(angles) {
  const n = angles.length
  const out = new Array(1 << n).fill(0)
  for (let x = 0; x < out.length; x++) {
    let a = 1
    for (let k = 0; k < n; k++) {
      const q = n - 1 - k
      const t = angles[k][x >> (q + 1)]
      a *= ((x >> q) & 1) ? Math.sin(t / 2) : Math.cos(t / 2)
    }
    out[x] = a * a
  }
  return out
}

/** CNOTs for exact loading by uniformly controlled RY: 2 + 4 + ... + 2^(n-1). */
export const exactLoaderCnots = (n) => 2 ** n - 2
/** What Qiskit's StatePreparation transpiles to for random real amplitudes, n = 3 to 6. */
export const QISKIT_STATEPREP_CX = { 3: 4, 4: 11, 5: 26, 6: 57 }

// ── Pricing ────────────────────────────────────────────────────────────────

export function payoffScaled(strike) {
  const max = Math.max(...PRICES) - strike
  return { f: PRICES.map((s) => Math.max(s - strike, 0) / max), max }
}

export const expectedPayoff = (p, strike) => p.reduce((s, v, x) => s + v * Math.max(PRICES[x] - strike, 0), 0)

/** The 16-amplitude state A|0>: generator on qubits 0-2, payoff rotation onto ancilla qubit 3. */
function applyA(psi, theta, layers, f) {
  // generator acts on the low 8 amplitudes and the high 8 independently (ancilla is the top bit)
  for (const off of [0, 8]) {
    const sub = psi.subarray(off, off + 8)
    runGenerator(sub, theta, layers)
  }
  for (let x = 0; x < DIM; x++) {
    const t = 2 * Math.asin(Math.sqrt(f[x]))
    const c = Math.cos(t / 2)
    const s = Math.sin(t / 2)
    const a = psi[x]
    const b = psi[x + 8]
    psi[x] = c * a - s * b
    psi[x + 8] = s * a + c * b
  }
}

function applyAdag(psi, theta, layers, f) {
  for (let x = 0; x < DIM; x++) {
    const t = 2 * Math.asin(Math.sqrt(f[x]))
    const c = Math.cos(t / 2)
    const s = Math.sin(t / 2)
    const a = psi[x]
    const b = psi[x + 8]
    psi[x] = c * a + s * b
    psi[x + 8] = -s * a + c * b
  }
  for (const off of [0, 8]) {
    const sub = psi.subarray(off, off + 8)
    // inverse generator: reverse every layer, negate every angle (CZ is self-inverse)
    let p = theta.length
    for (let l = layers; l >= 0; l--) {
      for (let q = N_QUBITS - 1; q >= 0; q--) applyRY(sub, q, -theta[--p])
      if (l > 0) for (let q = N_QUBITS - 1; q >= 0; q--) applyCZ(sub, q, (q + 1) % N_QUBITS)
    }
  }
}

/** P(ancilla = 1) after Q^m A|0>, by simulating the circuit (no formula). */
export function ancillaProbAfter(theta, layers, strike, m) {
  const { f } = payoffScaled(strike)
  const psi = new Float64Array(16)
  psi[0] = 1
  applyA(psi, theta, layers, f)
  for (let k = 0; k < m; k++) {
    for (let x = 8; x < 16; x++) psi[x] = -psi[x] // S_chi: flip the sign of ancilla = 1
    applyAdag(psi, theta, layers, f)
    for (let x = 1; x < 16; x++) psi[x] = -psi[x] // S0, up to a global sign: flip all but |0000>
    applyA(psi, theta, layers, f)
  }
  let p1 = 0
  for (let x = 8; x < 16; x++) p1 += psi[x] * psi[x]
  return p1
}

export const twoQubitA = (layers) => czCount(layers) + 8
export const twoQubitQ = (layers) => 2 * twoQubitA(layers) + 14

export function scheduleFor(kmax) {
  return [0, ...Array.from({ length: kmax }, (_, j) => 2 ** j)]
}
export const oracleCalls = (schedule, shots) => schedule.reduce((s, m) => s + shots * (2 * m + 1), 0)

/** P(ancilla = 1) on the noisy device for amplitude a after m Grover iterates. */
export function noisyP1(a, m, layers, eps) {
  const th = Math.asin(Math.sqrt(a))
  const F = fidelityAt(m, layers, eps)
  return F * Math.sin((2 * m + 1) * th) ** 2 + (1 - F) / 2
}

function binomial(n, p, rng) {
  let h = 0
  for (let k = 0; k < n; k++) if (rng() < p) h++
  return h
}

export const fidelityAt = (m, layers, eps) => (1 - eps) ** (twoQubitA(layers) + m * twoQubitQ(layers))

/**
 * Maximum-likelihood amplitude estimation (Suzuki et al. 2019) on counts drawn
 * from the noisy device. The likelihood knows the device's fidelity at each
 * depth (as if calibrated), so the estimate is unbiased; what noise costs is
 * information. Grid search over theta, then a golden-section refine.
 */
export function mlae(a, { kmax, shots, layers, eps = 0, rng = Math.random, grid = 4000 }) {
  const sched = scheduleFor(kmax)
  const hits = sched.map((m) => binomial(shots, noisyP1(a, m, layers, eps), rng))
  const F = sched.map((m) => fidelityAt(m, layers, eps))
  const ll = (t) => {
    let s = 0
    sched.forEach((m, i) => {
      const p = Math.min(1 - 1e-12, Math.max(1e-12, F[i] * Math.sin((2 * m + 1) * t) ** 2 + (1 - F[i]) / 2))
      s += hits[i] * Math.log(p) + (shots - hits[i]) * Math.log(1 - p)
    })
    return s
  }
  const top = Math.PI / 2
  let best = 0
  let bestLL = -Infinity
  for (let g = 0; g <= grid; g++) {
    const t = (g / grid) * top
    const v = ll(t)
    if (v > bestLL) { bestLL = v; best = t }
  }
  let lo = Math.max(0, best - top / grid)
  let hi = Math.min(top, best + top / grid)
  for (let it = 0; it < 40; it++) {
    const m1 = lo + (hi - lo) * 0.382
    const m2 = lo + (hi - lo) * 0.618
    if (ll(m1) < ll(m2)) lo = m1
    else hi = m2
  }
  const t = (lo + hi) / 2
  return { value: Math.sin(t) ** 2, calls: oracleCalls(sched, shots) }
}

/**
 * Plain sampling of the ancilla with the same number of oracle calls (each shot
 * of A is one call), corrected for the known fidelity of A.
 */
export function sampleEstimate(a, { calls, layers, eps = 0, rng = Math.random }) {
  const F = fidelityAt(0, layers, eps)
  const p = binomial(calls, noisyP1(a, 0, layers, eps), rng) / calls
  return Math.min(1, Math.max(0, (p - (1 - F) / 2) / F))
}

/** What an estimator that ignores noise reads at depth m: the fidelity-weighted value, solved as if ideal. */
export function naiveBias(a, layers, eps) {
  return noisyP1(a, 0, layers, eps) - a
}

/**
 * Root-mean-square error in price units of both estimators over `reps` runs,
 * for each kmax from 0 to `upTo`, on this device.
 */
export function estimatorSweep(a, scale, { upTo = 5, shots = 100, layers, eps = 0, reps = 60, rng = Math.random }) {
  const rows = []
  for (let kmax = 0; kmax <= upTo; kmax++) {
    let se1 = 0
    let se2 = 0
    let calls = 0
    for (let r = 0; r < reps; r++) {
      const m = mlae(a, { kmax, shots, layers, eps, rng, grid: 1500 })
      calls = m.calls
      se1 += (m.value - a) ** 2
      se2 += (sampleEstimate(a, { calls, layers, eps, rng }) - a) ** 2
    }
    rows.push({ kmax, calls, mlae: Math.sqrt(se1 / reps) * scale, sampling: Math.sqrt(se2 / reps) * scale })
  }
  return rows
}
