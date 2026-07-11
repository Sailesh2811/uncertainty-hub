// Provable quantum-kernel speed-up — the discrete-log construction of
// Liu, Arunachalam & Temme (2021), "A rigorous and robust quantum speed-up in
// supervised machine learning" (arXiv:2010.02174). Pure JS, no deps.
//
// The idea. Data lives in the multiplicative group Z_p* = {1,…,p−1} under a
// primitive root g, so every x has a discrete logarithm dlog(x) with g^{dlog(x)} = x.
// The concept to learn is a HALF-INTERVAL in the log domain: y(x) = +1 iff
// (dlog(x) − s) mod (p−1) < (p−1)/2. A classical learner only sees x and would
// have to compute discrete logs to see this structure — believed hard. The
// quantum feature map |φ(x)⟩ is a uniform superposition over the coset
// {x·g^i : i = 0…d−1}, i.e. a width-d interval [dlog(x), dlog(x)+d−1] on the cyclic
// group. Its kernel (SWAP-test fidelity) is therefore a TENT function of the cyclic
// distance between the two logs — it "sees" the log-domain geometry the concept is
// defined in, so a kernel machine separates the classes with a provable margin.
//
// This module builds the exact discrete-log geometry for small primes, the quantum
// and a classical (RBF-on-raw-x) kernel, a least-squares kernel machine (LS-SVM /
// kernel ridge) to classify with them, finite-shot kernel estimation, and the
// generalization / robustness sweeps that make the separation visible.

// --- number theory -----------------------------------------------------------

export function powmod(base, exp, mod) {
  let r = 1
  base %= mod
  while (exp > 0) {
    if (exp & 1) r = (r * base) % mod
    base = (base * base) % mod
    exp = Math.floor(exp / 2)
  }
  return r
}

function primeFactors(n) {
  const fs = []
  let m = n
  for (let d = 2; d * d <= m; d++) {
    if (m % d === 0) {
      fs.push(d)
      while (m % d === 0) m = Math.floor(m / d)
    }
  }
  if (m > 1) fs.push(m)
  return fs
}

// Smallest primitive root (generator) of Z_p*.
export function findGenerator(p) {
  const order = p - 1
  const factors = primeFactors(order)
  for (let g = 2; g < p; g++) {
    if (factors.every((q) => powmod(g, order / q, p) !== 1)) return g
  }
  return 2
}

// dlog[x] = k with g^k ≡ x (mod p), for x = 1…p−1. dlog[0] unused.
export function discreteLogTable(p, g) {
  const dlog = new Int32Array(p)
  let acc = 1
  for (let k = 0; k < p - 1; k++) {
    dlog[acc] = k
    acc = (acc * g) % p
  }
  return dlog
}

// Curated primes (small enough to tabulate discrete logs instantly in-browser).
export const PRIMES = [
  { p: 127, note: 'toy · group order 126' },
  { p: 257, note: 'group order 256' },
  { p: 521, note: 'group order 520' },
  { p: 1031, note: 'largest · order 1030' },
]

// Build the full problem geometry once per prime.
export function buildGroup(p) {
  const g = findGenerator(p)
  const dlog = discreteLogTable(p, g)
  return { p, g, order: p - 1, dlog }
}

// --- concept & kernels -------------------------------------------------------

// Cyclic distance between two points on a ring of length m.
function cyclicDist(a, m) {
  let d = ((a % m) + m) % m
  return Math.min(d, m - d)
}

// Half-interval concept in the log domain, shifted by hidden s.
export function conceptLabel(dlogx, order, s) {
  return (((dlogx - s) % order) + order) % order < order / 2 ? 1 : -1
}

// Quantum kernel = SWAP-test fidelity |⟨φ(x)|φ(y)⟩|² of two width-d log-intervals.
// Amplitude overlap of equal-size intervals shifted by δ on the ring is
// max(0, d−δ)/d (a tent); the measured fidelity is its square.
export function quantumKernel(dlogx, dlogy, order, d) {
  const delta = cyclicDist(dlogx - dlogy, order)
  const overlap = Math.max(0, d - delta) / d
  return overlap * overlap
}

// Classical baseline: an RBF kernel on the RAW integer coordinate x/p. Because
// discrete log scrambles x, the labels have no smooth structure here → no signal.
export function classicalKernel(x, y, p, gamma) {
  const dx = (x - y) / p
  return Math.exp(-gamma * dx * dx)
}

// --- linear algebra: solve (A) α = b via Gaussian elimination ----------------

function solveLinear(A, b) {
  const n = b.length
  // augmented copy
  const M = A.map((row, i) => [...row, b[i]])
  for (let col = 0; col < n; col++) {
    // partial pivot
    let piv = col
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r
    if (piv !== col) { const t = M[piv]; M[piv] = M[col]; M[col] = t }
    const d = M[col][col] || 1e-12
    for (let r = 0; r < n; r++) {
      if (r === col) continue
      const f = M[r][col] / d
      if (f === 0) continue
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c]
    }
  }
  const x = new Array(n)
  for (let i = 0; i < n; i++) x[i] = M[i][n] / (M[i][i] || 1e-12)
  return x
}

// --- least-squares kernel machine (LS-SVM / kernel ridge) --------------------
// Train:  (K + λI) α = y.   Predict: f(x*) = Σ αᵢ K(x*, xᵢ),  label = sign(f).

export function krrTrain(K, y, lambda) {
  const A = K.map((row, i) => row.map((v, j) => v + (i === j ? lambda : 0)))
  return solveLinear(A, y)
}

export function krrPredict(alpha, Krow) {
  let f = 0
  for (let i = 0; i < alpha.length; i++) f += alpha[i] * Krow[i]
  return f
}

// --- seeded RNG + finite-shot kernel estimation ------------------------------

export function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function gaussianFrom(rng) {
  let u = 0, v = 0
  while (u === 0) u = rng()
  while (v === 0) v = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

// A quantum kernel entry is a fidelity estimated by R SWAP-test shots: F̂ is a
// Binomial(R, F)/R, i.e. F plus Gaussian noise of variance F(1−F)/R. shots = 0
// means the exact (infinite-shot) value.
export function noisyFidelity(F, shots, rng) {
  if (!shots || shots <= 0) return F
  const sigma = Math.sqrt(Math.max(F * (1 - F), 1e-9) / shots)
  return Math.min(1, Math.max(0, F + gaussianFrom(rng) * sigma))
}

// --- datasets ----------------------------------------------------------------

// Sample `count` distinct elements of Z_p* deterministically from a seed.
export function sampleData(p, count, seed) {
  const rng = mulberry32(seed)
  const chosen = new Set()
  const xs = []
  const cap = Math.min(count, p - 1)
  while (xs.length < cap) {
    const x = 1 + Math.floor(rng() * (p - 1))
    if (!chosen.has(x)) { chosen.add(x); xs.push(x) }
  }
  return xs
}

// --- full experiment ---------------------------------------------------------
// Build a labelled sample, split into train/test, fit the LS-SVM with both the
// quantum and the classical kernel (optionally with finite-shot noise), and
// report accuracies + the Gram matrices for visualisation.

export function runExperiment({
  p, d, s, nTrain, nTest, shots = 0, lambda = 0.05, gammaClassical = 30, seed = 7,
}) {
  const grp = buildGroup(p)
  const { order, dlog } = grp

  const total = nTrain + nTest
  const xs = sampleData(p, total, seed)
  const labels = xs.map((x) => conceptLabel(dlog[x], order, s))
  const logs = xs.map((x) => dlog[x])

  const trainIdx = xs.map((_, i) => i).slice(0, nTrain)
  const testIdx = xs.map((_, i) => i).slice(nTrain, nTrain + nTest)

  const rng = mulberry32(seed * 2654435761 >>> 0)

  // symmetric kernel between two sample rows (with optional shot noise, quantum only)
  const qk = (i, j) => {
    if (i === j) return 1
    const F = quantumKernel(logs[i], logs[j], order, d)
    return noisyFidelity(F, shots, rng)
  }
  const ck = (i, j) => classicalKernel(xs[i], xs[j], p, gammaClassical)

  function accuracyFor(kernelFn) {
    // train Gram
    const Ktr = trainIdx.map((i) => trainIdx.map((j) => kernelFn(i, j)))
    const ytr = trainIdx.map((i) => labels[i])
    const alpha = krrTrain(Ktr, ytr, lambda)
    const score = (idxSet) => {
      let correct = 0
      for (const i of idxSet) {
        const row = trainIdx.map((j) => kernelFn(i, j))
        const f = krrPredict(alpha, row)
        if ((f >= 0 ? 1 : -1) === labels[i]) correct++
      }
      return idxSet.length ? correct / idxSet.length : 0
    }
    return { train: score(trainIdx), test: score(testIdx), alpha }
  }

  const quantum = accuracyFor(qk)
  const classical = accuracyFor(ck)

  // Gram matrices over the whole sample, ordered by (label, log) so the quantum
  // block structure is visible and the classical scramble obvious.
  const order2 = xs.map((_, i) => i).sort((a, b) =>
    labels[a] - labels[b] || logs[a] - logs[b])
  const gramQ = order2.map((i) => order2.map((j) => (i === j ? 1 : quantumKernel(logs[i], logs[j], order, d))))
  const gramC = order2.map((i) => order2.map((j) => classicalKernel(xs[i], xs[j], p, gammaClassical)))
  const gramLabels = order2.map((i) => labels[i])

  return {
    group: grp,
    xs, logs, labels,
    quantum, classical,
    gramQ, gramC, gramLabels,
    nTrain, nTest,
  }
}

// Generalization sweep: test accuracy vs training-set size, quantum vs classical.
export function generalizationSweep({ p, d, s, sizes, nTest = 60, shots = 0, lambda = 0.05, gammaClassical = 30, seed = 7 }) {
  return sizes.map((nTrain) => {
    const r = runExperiment({ p, d, s, nTrain, nTest, shots, lambda, gammaClassical, seed })
    return { nTrain, quantum: r.quantum.test, classical: r.classical.test }
  })
}

// Robustness sweep: quantum test accuracy vs shots per kernel entry.
export function shotSweep({ p, d, s, nTrain, nTest = 60, shotList, lambda = 0.05, seed = 7 }) {
  return shotList.map((shots) => {
    const r = runExperiment({ p, d, s, nTrain, nTest, shots, lambda, seed })
    return { shots, test: r.quantum.test, train: r.quantum.train }
  })
}
