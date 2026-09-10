// Random Circuit Sampling (RCS) + Linear Cross-Entropy Benchmarking (XEB)
// engine — pure JS, no deps. This is the browser-native port of the reference
// framework (Boixo et al. 2018; Arute et al. / Google 2019): build a brickwork
// random circuit from Haar-random single-qubit gates + CZ entanglers, evaluate
// its ideal output distribution exactly on a statevector, then score noisy
// samples with linear XEB and study the Porter–Thomas statistics that make a
// quantum-advantage claim credible.
//
// Conventions match the rest of lib/research: a statevector is {re, im, n} with
// little-endian bit ordering (basis index i, qubit q -> (i>>q)&1).

export const QUBIT_OPTIONS = [4, 6, 8, 10, 12]

// --- complex statevector primitives -----------------------------------------

function zeroState(n) {
  const s = { re: new Float64Array(1 << n), im: new Float64Array(1 << n), n }
  s.re[0] = 1
  return s
}

// Apply an arbitrary single-qubit 2x2 unitary U (row-major complex) to qubit q.
// U = [[a, b], [c, d]] with a=(ar,ai) etc.
function applyU(s, q, U) {
  const { re, im, n } = s
  const { ar, ai, br, bi, cr, ci, dr, di } = U
  const mask = 1 << q
  for (let i = 0; i < (1 << n); i++) {
    if (i & mask) continue
    const j = i | mask
    const x0r = re[i], x0i = im[i], x1r = re[j], x1i = im[j]
    // new|0> = a*x0 + b*x1
    re[i] = ar * x0r - ai * x0i + br * x1r - bi * x1i
    im[i] = ar * x0i + ai * x0r + br * x1i + bi * x1r
    // new|1> = c*x0 + d*x1
    re[j] = cr * x0r - ci * x0i + dr * x1r - di * x1i
    im[j] = cr * x0i + ci * x0r + dr * x1i + di * x1r
  }
}

// Controlled-Z on qubits (a,b): negate amplitudes where both bits are 1.
function applyCZ(s, a, b) {
  const { re, im, n } = s
  const ma = 1 << a, mb = 1 << b
  for (let i = 0; i < (1 << n); i++) {
    if ((i & ma) && (i & mb)) { re[i] = -re[i]; im[i] = -im[i] }
  }
}

// --- randomness --------------------------------------------------------------

// Small deterministic PRNG (mulberry32) so a given seed reproduces a circuit.
function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Haar-random SU(2), returned as a row-major complex 2x2 (global phase omitted —
// it does not affect output probabilities). Uses the standard parametrisation
// U = [[e^{iψ}cosξ, e^{iχ}sinξ], [-e^{-iχ}sinξ, e^{-iψ}cosξ]] with
// ξ = asin(√u), and ψ,χ uniform on [0,2π).
function haarSU2(rng) {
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

// Brickwork entangling pairs for a linear chain, offset alternating per layer.
export function entanglingPairs(n, layer) {
  const offset = layer % 2
  const pairs = []
  for (let i = offset; i + 1 < n; i += 2) pairs.push([i, i + 1])
  return pairs
}

// --- circuit build + exact distribution -------------------------------------

// Build a depth-`depth` brickwork random circuit and return its ideal output
// probability distribution (Float64Array of length 2^n) plus gate counts.
export function idealDistribution(n, depth, seed = 1) {
  const rng = mulberry32(seed)
  const s = zeroState(n)
  let oneQ = 0, twoQ = 0
  for (let layer = 0; layer < depth; layer++) {
    for (let q = 0; q < n; q++) { applyU(s, q, haarSU2(rng)); oneQ++ }
    for (const [a, b] of entanglingPairs(n, layer)) { applyCZ(s, a, b); twoQ++ }
  }
  const dim = 1 << n
  const probs = new Float64Array(dim)
  for (let i = 0; i < dim; i++) probs[i] = s.re[i] * s.re[i] + s.im[i] * s.im[i]
  return { probs, n, depth, oneQ, twoQ, gates: oneQ + twoQ }
}

// --- fidelity model ----------------------------------------------------------

// Digital-error fidelity: each gate independently survives with prob (1-error),
// so the circuit fidelity is the product over all gates. This is the standard
// first-order model that underlies XEB fidelity estimates.
export function predictedFidelity(oneQ, twoQ, e1, e2) {
  return Math.pow(1 - e1, oneQ) * Math.pow(1 - e2, twoQ)
}

// --- sampling ----------------------------------------------------------------

// Draw one basis-state index from a cumulative distribution via binary search.
function sampleFromCDF(cdf, r) {
  let lo = 0, hi = cdf.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (r < cdf[mid]) hi = mid; else lo = mid + 1
  }
  return lo
}

// Sample `shots` bitstrings from a device of fidelity `f`, using the standard
// global-white-noise model: with probability f the shot is drawn from the ideal
// distribution, otherwise from the uniform distribution. E[XEB] == f exactly.
// Returns { indices, sampleProbs } where sampleProbs holds ideal p at each shot.
export function sampleDevice(probs, f, shots, seed = 7) {
  const dim = probs.length
  const cdf = new Float64Array(dim)
  let acc = 0
  for (let i = 0; i < dim; i++) { acc += probs[i]; cdf[i] = acc }
  const rng = mulberry32(seed)
  const indices = new Int32Array(shots)
  const sampleProbs = new Float64Array(shots)
  for (let k = 0; k < shots; k++) {
    let idx
    if (rng() < f) idx = sampleFromCDF(cdf, rng() * acc)
    else idx = Math.min(dim - 1, (rng() * dim) | 0)
    indices[k] = idx
    sampleProbs[k] = probs[idx]
  }
  return { indices, sampleProbs }
}

// Raw linear XEB: F = 2^n * mean(p_ideal at sampled strings) - 1. This is the
// textbook estimator; it equals the fidelity only once the circuit is deep
// enough to anti-concentrate (so that 2^n·Σp² -> 2 and the denominator below
// -> 1).
export function linearXEB(probs, sampleProbs) {
  if (sampleProbs.length === 0) return NaN
  let sum = 0
  for (let k = 0; k < sampleProbs.length; k++) sum += sampleProbs[k]
  return probs.length * (sum / sampleProbs.length) - 1
}

// 2^n·Σp² — the ideal-sampling value of 2^n·p. Equals ~2 for Porter–Thomas.
export function collisionMoment(probs) {
  let s2 = 0
  for (let i = 0; i < probs.length; i++) s2 += probs[i] * probs[i]
  return probs.length * s2
}

// Normalized (unbiased) linear XEB fidelity:
//   F = (2^n·⟨p⟩_samples − 1) / (2^n·Σp² − 1)
// Under the global-white-noise model this equals the true circuit fidelity f
// exactly, at any depth — it removes the finite-size anti-concentration bias of
// the raw estimator, which is why practical XEB uses this normalization.
export function normalizedXEB(probs, sampleProbs) {
  const denom = collisionMoment(probs) - 1
  if (sampleProbs.length === 0 || Math.abs(denom) < 1e-12) return NaN
  return linearXEB(probs, sampleProbs) / denom
}

// Convenience: full single-experiment run (build, predict fidelity, sample, score).
export function runExperiment({ n, depth, e1, e2, shots, seed = 1 }) {
  const dist = idealDistribution(n, depth, seed)
  const f = predictedFidelity(dist.oneQ, dist.twoQ, e1, e2)
  const { sampleProbs } = sampleDevice(dist.probs, f, shots, seed + 101)
  const xeb = normalizedXEB(dist.probs, sampleProbs)
  const xebRaw = linearXEB(dist.probs, sampleProbs)
  return { ...dist, fidelity: f, xeb, xebRaw }
}

// --- Porter–Thomas analysis --------------------------------------------------

// Histogram of the rescaled probabilities y = N*p against the theoretical
// unit-exponential P(y) = e^{-y}. Returns bin centers + observed/theory density.
export function porterThomasHistogram(probs, bins = 40, yMax = 6) {
  const dim = probs.length
  const edges = new Float64Array(bins + 1)
  for (let b = 0; b <= bins; b++) edges[b] = (b / bins) * yMax
  const counts = new Float64Array(bins)
  let inRange = 0
  for (let i = 0; i < dim; i++) {
    const y = dim * probs[i]
    if (y >= yMax) continue
    const b = Math.min(bins - 1, Math.floor((y / yMax) * bins))
    counts[b]++
    inRange++
  }
  const width = yMax / bins
  const centers = new Float64Array(bins)
  const observed = new Float64Array(bins)
  const theory = new Float64Array(bins)
  for (let b = 0; b < bins; b++) {
    centers[b] = (b + 0.5) * width
    observed[b] = inRange ? counts[b] / (inRange * width) : 0 // density
    theory[b] = Math.exp(-centers[b])
  }
  return { centers, observed, theory }
}

// Summary statistics for how "quantum-random" a distribution is.
//   mean_rescaled, var_rescaled -> 1 for ideal Porter–Thomas
//   collision (Σ p^2) -> 2/(N+1) for Porter–Thomas, 1/N for uniform
export function distributionMetrics(probs) {
  const dim = probs.length
  let collision = 0
  for (let i = 0; i < dim; i++) collision += probs[i] * probs[i]
  const meanY = 1 // Σ N p / N = Σ p = 1 by normalisation
  let varAcc = 0
  for (let i = 0; i < dim; i++) { const y = dim * probs[i]; varAcc += (y - meanY) * (y - meanY) }
  return {
    collision,
    collisionPT: 2 / (dim + 1),
    collisionUniform: 1 / dim,
    varRescaled: varAcc / dim,   // ideal exp -> 1.0
    dim,
  }
}
