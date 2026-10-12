// The discrete-log learning problem of Liu, Arunachalam and Temme (2021, "A
// rigorous and robust quantum speed-up in supervised machine learning",
// arXiv 2010.02174), for studio 23 (ProvableKernelStudio.jsx and
// GeneralizationLab.jsx). Pure JS, seeded.
//
// Data are x in Z_p^* = {1, ..., p - 1}; g is the smallest primitive root and
// log(x) the discrete log, g^log(x) = x mod p. The concept with shift s is
// y(x) = +1 when (log(x) - s) mod (p - 1) < (p - 1) / 2, else -1: a half of
// the cycle in the log coordinate, scrambled in the x coordinate.
//
// The quantum feature map is |phi(x)> = d^(-1/2) sum_{i<d} |x g^i>, an
// interval of d consecutive logs. Its kernel |<phi(x)|phi(x')>|^2 is
// (max(0, d - delta) / d)^2 with delta the cyclic distance between the logs.
// A quantum computer prepares |phi(x)> in time polynomial in log p; this
// module computes the same number by taking discrete logs from a table, which
// is only possible because p here is tiny. That is the whole point of the
// classical counterpoint: with a discrete-log table, a classical learner can
// use exactly this kernel.
//
// Three learners, one classifier. All three use the same kernel ridge
// classifier (minimise squared error plus lambda times the norm, then take
// the sign; Liu et al. use a hinge-loss SVM, which the theorem needs for its
// margin argument, but at these sizes the two agree on the sign):
//   quantum   the feature-map kernel, estimated from a finite number of
//             shots per entry as hardware would (or exactly, shots = 0);
//   rbf       a Gaussian kernel on x / p, a generic classical learner that
//             never computes a log;
//   dlog      the feature-map kernel computed classically from the log
//             table: feasible here, infeasible when p has hundreds of digits.
//
// Kernel estimation. 'inversion' runs U(x)^dagger U(x') and counts the
// all-zeros outcome: k ~ Binomial(R, F), estimate k / R, variance
// F(1 - F) / R (this is the estimator in Liu et al.). 'swap' uses a SWAP
// test: P(0) = (1 + F) / 2, estimate 2k / R - 1, variance (1 - F^2) / R,
// noisier near F = 0. Each pair is estimated once, so the Gram matrix is
// symmetric; diagonal entries are 1.

// --- seeded randomness ----------------------------------------------------------------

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

function gauss(rng) {
  let u = 0, v = 0
  while (u === 0) u = rng()
  while (v === 0) v = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

// Binomial(R, q): exact by counting geometric gaps when the expected count
// on the rarer side is small, normal with continuity rounding otherwise.
export function binomial(R, q, rng) {
  if (q <= 0) return 0
  if (q >= 1) return R
  const flip = q > 0.5
  const r = flip ? 1 - q : q
  let k
  if (R * r < 40) {
    k = 0
    const lq = Math.log(1 - r)
    let pos = 0
    for (;;) {
      pos += Math.floor(Math.log(1 - rng()) / lq) + 1
      if (pos > R) break
      k++
    }
  } else {
    k = Math.round(R * r + gauss(rng) * Math.sqrt(R * r * (1 - r)))
    k = Math.min(R, Math.max(0, k))
  }
  return flip ? R - k : k
}

// --- number theory ----------------------------------------------------------------------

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

export function findGenerator(p) {
  const order = p - 1
  const factors = primeFactors(order)
  for (let g = 2; g < p; g++) if (factors.every((q) => powmod(g, order / q, p) !== 1)) return g
  return 2
}

export function discreteLogTable(p, g) {
  const dlog = new Int32Array(p)
  let acc = 1
  for (let k = 0; k < p - 1; k++) {
    dlog[acc] = k
    acc = (acc * g) % p
  }
  return dlog
}

export const PRIMES = [127, 257, 521, 1031, 2053]

const groups = new Map()
export function groupFor(p) {
  if (!groups.has(p)) {
    const g = findGenerator(p)
    groups.set(p, { p, g, order: p - 1, dlog: discreteLogTable(p, g), d: Math.max(4, Math.round((p - 1) / 4)) })
  }
  return groups.get(p)
}

// Baby-step giant-step needs about 2 sqrt(p) group operations: the generic
// classical cost the theorem assumes cannot be beaten by much.
export const bsgsOps = (p) => Math.ceil(2 * Math.sqrt(p))

// --- concept and kernels ----------------------------------------------------------------

const cyclic = (a, m) => { const d = ((a % m) + m) % m; return Math.min(d, m - d) }

export const conceptLabel = (logx, order, s) => ((((logx - s) % order) + order) % order < order / 2 ? 1 : -1)

export function featureKernel(logx, logy, order, d) {
  const o = Math.max(0, d - cyclic(logx - logy, order)) / d
  return o * o
}

export const rbfKernel = (x, y, p, gamma) => Math.exp(-gamma * ((x - y) / p) ** 2)

export const ESTIMATORS = {
  inversion: { label: 'Inversion test', blurb: 'Count the all-zeros outcome of U(x)† U(x′): variance F(1 − F)/R. The estimator in Liu et al.' },
  swap: { label: 'SWAP test', blurb: 'P(0) = (1 + F)/2: variance (1 − F²)/R, noisier where the kernel is small.' },
}

export function estimateKernel(F, shots, estimator, rng) {
  if (!shots) return F
  if (estimator === 'swap') return (2 * binomial(shots, (1 + F) / 2, rng)) / shots - 1
  return binomial(shots, F, rng) / shots
}

// --- kernel ridge classifier -----------------------------------------------------------

// Solve (K + lambda I) a = y by Cholesky (K is a Gram matrix, so K + lambda I
// is symmetric positive definite for lambda > 0 even when noise breaks
// positivity a little; a failed factorisation falls back to more lambda).
export function ridgeFit(K, y, lambda) {
  const n = y.length
  for (let extra = 0; extra < 6; extra++) {
    const lam = lambda * 10 ** extra
    const L = new Float64Array(n * n)
    let ok = true
    for (let i = 0; i < n && ok; i++) {
      for (let j = 0; j <= i; j++) {
        let sum = K[i][j] + (i === j ? lam : 0)
        for (let k = 0; k < j; k++) sum -= L[i * n + k] * L[j * n + k]
        if (i === j) {
          if (sum <= 1e-12) { ok = false; break }
          L[i * n + i] = Math.sqrt(sum)
        } else L[i * n + j] = sum / L[j * n + j]
      }
    }
    if (!ok) continue
    const z = new Float64Array(n)
    for (let i = 0; i < n; i++) { let s = y[i]; for (let k = 0; k < i; k++) s -= L[i * n + k] * z[k]; z[i] = s / L[i * n + i] }
    const a = new Float64Array(n)
    for (let i = n - 1; i >= 0; i--) { let s = z[i]; for (let k = i + 1; k < n; k++) s -= L[k * n + i] * a[k]; a[i] = s / L[i * n + i] }
    return { alpha: a, lambda: lam }
  }
  return { alpha: new Float64Array(n), lambda: NaN }
}

// --- one trial ---------------------------------------------------------------------------
//
// A trial draws a fresh concept shift s and a fresh sample of distinct
// points from its seed, splits it into train and test, and scores the three
// learners on the same split. The test set is whatever the group has left
// after training, capped at nTest; the trial reports the size it used.

export const LEARNERS = {
  quantum: { label: 'Quantum kernel', blurb: 'Feature-map kernel, estimated from shots as hardware would.' },
  rbf: { label: 'Classical RBF on x', blurb: 'Gaussian kernel on x/p. Never computes a discrete log.' },
  dlog: { label: 'Classical with logs', blurb: 'The same feature-map kernel, computed from a discrete-log table. Feasible only because p is small.' },
}

export function runTrial({ p, nTrain, nTest = 100, shots = 0, estimator = 'inversion', lambda = 0.05, gamma = 30, seed = 1, keepGram = false }) {
  const G = groupFor(p)
  const rng = mulberry32(mixSeed(seed, p, nTrain))
  const s = Math.floor(rng() * G.order)
  const avail = p - 1
  const train = Math.min(nTrain, avail - 2)
  const test = Math.max(0, Math.min(nTest, avail - train))
  // partial Fisher-Yates over 1..p-1
  const pool = Array.from({ length: avail }, (_, i) => i + 1)
  for (let i = 0; i < train + test; i++) {
    const j = i + Math.floor(rng() * (avail - i))
    const t = pool[i]; pool[i] = pool[j]; pool[j] = t
  }
  const xs = pool.slice(0, train + test)
  const logs = xs.map((x) => G.dlog[x])
  const y = logs.map((l) => conceptLabel(l, G.order, s))
  const tr = xs.map((_, i) => i).slice(0, train)
  const te = xs.map((_, i) => i).slice(train)

  const noise = mulberry32(mixSeed(seed, p, nTrain, shots, estimator === 'swap' ? 2 : 1))
  const exactQ = (i, j) => (i === j ? 1 : featureKernel(logs[i], logs[j], G.order, G.d))
  // Estimated entries, each pair drawn once (symmetric).
  const est = new Map()
  const quantum = (i, j) => {
    if (i === j || !shots) return exactQ(i, j)
    const key = i < j ? i * 4096 + j : j * 4096 + i
    if (!est.has(key)) est.set(key, estimateKernel(exactQ(i, j), shots, estimator, noise))
    return est.get(key)
  }
  const rbf = (i, j) => rbfKernel(xs[i], xs[j], p, gamma)
  const score = (kern) => {
    const K = tr.map((i) => tr.map((j) => kern(i, j)))
    const { alpha } = ridgeFit(K, tr.map((i) => y[i]), lambda)
    const acc = (set) => {
      if (!set.length) return NaN
      let ok = 0
      for (const i of set) {
        let f = 0
        tr.forEach((j, k) => { f += alpha[k] * kern(i, j) })
        if ((f >= 0 ? 1 : -1) === y[i]) ok++
      }
      return ok / set.length
    }
    return { train: acc(tr), test: acc(te) }
  }
  const out = { p, s, g: G.g, d: G.d, train, test, quantum: score(quantum), rbf: score(rbf), dlog: score(exactQ) }
  if (keepGram) {
    const order = xs.map((_, i) => i).sort((a, b) => y[a] - y[b] || ((logs[a] - s + G.order) % G.order) - ((logs[b] - s + G.order) % G.order))
    const step = Math.max(1, Math.ceil(order.length / 60))
    const shown = order.filter((_, k) => k % step === 0)
    out.gram = {
      labels: shown.map((i) => y[i]),
      quantum: shown.map((i) => shown.map((j) => quantum(i, j))),
      rbf: shown.map((i) => shown.map((j) => rbf(i, j))),
      every: step,
    }
  }
  return out
}

// Mean and standard error over trials, per learner.
export function summariseTrials(trials) {
  const out = {}
  for (const k of Object.keys(LEARNERS)) {
    const v = trials.map((t) => t[k].test).filter(Number.isFinite)
    const m = v.reduce((a, x) => a + x, 0) / Math.max(1, v.length)
    const sd = v.length > 1 ? Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / (v.length - 1)) : 0
    out[k] = { mean: m, se: v.length ? sd / Math.sqrt(v.length) : 0, min: Math.min(...v), max: Math.max(...v), count: v.length }
  }
  out.testSize = trials.length ? Math.min(...trials.map((t) => t.test)) : 0
  return out
}

export function runTrials(cfg, trials) {
  const out = []
  for (let t = 0; t < trials; t++) out.push(runTrial({ ...cfg, seed: mixSeed(cfg.seed ?? 1, t + 1) }))
  return summariseTrials(out)
}
