// Numerics for the quantum-kernel SVM project (intermediate).
//
// CONVENTION, shared with the project's code track. The feature map is
// Qiskit's ZZFeatureMap on n qubits, repeated `reps` times. One repetition is
//
//     H on every qubit
//     P(2 x_i)                        on qubit i, for every i
//     CX(i,j) . P(2 (pi - x_i)(pi - x_j)) on j . CX(i,j)   for every pair i < j
//
// P(t) = diag(1, e^{i t}). The code track writes rz(t) instead of p(t); the
// two differ by the global phase e^{-i t / 2}, which cancels in every quantity
// here (a kernel is a squared overlap and ZZ is diagonal), so both give the
// same numbers. featureState pins this against Qiskit in the tests.
//
// The kernel is the squared overlap of two feature states,
//
//     k(x, y) = |<phi(x)|phi(y)>|^2,
//
// which is exactly the probability that the compute-uncompute circuit
// U(y)^dagger U(x) |0...0> is measured as all zeros. That is how a device
// estimates it: run the circuit `shots` times and count the all-zero results.
//
// Amplitude indexing is Qiskit's: the bit of qubit q in basis state `idx` is
// (idx >> q) & 1.

export const TAU = 2 * Math.PI

// The gap either side of zero used when labelling the ad hoc dataset.
export const ADHOC_GAP = 0.3

/* ── the feature map, as an exact statevector ─────────────────────────────── */

function applyH(re, im, q, dim) {
  const mask = 1 << q
  const inv = Math.SQRT1_2
  for (let idx = 0; idx < dim; idx++) {
    if (idx & mask) continue
    const p = idx | mask
    const ar = re[idx], ai = im[idx], br = re[p], bi = im[p]
    re[idx] = (ar + br) * inv; im[idx] = (ai + bi) * inv
    re[p] = (ar - br) * inv; im[p] = (ai - bi) * inv
  }
}

// P(theta) = diag(1, e^{i theta}): a phase on the states where qubit q is 1.
function applyP(re, im, q, theta, dim) {
  const mask = 1 << q
  const c = Math.cos(theta), s = Math.sin(theta)
  for (let idx = 0; idx < dim; idx++) {
    if (!(idx & mask)) continue
    const r = re[idx], i = im[idx]
    re[idx] = r * c - i * s
    im[idx] = r * s + i * c
  }
}

function applyCX(re, im, ctrl, tgt, dim) {
  const cmask = 1 << ctrl
  const tmask = 1 << tgt
  for (let idx = 0; idx < dim; idx++) {
    if (!(idx & cmask)) continue
    const p = idx ^ tmask
    if (idx < p) {
      const tr = re[idx], ti = im[idx]
      re[idx] = re[p]; im[idx] = im[p]
      re[p] = tr; im[p] = ti
    }
  }
}

export const DEFAULT_MAP = { reps: 2, entangle: true }

/**
 * |phi(x)> for a point x of any dimension, one qubit per coordinate.
 * `entangle: false` drops the CX-P-CX blocks, which is the interesting
 * comparison: without them the kernel factorises and a classical machine can
 * compute it in closed form (see productKernel).
 */
export function featureState(x, { reps = 2, entangle = true } = {}) {
  const n = x.length
  const dim = 1 << n
  const re = new Float64Array(dim)
  const im = new Float64Array(dim)
  re[0] = 1
  for (let r = 0; r < reps; r++) {
    for (let q = 0; q < n; q++) applyH(re, im, q, dim)
    for (let q = 0; q < n; q++) applyP(re, im, q, 2 * x[q], dim)
    if (entangle) {
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          applyCX(re, im, i, j, dim)
          applyP(re, im, j, 2 * (Math.PI - x[i]) * (Math.PI - x[j]), dim)
          applyCX(re, im, i, j, dim)
        }
      }
    }
  }
  return { re, im, n }
}

/** k(x, y) = |<phi(x)|phi(y)>|^2 from two states built by featureState. */
export function overlap(A, B) {
  let r = 0, i = 0
  for (let k = 0; k < A.re.length; k++) {
    r += A.re[k] * B.re[k] + A.im[k] * B.im[k]
    i += A.re[k] * B.im[k] - A.im[k] * B.re[k]
  }
  return r * r + i * i
}

export const quantumKernel = (x, y, map = DEFAULT_MAP) =>
  overlap(featureState(x, map), featureState(y, map))

/**
 * The closed form of the kernel at reps = 1, for any number of qubits.
 *
 * At one repetition the map is diagonal after the Hadamards, so
 * |phi(x)> = (1/sqrt(2^n)) sum_z e^{i f_z(x)} |z> with
 * f_z(x) = sum_i 2 x_i z_i + sum_{i<j} 2 (pi - x_i)(pi - x_j) (z_i XOR z_j),
 * and the overlap is the average of e^{i (f_z(y) - f_z(x))} over all z.
 */
export function closedFormKernel(x, y, { entangle = true } = {}) {
  const n = x.length
  const dim = 1 << n
  let sr = 0, si = 0
  for (let z = 0; z < dim; z++) {
    let phase = 0
    for (let i = 0; i < n; i++) {
      const zi = (z >> i) & 1
      if (zi) phase += 2 * (y[i] - x[i])
      if (!entangle) continue
      for (let j = i + 1; j < n; j++) {
        const zj = (z >> j) & 1
        if (zi ^ zj) {
          phase += 2 * ((Math.PI - y[i]) * (Math.PI - y[j]) - (Math.PI - x[i]) * (Math.PI - x[j]))
        }
      }
    }
    sr += Math.cos(phase)
    si += Math.sin(phase)
  }
  return (sr * sr + si * si) / (dim * dim)
}

/**
 * Take the entangling blocks out and the qubits never interact, so the kernel
 * is the product of one-qubit kernels, one per coordinate. That holds at any
 * number of repetitions, and it costs O(n) classically, whatever n is: the
 * entangling block is the only part of this feature map doing something a
 * classical machine could not shortcut. Verified against the full simulation
 * in the tests.
 */
export function factorisedKernel(x, y, map = DEFAULT_MAP) {
  let p = 1
  for (let i = 0; i < x.length; i++) {
    p *= overlap(featureState([x[i]], { ...map, entangle: false }), featureState([y[i]], { ...map, entangle: false }))
  }
  return p
}

/**
 * At one repetition that product has a closed form: each qubit holds
 * (|0> + e^{2 i x}|1>)/sqrt(2), so k(x, y) = prod_i cos^2(x_i - y_i). A plain
 * cosine kernel, and a classical one.
 */
export const cosineKernel = (x, y) =>
  x.reduce((p, xi, i) => p * Math.cos(xi - y[i]) ** 2, 1)

/** <phi(x)| Z...Z |phi(x)>: the parity of the feature state. */
export function parity(x, map = DEFAULT_MAP) {
  const { re, im } = featureState(x, map)
  let v = 0
  for (let k = 0; k < re.length; k++) {
    const p = re[k] ** 2 + im[k] ** 2
    let bits = 0
    for (let q = 0; q < x.length; q++) bits += (k >> q) & 1
    v += p * (bits % 2 === 0 ? 1 : -1)
  }
  return v
}

/* ── classical kernels, the baselines the quantum one has to beat ─────────── */

/** The straight-line baseline, scaled so its entries sit near the others'. */
export function linearKernel(x, y) {
  let s = 0
  for (let i = 0; i < x.length; i++) s += ((x[i] - Math.PI) / Math.PI) * ((y[i] - Math.PI) / Math.PI)
  return s + 1
}

/** The workhorse classical kernel. gamma is in the same units as the data. */
export function rbfKernel(x, y, gamma = 0.5) {
  let d = 0
  for (let i = 0; i < x.length; i++) d += (x[i] - y[i]) ** 2
  return Math.exp(-gamma * d)
}

export const KERNELS = {
  quantum: { label: 'Quantum ZZ', fn: (a, b, opt) => quantumKernel(a, b, opt) },
  product: { label: 'ZZ, no entangling', fn: (a, b, opt) => factorisedKernel(a, b, opt) },
  rbf: { label: 'Classical RBF', fn: (a, b, opt) => rbfKernel(a, b, opt?.gamma ?? 0.5) },
  linear: { label: 'Classical linear', fn: (a, b) => linearKernel(a, b) },
}

/* ── kernel matrices, the model, and how well the kernel fits the labels ──── */

export function kernelMatrix(A, B, kfn) {
  return A.map((a) => B.map((b) => kfn(a, b)))
}

/**
 * Kernel-target alignment, A(K, y) = y^T K y / (N ||K||_F).
 *
 * It is the cosine between the kernel matrix and the ideal matrix y y^T, so it
 * says how much of the kernel's structure lines up with the labels before any
 * training happens. Near 0 means the kernel cannot see the classes; the best
 * possible value is 1.
 */
export function alignment(K, y) {
  const n = y.length
  let num = 0, frob = 0
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      num += y[i] * y[j] * K[i][j]
      frob += K[i][j] ** 2
    }
  }
  return num / (n * Math.sqrt(frob) || 1)
}

/** Gauss-Jordan solve of a small dense system. */
export function solveLinear(M, b) {
  const n = b.length
  const A = M.map((row, i) => [...row, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r
    if (p !== c) { const t = A[c]; A[c] = A[p]; A[p] = t }
    const piv = A[c][c] || 1e-12
    for (let r = 0; r < n; r++) {
      if (r === c) continue
      const f = A[r][c] / piv
      if (f === 0) continue
      for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]
    }
  }
  return A.map((row, i) => row[n] / (A[i][i] || 1e-12))
}

/**
 * The least-squares support vector machine: (K + lambda I) alpha = y solved in
 * closed form. A textbook SVM solves a quadratic program instead and keeps only
 * the support vectors; this one keeps every point, and the two agree closely on
 * data this size while the closed form runs in a browser.
 */
export const trainLSSVM = (K, y, lambda = 0.01) =>
  solveLinear(K.map((row, i) => row.map((v, j) => (i === j ? v + lambda : v))), y)

/** Decision values sign(sum_i alpha_i k(x, x_i)) for every row of Kte. */
export const decide = (Kte, alpha) => Kte.map((row) => row.reduce((s, v, i) => s + v * alpha[i], 0))

export function accuracy(values, labels) {
  if (!labels.length) return null
  let ok = 0
  for (let i = 0; i < labels.length; i++) if (Math.sign(values[i] || 1) === labels[i]) ok++
  return ok / labels.length
}

/* ── shots and hardware ───────────────────────────────────────────────────── */

/**
 * What the compute-uncompute circuit costs on a chip: U(x) then U(y) inverted,
 * so everything is doubled. Assumes a device that can apply CX between any pair
 * used by the map; on a line the pairs beyond neighbours need SWAPs, which the
 * two-qubit case never hits.
 *
 * `cx` is the count as written. A compiler does better: U(x) ends with a CX and
 * U(y) inverted begins with the same one, so that pair cancels, which is `cx2`
 * and is exactly what Qiskit reports at optimisation level 1 (6 for two qubits
 * at two repetitions). At level 2 Qiskit resynthesises the whole thing into 3
 * CX, because any two-qubit unitary can be built from three; that shortcut is
 * particular to two qubits and does not survive a wider feature map, so the
 * fidelity here is costed on cx2.
 */
export function circuitCost(n, { reps = 2, entangle = true } = {}) {
  const pairs = entangle ? (n * (n - 1)) / 2 : 0
  const cx = 2 * reps * 2 * pairs          // 2 CX per pair per rep, doubled
  const single = 2 * reps * (n + n + pairs) // H, P per qubit, P per pair, doubled
  return { cx, cx2: Math.max(0, cx - 2), single }
}

/**
 * Probability that the circuit came through untouched.
 *
 * eps2 is the depolarizing parameter of the two-qubit channel, the same
 * quantity Qiskit's depolarizing_error(eps2, 2) takes: with probability eps2
 * the pair is replaced by the maximally mixed state, and a maximally mixed
 * two-qubit state is still the right one a sixteenth of the time, so the
 * survival probability per gate is 1 - eps2 * 15/16, not 1 - eps2. Costing it
 * the naive way predicts a squashing slope of 0.693 where an Aer noise model
 * measures 0.731; with this factor the prediction is 0.733. Noise is charged to
 * the two-qubit gates only, which is where nearly all of it is on real
 * hardware, and to the circuit as written rather than as a compiler would
 * shorten it.
 */
export const circuitFidelity = ({ cx }, eps2 = 0) => (1 - (eps2 * 15) / 16) ** cx

/**
 * The kernel a noisy device reports. With probability F the circuit is clean
 * and returns all zeros with probability k; otherwise the register comes out
 * uniformly random, which is all zeros with probability 2^-n. Readout error
 * flips each of the n bits with probability r, and only the all-zero outcome
 * counts, so multiply by (1 - r)^n and add the share of other outcomes that are
 * misread as all zeros.
 *
 * The result is an affine squashing of k toward 2^-n. It is a bias, not noise:
 * more shots will not remove it, but because it is affine it can be undone if
 * F and r are known, which is what `correctKernel` does.
 */
export function noisyKernel(k, n, { fidelity = 1, readout = 0 } = {}) {
  const dim = 2 ** n
  const clean = fidelity * k + (1 - fidelity) / dim
  const hit = (1 - readout) ** n
  const miss = (1 - hit) / (dim - 1)   // every other outcome, shared evenly
  return clean * hit + (1 - clean) * miss
}

/** Undo the affine squashing of noisyKernel, given the device parameters. */
export function correctKernel(kNoisy, n, device = {}) {
  const lo = noisyKernel(0, n, device)
  const hi = noisyKernel(1, n, device)
  return (kNoisy - lo) / (hi - lo || 1)
}

/**
 * One estimate of k from `shots` runs of the compute-uncompute circuit. The
 * count of all-zero results is Binomial(shots, k), so the estimate has standard
 * error sqrt(k (1 - k) / shots); we draw it from the normal approximation and
 * round to a whole number of counts, which is what a device can report.
 */
export function sampleKernel(k, shots, rng = Math.random) {
  const sd = Math.sqrt(Math.max(0, k * (1 - k)) / shots)
  let u = 0, v = 0
  while (u === 0) u = rng()
  while (v === 0) v = rng()
  const g = Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v)
  const hits = Math.round(Math.min(shots, Math.max(0, (k + sd * g) * shots)))
  return hits / shots
}

export const kernelStderr = (k, shots) => Math.sqrt(Math.max(0, k * (1 - k)) / shots)

/**
 * Smallest eigenvalue of a symmetric matrix, by the Jacobi rotation method.
 *
 * An exact kernel matrix is positive semidefinite, so every eigenvalue is at
 * least zero. Estimating each entry from shots breaks that: the sampled matrix
 * has negative eigenvalues, and a solver handed one can return an answer no
 * kernel could have produced. The usual repair is to clip those eigenvalues to
 * zero and rebuild the matrix.
 */
export function minEigenvalue(K) {
  const n = K.length
  if (!n) return 0
  const A = K.map((row) => [...row])
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] ** 2
    if (off < 1e-18) break
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-14) continue
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q])
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1))
        const c = 1 / Math.sqrt(t * t + 1)
        const s = t * c
        for (let k = 0; k < n; k++) {
          const akp = A[k][p], akq = A[k][q]
          A[k][p] = c * akp - s * akq
          A[k][q] = s * akp + c * akq
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p][k], aqk = A[q][k]
          A[p][k] = c * apk - s * aqk
          A[q][k] = s * apk + c * aqk
        }
      }
    }
  }
  return Math.min(...A.map((row, i) => row[i]))
}

/**
 * Exponential concentration: how far apart two random points' kernel values
 * are, as the number of qubits grows.
 *
 * For a feature map that spreads states widely, the overlap of two unrelated
 * states falls toward 2^-n and the spread around it falls with it. Since the
 * shot noise on an estimate only falls as 1/sqrt(shots), the shots needed to
 * tell two off-diagonal entries apart grow like 4^n. This is the practical
 * ceiling on scaling a quantum kernel up, and it is not a hardware problem: it
 * happens on a perfect device.
 */
export function concentration(n, map = DEFAULT_MAP, rng = Math.random, samples = 120) {
  const vals = []
  for (let s = 0; s < samples; s++) {
    const a = Array.from({ length: n }, () => rng() * TAU)
    const b = Array.from({ length: n }, () => rng() * TAU)
    vals.push(quantumKernel(a, b, map))
  }
  const mean = vals.reduce((s, v) => s + v, 0) / vals.length
  const sd = Math.sqrt(vals.reduce((s, v) => s + (v - mean) ** 2, 0) / vals.length)
  // Shots so that the standard error is a tenth of the spread of the entries.
  const shotsNeeded = sd > 0 ? Math.ceil((mean * (1 - mean)) / (sd / 10) ** 2) : Infinity
  return { n, mean, sd, shotsNeeded }
}

/* ── datasets ─────────────────────────────────────────────────────────────── */

/** A small deterministic generator, so a preset is the same on every machine. */
export function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

const clamp = (v) => Math.max(0.15, Math.min(TAU - 0.15, v))

/**
 * The Havlicek "ad hoc" set: a point is class +1 where the parity of its own
 * feature state is clearly positive and -1 where it is clearly negative, with a
 * gap either side of zero. The quantum kernel can separate it because the
 * labels were written by the same feature map. That is the honest statement of
 * this project: it is a demonstration that the machinery works, not evidence
 * that quantum kernels beat classical ones on data anyone cares about.
 */
function adHoc(perClass, map) {
  const rnd = mulberry32(123)
  const pos = [], neg = []
  let tries = 0
  while ((pos.length < perClass || neg.length < perClass) && tries < 20000) {
    tries++
    const x = [rnd() * TAU, rnd() * TAU]
    const v = parity(x, map)
    if (v > ADHOC_GAP && pos.length < perClass) pos.push({ x: x[0], y: x[1], label: 1 })
    else if (v < -ADHOC_GAP && neg.length < perClass) neg.push({ x: x[0], y: x[1], label: -1 })
  }
  return [...pos, ...neg]
}

function rings(perClass) {
  const rnd = mulberry32(7)
  const pts = []
  for (let i = 0; i < 2 * perClass; i++) {
    const a = rnd() * TAU
    const inner = i % 2 === 0
    const r = (inner ? 0.55 : 1.9) + (rnd() - 0.5) * 0.35
    pts.push({ x: clamp(Math.PI + r * Math.cos(a)), y: clamp(Math.PI + r * Math.sin(a)), label: inner ? 1 : -1 })
  }
  return pts
}

function blobs(perClass) {
  const rnd = mulberry32(99)
  const pts = []
  for (let i = 0; i < 2 * perClass; i++) {
    const left = i % 2 === 0
    pts.push({
      x: clamp((left ? Math.PI - 1.4 : Math.PI + 1.4) + (rnd() - 0.5) * 1.4),
      y: clamp(Math.PI + (rnd() - 0.5) * 3.2),
      label: left ? 1 : -1,
    })
  }
  return pts
}

export const DATASETS = {
  adhoc: { label: 'Ad hoc', build: (perClass = 11, map = DEFAULT_MAP) => adHoc(perClass, map) },
  rings: { label: 'Rings', build: (perClass = 11) => rings(perClass) },
  blobs: { label: 'Blobs', build: (perClass = 10) => blobs(perClass) },
}

/** Every k-th point is held out, so the split is stable as points are added. */
export function split(points, testFrac = 0.3) {
  const cycle = testFrac <= 0 ? Infinity : Math.max(2, Math.round(1 / testFrac))
  const train = [], test = []
  points.forEach((p, i) => ((i % cycle === cycle - 1 ? test : train).push(p)))
  return { train, test }
}

export const asVector = (p) => [p.x, p.y]
