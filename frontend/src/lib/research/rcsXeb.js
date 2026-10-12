// Random circuit sampling (RCS) and linear cross-entropy benchmarking (XEB),
// pure JS.
//
// Circuit: n qubits on a line, `depth` cycles. Each cycle applies a Haar-random
// SU(2) gate to every qubit, then CZ on the pairs (0,1), (2,3), ... on even
// cycles and (1,2), (3,4), ... on odd ones (a 1D brickwork). A final layer of
// single-qubit gates follows, as in Sycamore's circuits: without it the last
// CZs are diagonal and change no measured probability. Sycamore used a 2D
// grid and different gates; a line is classically easy at any size (see the
// entanglement section), which the studio says.
//
// Convention: a statevector is { re, im, n }, little-endian (qubit q is bit q
// of the basis index). Bitstring labels print qubit n-1 first.
//
// Noise: NOT a formula. `noisyRun` inserts random Pauli errors into the circuit
// itself, one Monte Carlo trajectory at a time: after a one-qubit gate, with
// probability e1, a uniformly random X, Y or Z; after a CZ, with probability
// e2, one of the 15 non-identity two-qubit Paulis; at readout each bit flips
// with probability er. Each trajectory is sampled a few times and the samples
// are scored against the IDEAL distribution, exactly as an experiment does.
// The trajectory's true state fidelity with the ideal state is also recorded,
// so XEB can be compared with the fidelity it claims to estimate. The
// "digital error model" F = prod(1 - e) is the third, separate number.
//
// Everything random takes an `rng` or a seed, so results reproduce.

export const QUBIT_OPTIONS = [4, 6, 8, 10, 12]

// --- randomness ------------------------------------------------------------------

export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function mixSeed(...xs) {
  let h = 2166136261 >>> 0
  for (const x of xs) {
    h ^= x >>> 0
    h = Math.imul(h, 16777619) >>> 0
    h ^= h >>> 13
  }
  return h >>> 0
}

// --- statevector primitives ---------------------------------------------------------

function zeroState(n) {
  const s = { re: new Float64Array(1 << n), im: new Float64Array(1 << n), n }
  s.re[0] = 1
  return s
}

// U = [[a, b], [c, d]], complex entries as { ar, ai, ... }.
function applyU(s, q, U) {
  const { re, im, n } = s
  const { ar, ai, br, bi, cr, ci, dr, di } = U
  const mask = 1 << q
  for (let i = 0; i < (1 << n); i++) {
    if (i & mask) continue
    const j = i | mask
    const x0r = re[i], x0i = im[i], x1r = re[j], x1i = im[j]
    re[i] = ar * x0r - ai * x0i + br * x1r - bi * x1i
    im[i] = ar * x0i + ai * x0r + br * x1i + bi * x1r
    re[j] = cr * x0r - ci * x0i + dr * x1r - di * x1i
    im[j] = cr * x0i + ci * x0r + dr * x1i + di * x1r
  }
}

function applyCZ(s, a, b) {
  const { re, im, n } = s
  const m = (1 << a) | (1 << b)
  for (let i = 0; i < (1 << n); i++) {
    if ((i & m) === m) { re[i] = -re[i]; im[i] = -im[i] }
  }
}

// Pauli k on qubit q: 1 = X, 2 = Y, 3 = Z (global phases dropped).
function applyPauli(s, q, k) {
  const { re, im, n } = s
  const mask = 1 << q
  if (k === 3) {
    for (let i = 0; i < (1 << n); i++) if (i & mask) { re[i] = -re[i]; im[i] = -im[i] }
    return
  }
  for (let i = 0; i < (1 << n); i++) {
    if (i & mask) continue
    const j = i | mask
    if (k === 1) {
      let t = re[i]; re[i] = re[j]; re[j] = t
      t = im[i]; im[i] = im[j]; im[j] = t
    } else {
      // Y = [[0, -i], [i, 0]]: new0 = -i * x1, new1 = i * x0
      const x0r = re[i], x0i = im[i], x1r = re[j], x1i = im[j]
      re[i] = x1i; im[i] = -x1r
      re[j] = -x0i; im[j] = x0r
    }
  }
}

// Haar-random SU(2): [[e^{i psi} cos xi, e^{i chi} sin xi], [-e^{-i chi} sin xi,
// e^{-i psi} cos xi]] with sin^2 xi uniform on [0, 1].
export function haarSU2(rng) {
  const xi = Math.asin(Math.sqrt(rng()))
  const psi = 2 * Math.PI * rng()
  const chi = 2 * Math.PI * rng()
  const cs = Math.cos(xi), sn = Math.sin(xi)
  return {
    ar: cs * Math.cos(psi), ai: cs * Math.sin(psi),
    br: sn * Math.cos(chi), bi: sn * Math.sin(chi),
    cr: -sn * Math.cos(chi), ci: sn * Math.sin(chi),
    dr: cs * Math.cos(psi), di: -cs * Math.sin(psi),
  }
}

export function entanglingPairs(n, layer) {
  const pairs = []
  for (let i = layer % 2; i + 1 < n; i += 2) pairs.push([i, i + 1])
  return pairs
}

// --- circuits ---------------------------------------------------------------------------

// The gate list of one random circuit. `cut` (optional, between qubit cut-1
// and cut) marks the CZs that cross it, which the spoofer leaves out.
export function buildCircuit(n, depth, seed = 1) {
  const rng = mulberry32(seed)
  const layers = []
  let oneQ = 0, twoQ = 0
  for (let layer = 0; layer < depth; layer++) {
    const us = []
    for (let q = 0; q < n; q++) { us.push(haarSU2(rng)); oneQ++ }
    const czs = entanglingPairs(n, layer)
    twoQ += czs.length
    layers.push({ us, czs })
  }
  const final = []
  for (let q = 0; q < n; q++) { final.push(haarSU2(rng)); oneQ++ }
  layers.push({ us: final, czs: [] })
  return { n, depth, seed, layers, oneQ, twoQ }
}

export function crossingCZs(circuit, cut = circuit.n >> 1) {
  let k = 0
  for (const { czs } of circuit.layers) for (const [a, b] of czs) if (a < cut && b >= cut) k++
  return k
}

// Run the circuit. `noise` = { e1, e2, rng } inserts Pauli errors; `skipCut`
// drops the CZs across the middle (the spoofer's circuit).
export function runCircuit(circuit, { noise = null, skipCut = false } = {}) {
  const { n } = circuit
  const cut = n >> 1
  const s = zeroState(n)
  let errors = 0
  for (const { us, czs } of circuit.layers) {
    for (let q = 0; q < n; q++) {
      applyU(s, q, us[q])
      if (noise && noise.e1 > 0 && noise.rng() < noise.e1) { applyPauli(s, q, 1 + Math.floor(noise.rng() * 3)); errors++ }
    }
    for (const [a, b] of czs) {
      if (skipCut && a < cut && b >= cut) continue
      applyCZ(s, a, b)
      if (noise && noise.e2 > 0 && noise.rng() < noise.e2) {
        const k = 1 + Math.floor(noise.rng() * 15) // 1..15 -> (pa, pb) not both identity
        const pa = k & 3, pb = k >> 2
        if (pa) applyPauli(s, a, pa)
        if (pb) applyPauli(s, b, pb)
        errors++
      }
    }
  }
  return { state: s, errors }
}

export function probsOf(s) {
  const dim = s.re.length
  const p = new Float64Array(dim)
  for (let i = 0; i < dim; i++) p[i] = s.re[i] * s.re[i] + s.im[i] * s.im[i]
  return p
}

export function overlap2(a, b) {
  let r = 0, i = 0
  for (let k = 0; k < a.re.length; k++) {
    r += a.re[k] * b.re[k] + a.im[k] * b.im[k]
    i += a.re[k] * b.im[k] - a.im[k] * b.re[k]
  }
  return r * r + i * i
}

// Ideal output distribution and gate counts for a seeded circuit.
export function idealDistribution(n, depth, seed = 1) {
  const circuit = buildCircuit(n, depth, seed)
  const { state } = runCircuit(circuit)
  return { probs: probsOf(state), state, circuit, n, depth, oneQ: circuit.oneQ, twoQ: circuit.twoQ, gates: circuit.oneQ + circuit.twoQ }
}

// --- fidelity models and estimators ---------------------------------------------------------

// Google's digital error model: every gate and every readout survives
// independently (Arute et al. 2019, supplement section VIII).
export function predictedFidelity(oneQ, twoQ, e1, e2, er = 0, n = 0) {
  return (1 - e1) ** oneQ * (1 - e2) ** twoQ * (1 - er) ** n
}

export function collisionMoment(probs) {
  let s2 = 0
  for (let i = 0; i < probs.length; i++) s2 += probs[i] * probs[i]
  return probs.length * s2
}

// Raw linear XEB: 2^n <p(x)> - 1 over the samples.
export function linearXEB(probs, sampleProbs) {
  if (!sampleProbs.length) return NaN
  let sum = 0
  for (let k = 0; k < sampleProbs.length; k++) sum += sampleProbs[k]
  return probs.length * (sum / sampleProbs.length) - 1
}

// Normalised linear XEB: (2^n <p> - 1) / (2^n sum p^2 - 1). Equals 1 for a
// perfect sampler and 0 for a uniform one at any depth; the raw estimator
// equals it once 2^n sum p^2 is 2 (Porter-Thomas).
export function normalizedXEB(probs, sampleProbs) {
  const den = collisionMoment(probs) - 1
  if (!sampleProbs.length || Math.abs(den) < 1e-12) return NaN
  return linearXEB(probs, sampleProbs) / den
}

// Exact XEB of a classical sampler whose distribution is q (no sampling noise).
export function exactXEB(probs, q) {
  let s = 0
  for (let i = 0; i < probs.length; i++) s += probs[i] * q[i]
  return { raw: probs.length * s - 1, normalized: (probs.length * s - 1) / (collisionMoment(probs) - 1) }
}

// The spoofer (after Gao et al., arXiv 2112.01657): simulate the circuit with
// every CZ across the middle cut left out. The two halves never interact, so
// a classical computer needs only two 2^(n/2) simulations. Returns its exact
// normalised XEB against the true circuit.
export function spoofXEB(circuit, ideal) {
  const { state } = runCircuit(circuit, { skipCut: true })
  return { ...exactXEB(ideal, probsOf(state)), dropped: crossingCZs(circuit) }
}

// --- the noisy device -------------------------------------------------------------------------

function cdfOf(p) {
  const c = new Float64Array(p.length)
  let acc = 0
  for (let i = 0; i < p.length; i++) { acc += p[i]; c[i] = acc }
  return c
}

function drawFrom(cdf, r) {
  let lo = 0, hi = cdf.length - 1
  const t = r * cdf[cdf.length - 1]
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (t < cdf[mid]) hi = mid; else lo = mid + 1
  }
  return lo
}

// Trajectory runner over `instances` random circuits (experiments average
// over several; one circuit's XEB scatters). Trajectory t runs on circuit
// t mod instances, with its own stream keyed by (seed, t), so chunking never
// changes the result. Each trajectory contributes its normalised XEB against
// its own circuit's ideal distribution and its state fidelity. `model`
// 'white' replaces the circuit noise by the textbook shortcut (draw from
// f p + (1 - f) uniform with f the digital-model prediction), whose XEB is f
// by construction.
export function createNoisyRun({ n, depth, e1, e2, er = 0, trajectories, shotsPerTrajectory = 8, seed = 1, circuitSeed = 1, instances = 4, model = 'pauli' }) {
  const circuits = []
  for (let c = 0; c < instances; c++) {
    const ideal = idealDistribution(n, depth, mixSeed(circuitSeed, c, 7))
    circuits.push({ ...ideal, den: collisionMoment(ideal.probs) - 1, cdf: cdfOf(ideal.probs) })
  }
  return {
    config: { n, depth, e1, e2, er, trajectories, shotsPerTrajectory, seed, circuitSeed, instances, model },
    circuits,
    done: 0,
    sumX: 0, sumX2: 0, // per-trajectory normalised XEB
    sumR: 0, // per-trajectory raw XEB
    sumF: 0, sumF2: 0, // state fidelity
    clean: 0,
  }
}

export function stepNoisy(run, count) {
  const { n, e1, e2, er, trajectories, shotsPerTrajectory, seed, instances, model } = run.config
  const dim = 1 << n
  const end = Math.min(trajectories, run.done + count)
  for (let t = run.done; t < end; t++) {
    const c = run.circuits[t % instances]
    const rng = mulberry32(mixSeed(seed, t, 977))
    let cdf, f, errors
    if (model === 'white') {
      f = predictedFidelity(c.oneQ, c.twoQ, e1, e2, 0, 0)
      cdf = null
      errors = 0
    } else {
      const out = runCircuit(c.circuit, { noise: { e1, e2, rng } })
      f = overlap2(c.state, out.state)
      cdf = cdfOf(probsOf(out.state))
      errors = out.errors
    }
    let y = 0
    for (let s = 0; s < shotsPerTrajectory; s++) {
      let x
      if (model === 'white') {
        const keep = f * (1 - er) ** n
        x = rng() < keep ? drawFrom(c.cdf, rng()) : Math.min(dim - 1, Math.floor(rng() * dim))
      } else {
        x = drawFrom(cdf, rng())
        if (er > 0) for (let q = 0; q < n; q++) if (rng() < er) x ^= 1 << q
      }
      y += dim * c.probs[x]
    }
    y /= shotsPerTrajectory
    const xn = (y - 1) / c.den
    run.sumX += xn
    run.sumX2 += xn * xn
    run.sumR += y - 1
    run.sumF += f
    run.sumF2 += f * f
    if (errors === 0) run.clean++
  }
  run.done = end
  return run
}

// Estimates so far, with standard errors over trajectories (shots within one
// trajectory are correlated, so they are not counted as independent).
export function noisySummary(run) {
  const m = run.done
  if (!m) return null
  const { n, e1, e2, er } = run.config
  const mean = (sum) => sum / m
  const se = (sum, sum2) => {
    const mu = sum / m
    return m > 1 ? Math.sqrt(Math.max(0, (sum2 - m * mu * mu) / (m - 1)) / m) : 0
  }
  const c0 = run.circuits[0]
  const readout = (1 - er) ** n
  return {
    trajectories: m,
    shots: m * run.config.shotsPerTrajectory,
    xeb: mean(run.sumX),
    xebErr: se(run.sumX, run.sumX2),
    xebRaw: mean(run.sumR),
    stateFidelity: mean(run.sumF),
    stateFidelityErr: se(run.sumF, run.sumF2),
    // what samples can show at best: state fidelity times readout survival
    fidelity: mean(run.sumF) * readout,
    fidelityErr: se(run.sumF, run.sumF2) * readout,
    predicted: predictedFidelity(c0.oneQ, c0.twoQ, e1, e2, er, n),
    cleanShare: run.clean / m,
    oneQ: c0.oneQ,
    twoQ: c0.twoQ,
  }
}

export function runNoisy(opts) {
  const run = createNoisyRun(opts)
  stepNoisy(run, opts.trajectories)
  return noisySummary(run)
}

// Mean exact XEB of the cut spoofer over the run's circuits, with its spread.
export function spoofOverRun(run) {
  const vals = run.circuits.map((c) => spoofXEB(c.circuit, c.probs).normalized)
  const m = vals.length
  const mu = vals.reduce((a, v) => a + v, 0) / m
  const sd = m > 1 ? Math.sqrt(vals.reduce((a, v) => a + (v - mu) ** 2, 0) / (m - 1)) : 0
  return { xeb: mu, err: sd / Math.sqrt(m), dropped: crossingCZs(run.circuits[0].circuit) }
}

// The textbook shortcut, kept for comparison: draw from f p + (1 - f) uniform.
// Its XEB equals f by construction, so it cannot test whether XEB tracks
// fidelity; the trajectory runner can.
export function sampleGlobalWhiteNoise(probs, f, shots, rng) {
  const cdf = cdfOf(probs)
  const out = new Float64Array(shots)
  for (let k = 0; k < shots; k++) {
    const x = rng() < f ? drawFrom(cdf, rng()) : Math.min(probs.length - 1, Math.floor(rng() * probs.length))
    out[k] = probs[x]
  }
  return out
}

// --- Porter-Thomas and anti-concentration -------------------------------------------------------

export function porterThomasHistogram(probs, bins = 30, yMax = 6) {
  const dim = probs.length
  const counts = new Float64Array(bins)
  for (let i = 0; i < dim; i++) {
    const y = dim * probs[i]
    if (y >= yMax) continue
    counts[Math.min(bins - 1, Math.floor((y / yMax) * bins))]++
  }
  const width = yMax / bins
  const centers = new Float64Array(bins)
  const observed = new Float64Array(bins)
  const theory = new Float64Array(bins)
  for (let b = 0; b < bins; b++) {
    centers[b] = (b + 0.5) * width
    // density over ALL strings, so the area matches the theory curve's
    observed[b] = counts[b] / (dim * width)
    // exact bin average of e^{-y}
    theory[b] = (Math.exp(-b * width) - Math.exp(-(b + 1) * width)) / width
  }
  return { centers, observed, theory, width }
}

// Z = 2^n sum p^2. Haar-random state: 2^(n+1)/(2^n + 1), close to 2.
// Uniform: 1. A product of Haar-random qubits: (4/3)^n.
export function distributionMetrics(probs) {
  const dim = probs.length
  const Z = collisionMoment(probs)
  return {
    Z,
    zHaar: (2 * dim) / (dim + 1),
    collision: Z / dim,
    collisionPT: 2 / (dim + 1),
    varRescaled: Z - 1, // mean of y is 1, so Var(y) = E[y^2] - 1 = Z - 1
    dim,
  }
}

// Renyi-2 entanglement entropy (bits) across the middle of the chain:
// S2 = -log2 Tr(rho_A^2). A matrix product state needs bond dimension at least
// 2^S2 there, which is what makes shallow 1D circuits easy to simulate.
export function renyi2Middle(state) {
  const n = state.n
  const nA = n >> 1
  const dA = 1 << nA, dB = 1 << (n - nA)
  // M[a][b] = psi(a + dA * b); purity = sum_{a,a'} |sum_b M[a][b] conj(M[a'][b])|^2
  let purity = 0
  for (let a = 0; a < dA; a++) {
    for (let a2 = a; a2 < dA; a2++) {
      let r = 0, i = 0
      for (let b = 0; b < dB; b++) {
        const k1 = a + dA * b, k2 = a2 + dA * b
        r += state.re[k1] * state.re[k2] + state.im[k1] * state.im[k2]
        i += state.im[k1] * state.re[k2] - state.re[k1] * state.im[k2]
      }
      purity += (a === a2 ? 1 : 2) * (r * r + i * i)
    }
  }
  // Haar-random state: E[purity] = (dA + dB) / (dA dB + 1)
  return { s2: -Math.log2(purity), max: nA, haar: -Math.log2((dA + dB) / (dA * dB + 1)) }
}

// One depth sweep over several circuit instances: mean and standard error of
// Z and of S2 at each depth.
export function anticoncentrationSweep(n, depths, instances, seed = 1) {
  return depths.map((depth) => {
    let z = 0, z2 = 0, s = 0, s2 = 0
    for (let k = 0; k < instances; k++) {
      const d = idealDistribution(n, depth, mixSeed(seed, k, 31))
      const Z = collisionMoment(d.probs)
      const S = renyi2Middle(d.state).s2
      z += Z; z2 += Z * Z; s += S; s2 += S * S
    }
    const m = instances
    const zm = z / m, sm = s / m
    const se = (sum2, mean) => (m > 1 ? Math.sqrt(Math.max(0, (sum2 - m * mean * mean) / (m - 1)) / m) : 0)
    return { depth, Z: zm, zErr: se(z2, zm), S2: sm, sErr: se(s2, sm) }
  })
}

// First depth at which the mean Z is within `tol` (relative) of the Haar value.
export function anticoncentrationDepth(rows, n, tol = 0.05) {
  const dim = 1 << n
  const zH = (2 * dim) / (dim + 1)
  const hit = rows.find((r) => Math.abs(r.Z - zH) / zH <= tol)
  return hit ? hit.depth : null
}

// --- Sycamore extrapolation --------------------------------------------------------------------

// Arute et al. 2019, supplement: mean simultaneous Pauli errors (Table 2) and
// the gate counts of the n = 53, m = 20 circuit (Table 4).
export const SYCAMORE = {
  n: 53, cycles: 20, oneQ: 1113, twoQ: 430,
  e1: 0.0016, e2: 0.0062, er: 0.0377,
  measured: 0.00224, measuredErr: 0.00021,
}

export const sycamorePrediction = () => predictedFidelity(SYCAMORE.oneQ, SYCAMORE.twoQ, SYCAMORE.e1, SYCAMORE.e2, SYCAMORE.er, SYCAMORE.n)
