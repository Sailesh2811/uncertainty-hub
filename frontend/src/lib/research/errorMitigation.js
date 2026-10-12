// Trotterized transverse-field Ising dynamics with real noise, and the two
// mitigation methods of the IBM utility experiment, for studio 22
// (TrotterIsingLab.jsx and ErrorMitigationStudio.jsx). Pure JS, seeded.
//
// Circuit (Kim et al., Nature 618, 500 (2023), here on a ring of n <= 12
// qubits instead of 127 on heavy hex): start in |0...0>, then per Trotter
// step an RZZ(theta_J) on every bond of the ring followed by RX(theta_h) on
// every qubit. RZZ(t) = exp(-i t/2 Z Z), RX(t) = exp(-i t/2 X). Kim et al.
// use theta_J = -pi/2. Observable: Mz = (1/n) sum_q <Z_q>. Qubit q is bit q
// of the basis index (little-endian).
//
// Noise is a sparse Pauli-Lindblad channel after every RZZ layer (van den
// Berg et al. 2023): for each bond, each of the 15 non-identity two-qubit
// Paulis P_k on that bond is a generator with rate l_k, and the layer's
// channel is the product over k of (w_k rho + (1 - w_k) P_k rho P_k) with
// w_k = (1 + exp(-2 l_k)) / 2. A per-gate error p2 sets l_k so that each
// generator fires with probability p2 / 15. The channel is Pauli because the
// experiment twirls its gates; an optional coherent over-rotation eps on
// every RZZ is not twirled and is not in the learned model.
//
// Everything is simulated one trajectory at a time: each generator fires
// with its probability, so the noise acts inside the circuit and nothing is
// computed from a formula for the answer. Each trajectory is measured
// `shotsPerTrajectory` times in the Z basis.
//
//   * ZNE with probabilistic error amplification: run at gain G by adding,
//     for each generator, an extra Pauli with rate (G - 1) l^_k, where l^ is
//     the learned model (true rates times `learnScale`). Fit and extrapolate
//     to G = 0.
//   * PEC: the inverse of each factor is (w rho - (1 - w) P rho P) / (2w - 1).
//     Sample it: apply P_k with probability 1 - w^_k and flip the sign; the
//     estimator is gamma * sign * outcome with gamma = prod 1/(2w^_k - 1) =
//     exp(2 sum l^_k). Unbiased when the model is right; its variance grows
//     like gamma^2.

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

export const KIM_THETA_J = -Math.PI / 2
export const KIM_GAINS = [1, 1.2, 1.6]

// --- statevector -------------------------------------------------------------------

function zeroState(n) {
  const s = { re: new Float64Array(1 << n), im: new Float64Array(1 << n), n }
  s.re[0] = 1
  return s
}

function applyRX(s, q, theta) {
  const { re, im } = s
  const c = Math.cos(theta / 2), sn = Math.sin(theta / 2)
  const mask = 1 << q
  for (let i = 0; i < re.length; i++) {
    if (i & mask) continue
    const j = i | mask
    const ar = re[i], ai = im[i], br = re[j], bi = im[j]
    re[i] = c * ar + sn * bi
    im[i] = c * ai - sn * br
    re[j] = sn * ai + c * br
    im[j] = -sn * ar + c * bi
  }
}

// One RZZ(theta) on every bond at once: the phase depends only on how many
// bonds are anti-aligned, which is cached per (n, edges).
const antiCache = new Map()
function antiAligned(n, edges) {
  const key = `${n}:${edges.length}`
  if (!antiCache.has(key)) {
    const t = new Uint8Array(1 << n)
    for (let i = 0; i < 1 << n; i++) {
      let k = 0
      for (const [a, b] of edges) k += ((i >>> a) ^ (i >>> b)) & 1
      t[i] = k
    }
    antiCache.set(key, t)
  }
  return antiCache.get(key)
}

function applyRZZLayer(s, edges, theta) {
  const { re, im, n } = s
  const m = edges.length
  const ph = new Float64Array(2 * (m + 1))
  for (let k = 0; k <= m; k++) {
    const phase = (-theta / 2) * (m - 2 * k) // each aligned bond -theta/2, anti-aligned +theta/2
    ph[2 * k] = Math.cos(phase)
    ph[2 * k + 1] = Math.sin(phase)
  }
  const anti = antiAligned(n, edges)
  for (let i = 0; i < re.length; i++) {
    const k = anti[i]
    const c = ph[2 * k], sn = ph[2 * k + 1]
    const ar = re[i], ai = im[i]
    re[i] = c * ar - sn * ai
    im[i] = c * ai + sn * ar
  }
}

// X^xm Z^zm, up to a global phase.
function applyPauli(s, xm, zm) {
  const { re, im } = s
  if (zm) {
    for (let i = 0; i < re.length; i++) {
      let v = i & zm, par = 0
      while (v) { par ^= 1; v &= v - 1 }
      if (par) { re[i] = -re[i]; im[i] = -im[i] }
    }
  }
  if (xm) {
    for (let i = 0; i < re.length; i++) {
      const j = i ^ xm
      if (j > i) {
        let t = re[i]; re[i] = re[j]; re[j] = t
        t = im[i]; im[i] = im[j]; im[j] = t
      }
    }
  }
}

export function ringEdges(n) {
  const edges = []
  for (let i = 0; i < n - 1; i++) edges.push([i, i + 1])
  if (n > 2) edges.push([n - 1, 0])
  return edges
}

function magnetization(s) {
  const { re, im, n } = s
  let m = 0
  for (let i = 0; i < re.length; i++) {
    const p = re[i] * re[i] + im[i] * im[i]
    let ones = 0, v = i
    while (v) { ones++; v &= v - 1 }
    m += p * (n - 2 * ones)
  }
  return m / n
}

// Exact Mz after 0..steps Trotter steps, noiseless.
export function exactSeries(n, steps, thetaH, thetaJ = KIM_THETA_J) {
  const s = zeroState(n)
  const edges = ringEdges(n)
  const out = [1]
  for (let t = 0; t < steps; t++) {
    applyRZZLayer(s, edges, thetaJ)
    for (let q = 0; q < n; q++) applyRX(s, q, thetaH)
    out.push(magnetization(s))
  }
  return out
}

export const exactMz = (n, steps, thetaH, thetaJ = KIM_THETA_J) => exactSeries(n, steps, thetaH, thetaJ)[steps]

// --- the noise model -------------------------------------------------------------------
//
// The 15 generators on a bond (a, b): X/Y/Z on a, on b, and the 9 products.
// As (xmask, zmask) pairs.
function bondPaulis(a, b) {
  const one = (q, t) => [t !== 3 ? 1 << q : 0, t !== 1 ? 1 << q : 0] // t: 1 X, 2 Y, 3 Z
  const out = []
  for (let ta = 0; ta < 4; ta++) {
    for (let tb = 0; tb < 4; tb++) {
      if (!ta && !tb) continue
      const A = ta ? one(a, ta) : [0, 0]
      const B = tb ? one(b, tb) : [0, 0]
      out.push([A[0] | B[0], A[1] | B[1]])
    }
  }
  return out
}

const pauliCache = new Map()
function paulisFor(n, edges) {
  if (!pauliCache.has(n)) pauliCache.set(n, edges.map(([a, b]) => bondPaulis(a, b)))
  return pauliCache.get(n)
}

// Generator rate from a per-gate error: each of the 15 fires with p2 / 15.
export const rateFor = (p2) => -0.5 * Math.log(1 - 2 * (p2 / 15))
const fireProb = (rate) => (1 - Math.exp(-2 * rate)) / 2

export function layerRate(n, p2) { return ringEdges(n).length * 15 * rateFor(p2) }

// PEC sampling cost for the whole circuit: gamma = exp(2 sum of rates).
export function pecGamma(n, steps, p2, learnScale = 1) {
  return Math.exp(2 * steps * layerRate(n, p2) * learnScale)
}

// Two-qubit gates in the backward light cone of one <Z_q> after `steps`
// steps on a ring: the cone covers 2t + 1 sites at depth t from the end.
export function lightConeGates(n, steps) {
  let g = 0
  for (let t = 1; t <= steps; t++) g += Math.min(n, 2 * (steps - t) + 2)
  return g
}

// --- one noisy trajectory ------------------------------------------------------------------
//
// mode: 'noisy' (gain G, physical plus amplification), or 'pec' (physical
// noise plus a quasi-probability sample of the inverse). Returns
// { value, sign } where value is Mz from `shots` measurements.
export function trajectory(cfg, rng, mode = 'noisy', gain = 1) {
  const { n, steps, thetaH, thetaJ = KIM_THETA_J, p2, eps = 0, learnScale = 1, shotsPerTrajectory = 4 } = cfg
  const edges = ringEdges(n)
  const paulis = paulisFor(n, edges)
  const r = rateFor(p2)
  const qPhys = fireProb(r)
  const qExtra = gain > 1 ? fireProb((gain - 1) * r * learnScale) : 0
  const qInv = mode === 'pec' ? fireProb(r * learnScale) : 0
  const s = zeroState(n)
  let sign = 1
  for (let t = 0; t < steps; t++) {
    applyRZZLayer(s, edges, thetaJ + eps)
    let xm = 0, zm = 0
    for (const bond of paulis) {
      for (const [px, pz] of bond) {
        let flips = 0
        if (rng() < qPhys) flips ^= 1
        if (qExtra && rng() < qExtra) flips ^= 1
        if (qInv && rng() < qInv) { flips ^= 1; sign = -sign }
        if (flips) { xm ^= px; zm ^= pz }
      }
    }
    if (xm || zm) applyPauli(s, xm, zm)
    for (let q = 0; q < n; q++) applyRX(s, q, thetaH)
  }
  // measure: sample bitstrings from |amplitude|^2
  const { re, im } = s
  let value = 0
  for (let k = 0; k < shotsPerTrajectory; k++) {
    let u = rng(), i = 0
    for (; i < re.length - 1; i++) {
      u -= re[i] * re[i] + im[i] * im[i]
      if (u < 0) break
    }
    let ones = 0, v = i
    while (v) { ones++; v &= v - 1 }
    value += (n - 2 * ones) / n
  }
  return { value: value / shotsPerTrajectory, sign }
}

// --- estimators ----------------------------------------------------------------------------

const meanSe = (xs) => {
  const m = xs.length
  if (!m) return { mean: 0, se: 0, count: 0 }
  const mean = xs.reduce((a, v) => a + v, 0) / m
  const v = m > 1 ? xs.reduce((a, x) => a + (x - mean) ** 2, 0) / (m - 1) : 0
  return { mean, se: Math.sqrt(v / m), count: m }
}

// Weighted least squares y = a + b G; returns the intercept at G = 0.
export function fitLinear(pts) {
  let sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0
  for (const { G, mean, se } of pts) {
    const w = 1 / Math.max(se * se, 1e-12)
    sw += w; sx += w * G; sy += w * mean; sxx += w * G * G; sxy += w * G * mean
  }
  const den = sw * sxx - sx * sx
  const b = den ? (sw * sxy - sx * sy) / den : 0
  return { value: (sy - b * sx) / sw, slope: b }
}

// y = A exp(-b G), fitted as a line in log|y| with weights (y/se)^2. Needs
// every point on the same side of zero and at least 2 standard errors from
// it; otherwise returns null (the exponential model has nothing to fit).
export function fitExponential(pts) {
  const sign = Math.sign(pts[0].mean)
  if (!sign || pts.some((p) => Math.sign(p.mean) !== sign || Math.abs(p.mean) < 2 * p.se)) return null
  const logs = pts.map((p) => ({ G: p.G, mean: Math.log(Math.abs(p.mean)), se: p.se / Math.abs(p.mean) }))
  const { value, slope } = fitLinear(logs)
  return { value: sign * Math.exp(value), rate: -slope }
}

// Parametric bootstrap of an extrapolation: redraw each gain's mean from
// its standard error, refit, and take the spread. Seeded.
export function bootstrap(pts, fit, rng, draws = 200) {
  const centre = fit(pts)
  if (!centre) return null
  const vals = []
  for (let d = 0; d < draws; d++) {
    const redraw = pts.map((p) => {
      let u = 0, v = 0
      while (u === 0) u = rng()
      while (v === 0) v = rng()
      return { ...p, mean: p.mean + p.se * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }
    })
    const f = fit(redraw)
    if (f) vals.push(f.value)
  }
  if (vals.length < draws / 2) return { value: centre.value, se: NaN }
  return { value: centre.value, se: meanSe(vals).se * Math.sqrt(vals.length) }
}

// --- one operating point, chunked --------------------------------------------------------
//
// A point spends the same shot budget on each method: `shots` for the
// unmitigated run, `shots` split over the ZNE gains, `shots` for PEC.

export function createPoint(cfg) {
  const T = Math.max(2, Math.round(cfg.shots / (cfg.shotsPerTrajectory || 4)))
  const gains = cfg.gains || KIM_GAINS
  const perGain = Math.max(2, Math.round(T / gains.length))
  const jobs = [
    { kind: 'raw', gain: 1, target: T, vals: [] },
    ...gains.map((G) => ({ kind: 'zne', gain: G, target: perGain, vals: [] })),
    { kind: 'pec', gain: 1, target: T, vals: [] },
  ]
  return {
    cfg: { ...cfg, gains },
    rng: mulberry32(mixSeed(cfg.seed, cfg.n, cfg.steps, Math.round(cfg.thetaH * 1e6), Math.round(cfg.p2 * 1e7))),
    jobs, cursor: 0, done: false,
  }
}

export function stepPoint(pt, budgetMs = 30, now = () => performance.now()) {
  const t0 = now()
  const gamma = pecGamma(pt.cfg.n, pt.cfg.steps, pt.cfg.p2, pt.cfg.learnScale ?? 1)
  while (!pt.done) {
    const job = pt.jobs[pt.cursor]
    if (job.vals.length >= job.target) {
      pt.cursor++
      if (pt.cursor >= pt.jobs.length) pt.done = true
      continue
    }
    const r = trajectory(pt.cfg, pt.rng, job.kind === 'pec' ? 'pec' : 'noisy', job.gain)
    job.vals.push(job.kind === 'pec' ? gamma * r.sign * r.value : r.value)
    if (now() - t0 >= budgetMs) break
  }
  return pt
}

export function pointProgress(pt) {
  const total = pt.jobs.reduce((a, j) => a + j.target, 0)
  return pt.jobs.reduce((a, j) => a + Math.min(j.vals.length, j.target), 0) / total
}

export function summarisePoint(pt) {
  const raw = meanSe(pt.jobs[0].vals)
  const zne = pt.jobs.filter((j) => j.kind === 'zne').map((j) => ({ G: j.gain, ...meanSe(j.vals) }))
  const pec = meanSe(pt.jobs[pt.jobs.length - 1].vals)
  const rng = mulberry32(mixSeed(pt.cfg.seed, 991))
  const ready = zne.every((z) => z.count >= 2)
  const lin = ready ? bootstrap(zne, fitLinear, rng) : null
  const exp = ready ? bootstrap(zne, fitExponential, rng) : null
  return {
    exact: exactMz(pt.cfg.n, pt.cfg.steps, pt.cfg.thetaH, pt.cfg.thetaJ ?? KIM_THETA_J),
    raw, zne, pec,
    zneLin: lin, zneExp: exp,
    gamma: pecGamma(pt.cfg.n, pt.cfg.steps, pt.cfg.p2, pt.cfg.learnScale ?? 1),
    shots: pt.cfg.shots,
  }
}

// Convenience for tests and scripts: run a point to completion.
export function runPoint(cfg) {
  const pt = createPoint(cfg)
  while (!pt.done) stepPoint(pt, 1e9)
  return summarisePoint(pt)
}

// Mean of noisy trajectories at gain 1 (no mitigation), for the dynamics tool.
export function noisyMean(cfg, trajectories, rng) {
  const vals = []
  for (let i = 0; i < trajectories; i++) vals.push(trajectory(cfg, rng).value)
  return meanSe(vals)
}
