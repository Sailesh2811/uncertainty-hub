/**
 * Quantum Kernels and the QSVM: the numerics behind the lesson of that name
 * (Classical and Quantum-Assisted Machine Learning elective).
 *
 * The feature map, the exact kernel, the classical baselines, the datasets
 * and the shot model are the quantum-kernel-svm project's own, in
 * lib/quantum/quantumKernel.js (Qiskit's ZZFeatureMap, two repetitions), so
 * the lesson and the capstone cannot disagree about a number. This module
 * adds what the lesson teaches and the project does not:
 *
 *  - the angle map, a product of RY rotations, whose kernel is a classical
 *    closed form;
 *  - a bandwidth c that scales every input before it is encoded
 *    (Shaydulin and Wild, 2022);
 *  - the two ways to estimate a kernel entry, compute-uncompute and the swap
 *    test, and the shots each needs;
 *  - a real support vector machine on a precomputed kernel, solved by SMO,
 *    so the support vectors and the margin exist (the project uses the
 *    least-squares form, which keeps every point);
 *  - Huang et al.'s geometric difference, the test for whether a quantum
 *    kernel can beat a classical one on given data;
 *  - concentration of off-diagonal kernel values as qubits are added.
 */
import {
  quantumKernel as zzKernelRaw,
  rbfKernel,
  kernelMatrix,
  alignment,
  minEigenvalue,
  sampleKernel,
  mulberry32,
  DATASETS,
  split,
  asVector,
  DEFAULT_MAP,
  TAU,
} from '../quantum/quantumKernel.js'

export { rbfKernel, kernelMatrix, alignment, minEigenvalue, mulberry32, DATASETS, split, asVector, TAU }

/* ── feature maps ─────────────────────────────────────────────────────────── */

/**
 * The angle map: RY(x_i) on qubit i, nothing else. Each qubit holds
 * cos(x_i/2)|0> + sin(x_i/2)|1>, so the overlap is a product of one-qubit
 * overlaps and k(x, y) = prod_i cos²((x_i − y_i)/2). A classical machine
 * evaluates that in n multiplications, whatever n is.
 */
export const angleKernel = (x, y) =>
  x.reduce((p, xi, i) => p * Math.cos((xi - y[i]) / 2) ** 2, 1)

/**
 * The ZZ map with bandwidth c: every coordinate is multiplied by c before it
 * is encoded. c = 1 is the map as Havlíček et al. and the project use it.
 */
export const zzKernel = (x, y, c = 1, map = DEFAULT_MAP) =>
  zzKernelRaw(x.map((v) => c * v), y.map((v) => c * v), map)

export const FEATURE_MAPS = {
  zz: { label: 'ZZ map', fn: (x, y, c = 1) => zzKernel(x, y, c) },
  angle: { label: 'Angle map', fn: (x, y) => angleKernel(x, y) },
}

/** Dimension of the feature space n qubits give: 2ⁿ complex amplitudes. */
export const featureDimension = (n) => 2 ** n

/* ── estimating one kernel entry ──────────────────────────────────────────── */

/**
 * Compute-uncompute runs U(y)† U(x) on n qubits and counts all-zero outcomes:
 * P(0...0) = k. The swap test prepares both states on 2n qubits plus an
 * ancilla and reads the ancilla: P(0) = (1 + k)/2, so k = 2P(0) − 1.
 */
export const swapP0 = (k) => (1 + k) / 2
export const qubitsFor = (n, method) => (method === 'swap' ? 2 * n + 1 : n)

/** Standard error of the estimate of k after S shots. */
export function kernelSE(k, shots, method = 'cu') {
  if (method === 'swap') return Math.sqrt(Math.max(0, 1 - k * k) / shots)
  return Math.sqrt(Math.max(0, k * (1 - k)) / shots)
}

/** Shots for a standard error eps on one entry. */
export function shotsFor(k, eps, method = 'cu') {
  const v = method === 'swap' ? 1 - k * k : k * (1 - k)
  return Math.ceil(v / (eps * eps))
}

/**
 * Circuits a kernel SVM needs: every distinct training pair (the diagonal is
 * 1 and needs no circuit), then every test point against every training
 * point. Times the shots per entry.
 */
export function gramCost(nTrain, nTest, shots) {
  const train = (nTrain * (nTrain - 1)) / 2
  const test = nTest * nTrain
  return { train, test, circuits: train + test, shots: (train + test) * shots }
}

/** A kernel matrix with every off-diagonal entry estimated from shots. */
export function sampledMatrix(K, shots, seed = 1) {
  const rng = mulberry32(seed)
  const n = K.length
  const S = K.map((row) => [...row])
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const v = sampleKernel(K[i][j], shots, rng)
      S[i][j] = v
      S[j][i] = v
    }
  }
  return S
}

/* ── the support vector machine ───────────────────────────────────────────── */

/**
 * A soft-margin SVM on a precomputed kernel, solved by sequential minimal
 * optimisation (Platt 1998), deterministically: the outer loop visits points
 * in order and the partner is the one with the largest |E_i − E_j|.
 *
 * The dual problem is: maximise Σ α_i − ½ Σ α_i α_j y_i y_j K_ij subject to
 * 0 ≤ α_i ≤ C and Σ α_i y_i = 0. The points with α_i > 0 are the support
 * vectors, and only they enter the decision function
 * f(x) = Σ α_i y_i k(x_i, x) + b.
 */
export function trainSVM(K, y, { C = 10, tol = 1e-4, maxIter = 4000 } = {}) {
  const n = y.length
  const a = new Array(n).fill(0)
  let b = 0
  const f = (i) => {
    let s = b
    for (let j = 0; j < n; j++) if (a[j] !== 0) s += a[j] * y[j] * K[j][i]
    return s
  }
  const takeStep = (i, j) => {
    if (i === j) return false
    const Ei = f(i) - y[i]
    const Ej = f(j) - y[j]
    const ai = a[i], aj = a[j]
    let L, H
    if (y[i] !== y[j]) { L = Math.max(0, aj - ai); H = Math.min(C, C + aj - ai) } else { L = Math.max(0, ai + aj - C); H = Math.min(C, ai + aj) }
    if (H - L < 1e-12) return false
    const eta = K[i][i] + K[j][j] - 2 * K[i][j]
    if (eta <= 1e-12) return false
    let ajNew = aj + (y[j] * (Ei - Ej)) / eta
    ajNew = Math.min(H, Math.max(L, ajNew))
    if (Math.abs(ajNew - aj) < 1e-10) return false
    const aiNew = ai + y[i] * y[j] * (aj - ajNew)
    const b1 = b - Ei - y[i] * (aiNew - ai) * K[i][i] - y[j] * (ajNew - aj) * K[i][j]
    const b2 = b - Ej - y[i] * (aiNew - ai) * K[i][j] - y[j] * (ajNew - aj) * K[j][j]
    if (aiNew > 1e-10 && aiNew < C - 1e-10) b = b1
    else if (ajNew > 1e-10 && ajNew < C - 1e-10) b = b2
    else b = (b1 + b2) / 2
    a[i] = aiNew
    a[j] = ajNew
    return true
  }
  let iter = 0
  let changedAny = true
  while (changedAny && iter < maxIter) {
    changedAny = false
    iter++
    for (let i = 0; i < n; i++) {
      const Ei = f(i) - y[i]
      const r = Ei * y[i]
      if ((r < -tol && a[i] < C) || (r > tol && a[i] > 0)) {
        let best = -1, gap = -1
        for (let j = 0; j < n; j++) {
          if (j === i) continue
          const d = Math.abs(Ei - (f(j) - y[j]))
          if (d > gap) { gap = d; best = j }
        }
        let moved = best >= 0 && takeStep(i, best)
        for (let j = 0; !moved && j < n; j++) moved = takeStep(i, j)
        if (moved) changedAny = true
      }
    }
  }
  const alpha = a.map((v) => (v < 1e-8 ? 0 : v))
  const support = alpha.map((v, i) => (v > 0 ? i : -1)).filter((i) => i >= 0)
  return { alpha, b, support, iterations: iter }
}

/** Decision values for test rows Kte[t][i] = k(x_t, x_i). */
export const svmDecide = (Kte, model, y) =>
  Kte.map((row) => row.reduce((s, v, i) => s + model.alpha[i] * y[i] * v, model.b))

export function accuracyOf(values, labels) {
  let ok = 0
  for (let i = 0; i < labels.length; i++) if (Math.sign(values[i] || 1) === labels[i]) ok++
  return labels.length ? ok / labels.length : null
}

/** The dual objective, which SMO raises at every step: a check of the solver. */
export function dualObjective(K, y, alpha) {
  let s = 0
  let q = 0
  for (let i = 0; i < y.length; i++) {
    s += alpha[i]
    for (let j = 0; j < y.length; j++) q += alpha[i] * alpha[j] * y[i] * y[j] * K[i][j]
  }
  return s - q / 2
}

/* ── one dataset, two kernels, side by side ───────────────────────────────── */

export const RBF_GAMMA = 0.5
export const SVM_C = 10

/**
 * Train the QSVM and an RBF SVM on the same split and report both. The
 * quantum kernel's map and bandwidth are options, so the lab and the chapter
 * share one function.
 */
export function compareOn(datasetKey, { map = 'zz', c = 1, gamma = RBF_GAMMA, C = SVM_C, shots = 0, seed = 1 } = {}) {
  const pts = DATASETS[datasetKey].build()
  const { train, test } = split(pts)
  const Xtr = train.map(asVector)
  const Xte = test.map(asVector)
  const ytr = train.map((p) => p.label)
  const yte = test.map((p) => p.label)
  const qk = (x, y) => FEATURE_MAPS[map].fn(x, y, c)
  const rk = (x, y) => rbfKernel(x, y, gamma)
  let KqTr = kernelMatrix(Xtr, Xtr, qk)
  const KqTe = kernelMatrix(Xte, Xtr, qk)
  const exactKq = KqTr
  if (shots > 0) KqTr = sampledMatrix(KqTr, shots, seed)
  const KcTr = kernelMatrix(Xtr, Xtr, rk)
  const KcTe = kernelMatrix(Xte, Xtr, rk)
  const mq = trainSVM(KqTr, ytr, { C })
  const mc = trainSVM(KcTr, ytr, { C })
  return {
    nTrain: Xtr.length,
    nTest: Xte.length,
    quantum: {
      testAcc: accuracyOf(svmDecide(KqTe, mq, ytr), yte),
      trainAcc: accuracyOf(svmDecide(KqTr, mq, ytr), ytr),
      support: mq.support.length,
      alignment: alignment(exactKq, ytr),
      minEig: minEigenvalue(KqTr),
    },
    classical: {
      testAcc: accuracyOf(svmDecide(KcTe, mc, ytr), yte),
      trainAcc: accuracyOf(svmDecide(KcTr, mc, ytr), ytr),
      support: mc.support.length,
      alignment: alignment(KcTr, ytr),
    },
    Kq: KqTr,
    Kc: KcTr,
    ytr,
  }
}

/**
 * One trained model, for drawing: the split, the kernel function and the SVM.
 * kernel 'quantum' uses the chosen map and bandwidth; 'rbf' the baseline.
 */
export function fitOn(datasetKey, { kernel = 'quantum', map = 'zz', c = 1, gamma = RBF_GAMMA, C = SVM_C } = {}) {
  const { train, test } = split(DATASETS[datasetKey].build())
  const Xtr = train.map(asVector)
  const Xte = test.map(asVector)
  const ytr = train.map((p) => p.label)
  const yte = test.map((p) => p.label)
  const kfn = kernel === 'rbf' ? (a, b) => rbfKernel(a, b, gamma) : (a, b) => FEATURE_MAPS[map].fn(a, b, c)
  const model = trainSVM(kernelMatrix(Xtr, Xtr, kfn), ytr, { C })
  return { Xtr, Xte, ytr, yte, kfn, model }
}

/** f(x) = Σ α_i y_i k(x_i, x) + b, summed over the support vectors only. */
export function decisionAt(fit, x) {
  let s = fit.model.b
  for (const i of fit.model.support) s += fit.model.alpha[i] * fit.ytr[i] * fit.kfn(fit.Xtr[i], x)
  return s
}

/* ── the geometric difference (Huang et al. 2021) ─────────────────────────── */

/** Eigenvalues and eigenvectors of a real symmetric matrix, by Jacobi rotations. */
export function symEigen(M) {
  const n = M.length
  const A = M.map((row) => [...row])
  const V = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)))
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] ** 2
    if (off < 1e-22) break
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-15) continue
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q])
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1))
        const cs = 1 / Math.sqrt(t * t + 1)
        const sn = t * cs
        for (let k = 0; k < n; k++) {
          const akp = A[k][p], akq = A[k][q]
          A[k][p] = cs * akp - sn * akq
          A[k][q] = sn * akp + cs * akq
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p][k], aqk = A[q][k]
          A[p][k] = cs * apk - sn * aqk
          A[q][k] = sn * apk + cs * aqk
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k][p], vkq = V[k][q]
          V[k][p] = cs * vkp - sn * vkq
          V[k][q] = sn * vkp + cs * vkq
        }
      }
    }
  }
  return { values: A.map((row, i) => row[i]), vectors: V }
}

/** f(M) = V f(Λ) Vᵀ for a symmetric M. */
export function matrixFunction(M, fn) {
  const { values, vectors: V } = symEigen(M)
  const n = M.length
  const out = Array.from({ length: n }, () => new Array(n).fill(0))
  for (let k = 0; k < n; k++) {
    const fk = fn(values[k])
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) out[i][j] += V[i][k] * fk * V[j][k]
  }
  return out
}

const matMul = (A, B) => A.map((row) => B[0].map((_, j) => row.reduce((s, v, k) => s + v * B[k][j], 0)))

/**
 * g(K_C ‖ K_Q) = sqrt(‖ √K_Q (K_C + λI)⁻¹ √K_Q ‖), the spectral norm.
 *
 * Huang et al. show that a classical learner using K_C does at most about g
 * times worse than the quantum one on any labels, so a small g (near 1) means
 * the quantum kernel cannot pull ahead on this data, whatever the labels. A
 * large g is necessary for an advantage, not sufficient: the labels still
 * have to follow the quantum geometry. Both kernels here have trace equal to
 * N already (every diagonal entry is 1), which is the normalisation the paper
 * uses. λ regularises the inverse, as in the paper; the value of g depends on
 * it, so the lesson fixes λ = 0.01 and compares kernels at that one value.
 */
export function geometricDifference(Kq, Kc, lambda = 0.01) {
  const sq = matrixFunction(Kq, (v) => Math.sqrt(Math.max(0, v)))
  const inv = matrixFunction(Kc.map((row, i) => row.map((v, j) => (i === j ? v + lambda : v))), (v) => 1 / v)
  const M = matMul(matMul(sq, inv), sq)
  const top = Math.max(...symEigen(M).values)
  return Math.sqrt(Math.max(0, top))
}

/* ── concentration ────────────────────────────────────────────────────────── */

/**
 * For Haar-random n-qubit states the overlap |⟨a|b⟩|² has mean 2⁻ⁿ and
 * variance (2ⁿ − 1)/(4ⁿ (2ⁿ + 1)), close to 4⁻ⁿ. A feature map that spreads
 * data as widely as random states inherits that: off-diagonal kernel values
 * crowd onto 2⁻ⁿ and their spread shrinks exponentially.
 */
export const haarMean = (n) => 2 ** -n
export const haarVariance = (n) => (2 ** n - 1) / (4 ** n * (2 ** n + 1))

/**
 * Mean and spread of the ZZ kernel between pairs of random inputs drawn
 * uniformly from [0, 2π)ⁿ, at bandwidth c, seeded. shotsToResolve is the
 * compute-uncompute shot count whose standard error is a tenth of that
 * spread, so two typical entries can be told apart.
 */
export function concentrationAt(n, { c = 1, samples = 80, seed = 11 } = {}) {
  const rng = mulberry32(seed + 97 * n)
  const vals = []
  for (let s = 0; s < samples; s++) {
    const a = Array.from({ length: n }, () => rng() * TAU)
    const b = Array.from({ length: n }, () => rng() * TAU)
    vals.push(zzKernel(a, b, c))
  }
  const mean = vals.reduce((s, v) => s + v, 0) / vals.length
  const variance = vals.reduce((s, v) => s + (v - mean) ** 2, 0) / vals.length
  const sd = Math.sqrt(variance)
  const shotsToResolve = sd > 0 ? Math.ceil((mean * (1 - mean)) / (sd / 10) ** 2) : Infinity
  return { n, c, mean, variance, sd, shotsToResolve }
}

export const CONC_QUBITS = [2, 3, 4, 5, 6, 7, 8]
/** Bandwidths the concentration figure compares, over 2 to 8 qubits. */
export const BANDWIDTHS = [1, 0.1, 0.02]
/** Bandwidths the lab offers for training on the two-qubit datasets. */
export const TRAIN_BANDWIDTHS = [1, 0.5, 0.2, 0.1]

const concCache = new Map()
/** The table the concentration figure and lab draw, computed once. */
export function concentrationTable(c = 1) {
  if (!concCache.has(c)) concCache.set(c, CONC_QUBITS.map((n) => concentrationAt(n, { c })))
  return concCache.get(c)
}
