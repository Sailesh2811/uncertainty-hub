// Numerics for the barren-plateau project: the gradient of a random
// hardware-efficient circuit, sampled over many circuits, and what its spread
// means for training on a device.
//
// Convention, shared with the brief's code track (backend/content/projects/
// barren-plateaus-trainability.json) and checked against Qiskit:
//
//   * Qubit q is bit q of the basis index (little-endian, as in Qiskit).
//   * Start in |0...0>, apply RY(pi/4) to every qubit (the "tilt"), then L
//     layers. Layer l rotates qubit q by exp(-i theta P / 2) with P = X, Y or Z
//     (axis 0, 1, 2), then applies the CZ ladder cz(0,1) cz(1,2) ... cz(n-2,n-1).
//   * Global cost: <Z on every qubit>. Local cost: <Z on qubit 0>.
//   * The gradient is taken with respect to theta[0][0], the first rotation on
//     qubit 0, by the parameter-shift rule: half the difference of the cost at
//     theta +- pi/2.
//   * Random start: axes uniform over X, Y, Z, angles uniform on [0, 2 pi).
//     Small-angle start: angles normal with spread SIGMA = 0.1.
//
// Closed forms, each pinned against the simulator in plateau.test.js:
//
//   * Deep circuit (the rest of the circuit a unitary 2-design), any Pauli cost:
//     Var = 2^n / (3 (4^n - 1)). The 1/3 is the average over the three axes of
//     (1 - <P>^2) on the tilted qubit, (1/2 + 1 + 1/2) / 3 = 2/3, times 1/2.
//   * One layer: the ladder commutes with Z, so the state the costs see is a
//     product. Local Var = 1/4 at every n; global Var = (1/4)(5/12)^(n-1).
//   * Small-angle limit (every angle 0): local Var = 1/9, global (2/9) 2^-n.
//   * Shots: with S shots per shifted circuit the estimate has variance at most
//     1/(2S), so seeing the typical gradient at two standard errors takes
//     S = 2 / Var shots.
//   * Noise model (global depolarizing): every CZ keeps the signal with
//     probability 1 - eps, so each cost and gradient shrinks by
//     F = (1 - eps)^(L (n - 1)). Against Qiskit Aer with depolarizing error on
//     each CZ this is close for the global cost and pessimistic for the local
//     one (code step 5: 0.793 and 0.907 kept against 0.786 predicted).

export const TILT = Math.PI / 4
export const SHIFT = Math.PI / 2
export const SIGMA = 0.1
export const AXIS_LABEL = ['X', 'Y', 'Z']
export const N_MIN = 2
export const N_MAX = 8
export const L_MAX = 40
export const SAMPLES = 200
export const SWEEP_DEPTHS = [1, 2, 4, 8, 16, 32]
export const SHOTS_PER_SECOND = 1e4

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

/* ── The state vector ───────────────────────────────────────────────── */

/** exp(-i t P / 2) on qubit q, in place, with P = X, Y, Z for axis 0, 1, 2. */
export function applyRot(re, im, q, axis, t) {
  const mask = 1 << q
  const c = Math.cos(t / 2)
  const s = Math.sin(t / 2)
  for (let i = 0; i < re.length; i++) {
    if (i & mask) continue
    const j = i | mask
    const ar = re[i], ai = im[i], br = re[j], bi = im[j]
    if (axis === 0) {
      re[i] = c * ar + s * bi; im[i] = c * ai - s * br
      re[j] = c * br + s * ai; im[j] = c * bi - s * ar
    } else if (axis === 1) {
      re[i] = c * ar - s * br; im[i] = c * ai - s * bi
      re[j] = s * ar + c * br; im[j] = s * ai + c * bi
    } else {
      re[i] = c * ar + s * ai; im[i] = c * ai - s * ar
      re[j] = c * br - s * bi; im[j] = c * bi + s * br
    }
  }
}

const signCache = new Map()
/** The CZ ladder is diagonal: -1 for every neighbouring pair of 1 bits. */
export function ladderSigns(n) {
  if (!signCache.has(n)) {
    const v = new Float64Array(1 << n)
    for (let i = 0; i < v.length; i++) {
      let pairs = 0
      for (let q = 0; q < n - 1; q++) pairs += (i >> q) & (i >> (q + 1)) & 1
      v[i] = pairs % 2 ? -1 : 1
    }
    signCache.set(n, v)
  }
  return signCache.get(n)
}

/**
 * A circuit is { n, layers, axes, theta }, axes and theta flat with entry
 * l * n + q. `first` replaces theta[0][0] when given, for the shifted runs.
 */
export function ansatzState(circ, first = null) {
  const { n, layers, axes, theta } = circ
  const N = 1 << n
  const re = new Float64Array(N)
  const im = new Float64Array(N)
  re[0] = 1
  for (let q = 0; q < n; q++) applyRot(re, im, q, 1, TILT)
  const signs = ladderSigns(n)
  for (let l = 0; l < layers; l++) {
    for (let q = 0; q < n; q++) {
      const k = l * n + q
      applyRot(re, im, q, axes[k], k === 0 && first !== null ? first : theta[k])
    }
    for (let i = 0; i < N; i++) { re[i] *= signs[i]; im[i] *= signs[i] }
  }
  return { re, im }
}

/** [global, local] = [<Z on every qubit>, <Z on qubit 0>]. */
export function costsOf({ re, im }) {
  let g = 0
  let loc = 0
  for (let i = 0; i < re.length; i++) {
    const p = re[i] * re[i] + im[i] * im[i]
    let x = i
    let par = 0
    while (x) { par ^= 1; x &= x - 1 }
    g += par ? -p : p
    loc += i & 1 ? -p : p
  }
  return [g, loc]
}

export const costsAt = (circ, first = null) => costsOf(ansatzState(circ, first))

export function randomCircuit(n, layers, init = 'random', rng = Math.random) {
  const axes = new Int8Array(n * layers)
  const theta = new Float64Array(n * layers)
  for (let k = 0; k < n * layers; k++) {
    axes[k] = Math.floor(rng() * 3)
    theta[k] = init === 'small' ? SIGMA * gaussian(rng) : rng() * 2 * Math.PI
  }
  return { n, layers, axes, theta }
}

/**
 * The parameter-shift gradient with respect to theta[0][0], for both costs,
 * with the two shifted costs it came from (the runs a device would make).
 */
export function shiftGradient(circ) {
  const t = circ.theta[0]
  const up = costsAt(circ, t + SHIFT)
  const dn = costsAt(circ, t - SHIFT)
  return { global: 0.5 * (up[0] - dn[0]), local: 0.5 * (up[1] - dn[1]), up, dn }
}

/**
 * As theta[0][0] = t turns, a cost is exactly A + B cos t + C sin t, because
 * the angle enters only through cos(t/2) and sin(t/2) in a bilinear form.
 * Three runs fix the curve: t = 0, pi/2 and pi. which = 0 global, 1 local.
 */
export function sliceCoeffs(circ, which = 0) {
  const f0 = costsAt(circ, 0)[which]
  const f1 = costsAt(circ, Math.PI / 2)[which]
  const f2 = costsAt(circ, Math.PI)[which]
  const A = (f0 + f2) / 2
  return { A, B: (f0 - f2) / 2, C: f1 - A }
}

/* ── Statistics over random circuits ────────────────────────────────── */

/** Mean, variance, and the variance's standard error sqrt((m4 - var^2) / N). */
export function varianceWithError(xs) {
  const N = xs.length
  let mean = 0
  for (const x of xs) mean += x
  mean /= N
  let m2 = 0
  let m4 = 0
  for (const x of xs) {
    const d2 = (x - mean) ** 2
    m2 += d2
    m4 += d2 * d2
  }
  m2 /= N
  m4 /= N
  return { mean, variance: m2, se: Math.sqrt(Math.max(0, m4 - m2 * m2) / N) }
}

/**
 * Sample `samples` random circuits and take the exact gradient of each.
 * Returns the gradients of both costs and the shifted costs behind them.
 */
export function sampleGradients(n, layers, init, samples = SAMPLES, rng = Math.random) {
  const out = {
    global: new Float64Array(samples), local: new Float64Array(samples),
    up: [new Float64Array(samples), new Float64Array(samples)],
    dn: [new Float64Array(samples), new Float64Array(samples)],
  }
  for (let s = 0; s < samples; s++) {
    const g = shiftGradient(randomCircuit(n, layers, init, rng))
    out.global[s] = g.global
    out.local[s] = g.local
    for (const w of [0, 1]) { out.up[w][s] = g.up[w]; out.dn[w][s] = g.dn[w] }
  }
  return out
}

/** Both costs' variance (with error) from one batch of samples. */
export function summarise(batch) {
  return { global: varianceWithError(batch.global), local: varianceWithError(batch.local) }
}

/** Variance against qubit count n = N_MIN..N_MAX at a fixed depth. */
export function sweepQubits(layers, init, samples = SAMPLES, rng = Math.random) {
  const rows = []
  for (let n = N_MIN; n <= N_MAX; n++) rows.push({ x: n, n, ...summarise(sampleGradients(n, layers, init, samples, rng)) })
  return rows
}

/** Variance against depth at a fixed qubit count. */
export function sweepDepth(n, init, samples = SAMPLES, rng = Math.random, depths = SWEEP_DEPTHS) {
  return depths.map((L) => ({ x: L, n, ...summarise(sampleGradients(n, L, init, samples, rng)) }))
}

/** How many times the variance halves per added unit of x: minus the slope of log2 Var. */
export function halvingsPer(xs, vars) {
  const ys = vars.map((v) => Math.log2(v))
  const mx = xs.reduce((s, x) => s + x, 0) / xs.length
  const my = ys.reduce((s, y) => s + y, 0) / ys.length
  let num = 0
  let den = 0
  xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) ** 2 })
  return -num / den
}

/* ── Closed forms ───────────────────────────────────────────────────── */

export const haarVariance = (n) => 2 ** n / (3 * (4 ** n - 1))
export const depthOneVariance = (n) => ({ global: 0.25 * (5 / 12) ** (n - 1), local: 0.25 })
export const smallAngleLimit = (n) => ({ global: (2 / 9) * 2 ** -n, local: 1 / 9 })
export const czCount = (n, layers) => layers * (n - 1)
/** Qubits the local cost can feel: one per layer, back from qubit 0. */
export const lightCone = (n, layers) => Math.min(n, layers)

/* ── Hardware ───────────────────────────────────────────────────────── */

export const shotsNeeded = (variance) => 2 / variance
export const noiseFactor = (eps, n, layers) => (1 - eps) ** czCount(n, layers)

/** What a device returns for <P> = c: the mean of `shots` readings of +1 or -1. */
export function shotEstimate(c, shots, rng = Math.random) {
  const p = (1 + c) / 2
  let ones = 0
  for (let k = 0; k < shots; k++) if (rng() < p) ones++
  return (2 * ones) / shots - 1
}

/** The chance of the right sign if gradient and shot noise were both normal. */
export const normalSignChance = (sd, shots) => 0.5 + Math.atan(sd * Math.sqrt(2 * shots)) / Math.PI

/**
 * Re-measure each sampled gradient the way a device would: each shifted cost
 * is shrunk by the noise factor F, then read with `shots` shots. Returns the
 * fraction whose sign matches the exact gradient.
 */
export function measureWithShots(batch, which, shots, F = 1, rng = Math.random) {
  const exact = which === 0 ? batch.global : batch.local
  let right = 0
  for (let s = 0; s < exact.length; s++) {
    const g = 0.5 * (shotEstimate(F * batch.up[which][s], shots, rng) - shotEstimate(F * batch.dn[which][s], shots, rng))
    if (Math.sign(g) === Math.sign(exact[s])) right++
  }
  return right / exact.length
}

export function formatDuration(sec) {
  if (sec < 60) return `${sec.toFixed(sec < 10 ? 2 : 1)} s`
  if (sec < 3600) return `${(sec / 60).toFixed(0)} min`
  if (sec < 86400) return `${(sec / 3600).toFixed(1)} h`
  if (sec < 3.156e7) return `${(sec / 86400).toFixed(1)} days`
  const y = sec / 3.156e7
  return y < 1e4 ? `${y.toFixed(0)} years` : `${y.toExponential(1).replace('e+', 'e')} years`
}
