// Numerics for the error-mitigation project (ZNE and PEC on a two-qubit circuit).
//
// Convention, shared with the brief's code track (backend/content/projects/
// error-mitigation-zne-pec.json) and checked against Qiskit Aer's density-matrix
// simulator to 1e-15:
//
//   * Two qubits, little-endian like Qiskit: basis index = b0 + 2*b1.
//   * The circuit is `layers` repeats of [RY(THETA) on q0, CNOT q0 -> q1],
//     measured as <Z0 Z1>. RY(t) = [[cos t/2, -sin t/2], [sin t/2, cos t/2]].
//   * Gate noise follows every gate: an RY gets depolarizing_error(p1, 1) on its
//     qubit, a CNOT gets depolarizing_error(p2, 2) on both, i.e. rho ->
//     (1-p) rho + p I/d. With relaxation on, each gate is then followed by
//     amplitude damping of strength t1 on every qubit it touched (Aer:
//     depolarizing_error(...).compose(amplitude_damping_error(t1)[.tensor(...)])).
//   * Readout flips each bit independently with probability r, which multiplies
//     <Z0 Z1> by exactly (1 - 2r)^2. Folding does not touch it.
//   * Global folding: U -> U (U^dag U)^n, scale = 2n + 1.
//   * PEC inverts the depolarizing part only (the model a calibration that
//     assumes Pauli noise would learn). It inserts one sampled Pauli after every
//     noisy gate; the inserted Paulis are noiseless here, as if merged into the
//     next gate.
//
// Density matrices are real 4x4 (Float64Array(16), row-major): every gate,
// channel and Pauli conjugation used here maps real matrices to real ones
// (Y rho Y^dag = X Z rho Z X).

export const THETA = Math.PI / 12
export const MIN_LAYERS = 1
export const MAX_LAYERS = 10
export const SCALES = [1, 3, 5, 7]
export const FIT_MODELS = [
  { id: 'linear', label: 'Linear', blurb: 'least-squares line' },
  { id: 'richardson', label: 'Richardson', blurb: 'polynomial through every point' },
  { id: 'exp', label: 'Exponential', blurb: 'A e^(-bλ), assumes decay to 0' },
]

export const NO_NOISE = { p1: 0, p2: 0, readout: 0, t1: 0 }
export const DEVICE_PRESETS = [
  { id: 'ideal', label: 'Ideal', blurb: 'No noise at all', device: { ...NO_NOISE } },
  { id: 'today', label: 'Today\'s chip', blurb: 'RY 0.05%, CNOT 0.8%, readout 1.5%, some T1', device: { p1: 0.0005, p2: 0.008, readout: 0.015, t1: 0.002 } },
  { id: 'demo', label: 'Noisy demo', blurb: 'RY 0.4%, CNOT 3%, readout 3%, no T1', device: { p1: 0.004, p2: 0.03, readout: 0.03, t1: 0 } },
]

// ── Small seeded generator for tests (same as bell.test.js) ────────────────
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

// ── Circuits as op lists ───────────────────────────────────────────────────
// { g: 'ry', q, t } | { g: 'cx', c: 0, x: 1 } | { g: 'pauli', q, p: 'X'|'Y'|'Z' }

export function circuitOps(layers, theta = THETA) {
  const ops = []
  for (let k = 0; k < layers; k++) ops.push({ g: 'ry', q: 0, t: theta }, { g: 'cx', c: 0, x: 1 })
  return ops
}

export function inverseOps(ops) {
  return ops.slice().reverse().map((o) => (o.g === 'ry' ? { ...o, t: -o.t } : { ...o }))
}

export function foldOps(ops, scale) {
  if (!Number.isInteger(scale) || scale < 1 || scale % 2 === 0) throw new Error('Global folding needs an odd scale factor')
  const inv = inverseOps(ops)
  let out = ops.slice()
  for (let k = 0; k < (scale - 1) / 2; k++) out = out.concat(inv, ops)
  return out
}

export function gateCounts(ops) {
  let n1 = 0
  let n2 = 0
  for (const o of ops) {
    if (o.g === 'ry') n1++
    else if (o.g === 'cx') n2++
  }
  return { n1, n2 }
}

// ── Density-matrix kernel ──────────────────────────────────────────────────

function zeroRho() {
  const r = new Float64Array(16)
  r[0] = 1
  return r
}

function mul(a, b) {
  const out = new Float64Array(16)
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 4; k++) {
      const v = a[i * 4 + k]
      if (v === 0) continue
      for (let j = 0; j < 4; j++) out[i * 4 + j] += v * b[k * 4 + j]
    }
  }
  return out
}

// K rho K^T for a real 4x4 K.
function conj(K, rho) {
  const KT = new Float64Array(16)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) KT[j * 4 + i] = K[i * 4 + j]
  return mul(mul(K, rho), KT)
}

// A real 2x2 [[a, b], [c, d]] acting on qubit q of two (qubit 0 is the low bit).
function on(q, m) {
  const K = new Float64Array(16)
  const bit = 1 << q
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      if ((i & ~bit) !== (j & ~bit)) continue
      const bi = (i & bit) ? 1 : 0
      const bj = (j & bit) ? 1 : 0
      K[i * 4 + j] = m[bi * 2 + bj]
    }
  }
  return K
}

const CX01 = (() => {
  // control q0 (low bit), target q1: index 1 <-> 3
  const K = new Float64Array(16)
  const map = [0, 3, 2, 1]
  for (let j = 0; j < 4; j++) K[map[j] * 4 + j] = 1
  return K
})()

function ryMatrix(t) {
  const c = Math.cos(t / 2)
  const s = Math.sin(t / 2)
  return [c, -s, s, c]
}

// P rho P^dag for one Pauli on qubit q, as a sign/permutation (all real).
function pauliConj(rho, q, p) {
  if (p === 'I') return rho
  const bit = 1 << q
  const out = new Float64Array(16)
  const flip = p === 'X' || p === 'Y'
  const phase = p === 'Z' || p === 'Y'
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      // (P rho P)_{ij} = s_i s_j rho_{f(i) f(j)}, Z signs taken on the flipped index for Y = XZ
      const fi = flip ? i ^ bit : i
      const fj = flip ? j ^ bit : j
      let s = 1
      if (phase) {
        if (fi & bit) s = -s
        if (fj & bit) s = -s
      }
      out[i * 4 + j] = s * rho[fi * 4 + fj]
    }
  }
  return out
}

const PAULIS = ['I', 'X', 'Y', 'Z']

function depolarize1(rho, q, p) {
  if (!p) return rho
  const out = new Float64Array(16)
  for (let k = 0; k < 16; k++) out[k] = (1 - (3 * p) / 4) * rho[k]
  for (const P of ['X', 'Y', 'Z']) {
    const r = pauliConj(rho, q, P)
    for (let k = 0; k < 16; k++) out[k] += (p / 4) * r[k]
  }
  return out
}

function depolarize2(rho, p) {
  if (!p) return rho
  let tr = 0
  for (let i = 0; i < 4; i++) tr += rho[i * 5]
  const out = new Float64Array(16)
  for (let k = 0; k < 16; k++) out[k] = (1 - p) * rho[k]
  for (let i = 0; i < 4; i++) out[i * 5] += (p * tr) / 4
  return out
}

function damp(rho, q, a) {
  if (!a) return rho
  const K0 = on(q, [1, 0, 0, Math.sqrt(1 - a)])
  const K1 = on(q, [0, Math.sqrt(a), 0, 0])
  const A = conj(K0, rho)
  const B = conj(K1, rho)
  for (let k = 0; k < 16; k++) A[k] += B[k]
  return A
}

// Apply one op and the device's noise that follows it. `after(rho, op)` lets
// PEC hang its quasi-probability map or a sampled Pauli after each noisy gate.
function evolve(ops, device, after) {
  let rho = zeroRho()
  for (const o of ops) {
    if (o.g === 'ry') {
      rho = conj(on(o.q, ryMatrix(o.t)), rho)
      rho = depolarize1(rho, o.q, device.p1)
      rho = damp(rho, o.q, device.t1)
    } else if (o.g === 'cx') {
      rho = conj(CX01, rho)
      rho = depolarize2(rho, device.p2)
      rho = damp(damp(rho, 0, device.t1), 1, device.t1)
    } else if (o.g === 'pauli') {
      rho = pauliConj(rho, o.q, o.p)
      continue
    }
    if (after) rho = after(rho, o)
  }
  return rho
}

/** Outcome probabilities [00, 01, 10, 11] by basis index b0 + 2*b1, before readout. */
export function runProbs(ops, device = NO_NOISE) {
  const rho = evolve(ops, device)
  return [rho[0], rho[5], rho[10], rho[15]]
}

/** Independent symmetric bit flips of probability r on each qubit. */
export function applyReadout(probs, r) {
  if (!r) return probs.slice()
  const out = [0, 0, 0, 0]
  for (let a = 0; a < 4; a++) {
    for (let b = 0; b < 4; b++) {
      const f0 = ((a ^ b) & 1) ? r : 1 - r
      const f1 = ((a ^ b) & 2) ? r : 1 - r
      out[b] += probs[a] * f0 * f1
    }
  }
  return out
}

export const zzOf = (p) => p[0] - p[1] - p[2] + p[3]
export const readoutFactor = (r) => (1 - 2 * r) ** 2

export function idealZZ(ops) {
  return zzOf(runProbs(ops, NO_NOISE))
}

/** Exact <Z0Z1> on the device, gate noise and readout included. */
export function noisyZZ(ops, device) {
  return zzOf(applyReadout(runProbs(ops, device), device.readout))
}

// ── Shots ──────────────────────────────────────────────────────────────────

/** Sample `shots` outcomes from probs and return the <Z0Z1> estimate and its standard error. */
export function sampleZZ(probs, shots, rng = Math.random) {
  const c0 = probs[0]
  const c1 = c0 + probs[1]
  const c2 = c1 + probs[2]
  let sum = 0
  for (let k = 0; k < shots; k++) {
    const u = rng()
    // outcomes 00 and 11 have even parity, Z0Z1 = +1
    sum += u < c0 ? 1 : u < c1 ? -1 : u < c2 ? -1 : 1
  }
  const value = sum / shots
  return { value, sigma: Math.sqrt(Math.max(0, 1 - value * value) / shots) }
}

// ── ZNE ────────────────────────────────────────────────────────────────────

/** Lagrange weights at lambda = 0: the Richardson estimate is sum_i w_i y_i. */
export function richardsonWeights(xs) {
  return xs.map((xi, i) => xs.reduce((w, xj, j) => (j === i ? w : w * (xj / (xj - xi))), 1))
}

function lineFit(xs, ys) {
  const n = xs.length
  const mx = xs.reduce((s, v) => s + v, 0) / n
  const my = ys.reduce((s, v) => s + v, 0) / n
  let num = 0
  let den = 0
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my)
    den += (xs[i] - mx) ** 2
  }
  const slope = den === 0 ? 0 : num / den
  return { slope, intercept: my - slope * mx }
}

/**
 * Fit the points and return { value at lambda = 0, at(x) } or null when the
 * model cannot be fitted (fewer than two points; exponential with a value <= 0).
 */
export function fitZNE(xs, ys, model) {
  if (xs.length < 2) return null
  if (model === 'linear') {
    const { slope, intercept } = lineFit(xs, ys)
    return { value: intercept, at: (x) => intercept + slope * x }
  }
  if (model === 'richardson') {
    const w = richardsonWeights(xs)
    const value = w.reduce((s, wi, i) => s + wi * ys[i], 0)
    const at = (x) => ys.reduce((s, yi, i) => s + yi * xs.reduce((l, xj, j) => (j === i ? l : l * ((x - xj) / (xs[i] - xj))), 1), 0)
    return { value, at }
  }
  if (ys.some((y) => !(y > 0))) return null
  const { slope, intercept } = lineFit(xs, ys.map(Math.log))
  const A = Math.exp(intercept)
  return { value: A, at: (x) => A * Math.exp(slope * x) }
}

/** Standard error of the extrapolated value, by propagating each point's error (delta method). */
export function zneSigma(xs, ys, sigmas, model) {
  const base = fitZNE(xs, ys, model)
  if (!base) return NaN
  let v = 0
  for (let i = 0; i < ys.length; i++) {
    const h = 1e-6
    const up = ys.slice()
    up[i] += h
    const f = fitZNE(xs, up, model)
    if (!f) return NaN
    v += (((f.value - base.value) / h) * sigmas[i]) ** 2
  }
  return Math.sqrt(v)
}

/**
 * Spend `budget` shots split evenly over the scale factors. Returns one point
 * per scale: the sampled <Z0Z1> (readout included, uncorrected), its standard
 * error, and the exact value it estimates.
 */
export function runZNE({ ops, device, scales, budget, rng = Math.random }) {
  const each = Math.floor(budget / scales.length)
  return scales.map((scale) => {
    const probs = applyReadout(runProbs(foldOps(ops, scale), device), device.readout)
    const s = sampleZZ(probs, each, rng)
    return { scale, shots: each, value: s.value, sigma: s.sigma, exact: zzOf(probs) }
  })
}

// ── PEC ────────────────────────────────────────────────────────────────────

/** Inverse of 1-qubit depolarizing(p) as quasi-probabilities over I, X, Y, Z. */
export function quasi1(p) {
  const inv = 1 / (1 - p)
  const qI = (1 + 3 * inv) / 4
  const q = (1 - inv) / 4
  return { I: qI, X: q, Y: q, Z: q }
}

/** Inverse of 2-qubit depolarizing(p): weight on II, and on each of the other 15 Paulis. */
export function quasi2(p) {
  const inv = 1 / (1 - p)
  return { II: (1 + 15 * inv) / 16, other: (1 - inv) / 16 }
}

/** Sum of |q|: (2 + p) / (2(1 - p)) for one qubit, (8 + 7p) / (8(1 - p)) for two. */
export const gamma1 = (p) => (2 + p) / (2 * (1 - p))
export const gamma2 = (p) => (8 + 7 * p) / (8 * (1 - p))

export function gammaTotal(ops, model) {
  const { n1, n2 } = gateCounts(ops)
  return gamma1(model.p1) ** n1 * gamma2(model.p2) ** n2
}

/** The model PEC inverts: the depolarizing rates, nothing about relaxation. */
export const pecModelOf = (device) => ({ p1: device.p1, p2: device.p2 })

function quasiMap1(rho, q, p) {
  if (!p) return rho
  const w = quasi1(p)
  const out = new Float64Array(16)
  for (const P of PAULIS) {
    const r = pauliConj(rho, q, P)
    for (let k = 0; k < 16; k++) out[k] += w[P] * r[k]
  }
  return out
}

function quasiMap2(rho, p) {
  if (!p) return rho
  const w = quasi2(p)
  const out = new Float64Array(16)
  for (const P0 of PAULIS) {
    const r0 = pauliConj(rho, 0, P0)
    for (const P1 of PAULIS) {
      const r = pauliConj(r0, 1, P1)
      const wt = P0 === 'I' && P1 === 'I' ? w.II : w.other
      for (let k = 0; k < 16; k++) out[k] += wt * r[k]
    }
  }
  return out
}

/**
 * The exact mean of the PEC estimator, no sampling: every noisy gate followed
 * by the model's full quasi-probability map, readout divided out when
 * `correctReadout`. Equals the ideal value when the model is the device.
 */
export function pecExact(ops, device, model = pecModelOf(device), correctReadout = true) {
  const rho = evolve(ops, device, (r, o) => (o.g === 'ry' ? quasiMap1(r, o.q, model.p1) : quasiMap2(r, model.p2)))
  const zz = zzOf(applyReadout([rho[0], rho[5], rho[10], rho[15]], device.readout))
  return correctReadout ? zz / readoutFactor(device.readout) : zz
}

function pickPauli(rng, model, gate) {
  // returns { paulis: [[q, P], ...], sign }
  if (gate.g === 'ry') {
    const w = quasi1(model.p1)
    const g = gamma1(model.p1)
    let u = rng() * g
    for (const P of PAULIS) {
      u -= Math.abs(w[P])
      if (u <= 0 || P === 'Z') return { paulis: P === 'I' ? [] : [[gate.q, P]], sign: Math.sign(w[P]) || 1 }
    }
  }
  const w = quasi2(model.p2)
  const g = gamma2(model.p2)
  let u = rng() * g - Math.abs(w.II)
  if (u <= 0) return { paulis: [], sign: 1 }
  const k = Math.min(14, Math.floor(u / Math.abs(w.other))) + 1 // 1..15
  const P0 = PAULIS[k & 3]
  const P1 = PAULIS[k >> 2]
  const paulis = []
  if (P0 !== 'I') paulis.push([0, P0])
  if (P1 !== 'I') paulis.push([1, P1])
  return { paulis, sign: Math.sign(w.other) || 1 }
}

/**
 * Sample `circuits` random circuits from the quasi-probability decomposition
 * and run `shotsEach` shots of each. Each circuit gives gamma * sign * <Z0Z1>
 * (uncorrected for readout); the PEC estimate is their mean. Returns the raw
 * per-circuit values so readout correction can be applied afterwards.
 */
export function runPEC({ ops, device, model = pecModelOf(device), circuits, shotsEach, rng = Math.random }) {
  const gamma = gammaTotal(ops, model)
  const values = new Float64Array(circuits)
  for (let m = 0; m < circuits; m++) {
    const sampled = []
    let sign = 1
    for (const o of ops) {
      sampled.push(o)
      const noisy = o.g === 'ry' ? model.p1 > 0 : model.p2 > 0
      if (!noisy) continue
      const pick = pickPauli(rng, model, o)
      sign *= pick.sign
      for (const [q, P] of pick.paulis) sampled.push({ g: 'pauli', q, p: P })
    }
    const probs = applyReadout(runProbs(sampled, device), device.readout)
    values[m] = gamma * sign * sampleZZ(probs, shotsEach, rng).value
  }
  return { gamma, values, shotsEach }
}

/** Mean, standard error and a running-mean trace of PEC circuit values, divided by `scale`. */
export function summarisePEC(values, scale = 1, points = 120) {
  const n = values.length
  let sum = 0
  let sumSq = 0
  const trace = []
  const every = Math.max(1, Math.floor(n / points))
  for (let k = 0; k < n; k++) {
    const v = values[k] / scale
    sum += v
    sumSq += v * v
    if ((k + 1) % every === 0 || k === n - 1) trace.push({ k: k + 1, est: sum / (k + 1) })
  }
  const mean = sum / n
  const variance = Math.max(0, sumSq / n - mean * mean)
  return { value: mean, sigma: Math.sqrt(variance / n), trace }
}
