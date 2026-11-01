/**
 * Statistical Learning Basics: the teaching module behind the first lesson of
 * the Classical and Quantum-Assisted Machine Learning elective.
 *
 * Small, seeded and written out in full on purpose: there is no scikit-learn
 * in the browser, and a learner should be able to read every line that draws
 * a boundary. Every number the chapter, its figures, the lab and the quiz
 * quote comes from here, and StatisticalLearningChapter.test.jsx and
 * LearningBasicsLab.test.jsx pin them.
 *
 * Conventions: a point is [x1, x2]; a class label is 0 or 1 (the SVM works
 * internally with −1 and +1); every random draw goes through seededRng from
 * lib/quantum/densityMatrix.js, so the same seed always gives the same data.
 */
import { seededRng } from '../quantum/densityMatrix.js'
import { gaussian } from '../toolkit/statisticsNoise.js'

export { seededRng }

const sum = (xs) => xs.reduce((s, x) => s + x, 0)
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)

// ── losses and metrics ──────────────────────────────────────────────────────

/** Mean squared error of predictions against targets. */
export function mse(pred, ys) {
  return sum(pred.map((p, i) => (p - ys[i]) ** 2)) / ys.length
}

/** Fraction of predicted labels equal to the true labels. */
export function accuracy(pred, ys) {
  return pred.filter((p, i) => p === ys[i]).length / ys.length
}

/** Confusion counts, with class 1 as the positive class. */
export function confusion(pred, ys) {
  let tp = 0; let fp = 0; let tn = 0; let fn = 0
  pred.forEach((p, i) => {
    if (p === 1 && ys[i] === 1) tp += 1
    else if (p === 1) fp += 1
    else if (ys[i] === 1) fn += 1
    else tn += 1
  })
  return { tp, fp, tn, fn }
}

/** Accuracy, precision and recall from confusion counts. */
export function scores({ tp, fp, tn, fn }) {
  const n = tp + fp + tn + fn
  return {
    accuracy: (tp + tn) / n,
    precision: tp + fp ? tp / (tp + fp) : 0,
    recall: tp + fn ? tp / (tp + fn) : 0,
  }
}

// ── datasets ────────────────────────────────────────────────────────────────

/** Where each dataset lives, for plots: [x1min, x1max, x2min, x2max]. */
export const BOUNDS = {
  blobs: [-3, 3, -3, 3],
  moons: [-1.5, 2.5, -1.25, 1.75],
  circles: [-1.5, 1.5, -1.5, 1.5],
  xor: [-1.25, 1.25, -1.25, 1.25],
}

export const DATASETS = [
  { key: 'blobs', label: 'Blobs' },
  { key: 'moons', label: 'Moons' },
  { key: 'circles', label: 'Circles' },
  { key: 'xor', label: 'XOR' },
]

/**
 * A two-class dataset of `n` points per class. Blobs: Gaussians of spread
 * 0.7 around (−1, −1) and (1, 1). Moons: two interleaved half circles.
 * Circles: radius 0.5 inside radius 1. XOR: uniform in the square, labelled
 * by the sign of x1·x2. Training and test sets use different seeds, so a
 * test set is fresh data from the same source.
 */
export function makeDataset(kind, { n = 40, seed = 1 } = {}) {
  const rng = seededRng(seed)
  const X = []
  const y = []
  for (let c = 0; c < 2; c += 1) {
    for (let i = 0; i < n; i += 1) {
      let p
      if (kind === 'blobs') {
        const m = c ? 1 : -1
        p = [m + 0.7 * gaussian(rng), m + 0.7 * gaussian(rng)]
      } else if (kind === 'moons') {
        const t = Math.PI * rng()
        const base = c ? [1 - Math.cos(t), 0.5 - Math.sin(t)] : [Math.cos(t), Math.sin(t)]
        p = [base[0] + 0.12 * gaussian(rng), base[1] + 0.12 * gaussian(rng)]
      } else if (kind === 'circles') {
        const t = 2 * Math.PI * rng()
        const r = (c ? 0.5 : 1) + 0.08 * gaussian(rng)
        p = [r * Math.cos(t), r * Math.sin(t)]
      } else if (kind === 'xor') {
        // Draw until the point falls in a quadrant of this class.
        do { p = [2 * rng() - 1, 2 * rng() - 1] } while ((p[0] * p[1] > 0 ? 1 : 0) !== c)
      } else {
        throw new Error(`unknown dataset ${kind}`)
      }
      X.push(p)
      y.push(c)
    }
  }
  return { X, y }
}

/** The training and test sets the figures and the lab use. */
export const TRAIN_SEED = 7
export const TEST_SEED = 1007
export const splitSets = (kind, n = 40) => ({
  train: makeDataset(kind, { n, seed: TRAIN_SEED }),
  test: makeDataset(kind, { n, seed: TEST_SEED }),
})

// ── linear regression ───────────────────────────────────────────────────────

/** The four points of the worked examples in parts 01 and 02. */
export const TOY = { xs: [0, 1, 2, 3], ys: [1, 2, 2, 4] }

/** The least-squares line y = a + b x, in closed form. */
export function fitLine(xs, ys) {
  const n = xs.length
  const mx = sum(xs) / n
  const my = sum(ys) / n
  const sxy = sum(xs.map((x, i) => (x - mx) * (ys[i] - my)))
  const sxx = sum(xs.map((x) => (x - mx) ** 2))
  const b = sxy / sxx
  return { a: my - b * mx, b }
}

/** Mean squared error of the line y = a + b x on the data. */
export const lineLoss = (a, b, xs, ys) => mse(xs.map((x) => a + b * x), ys)

/**
 * Gradient descent on the line, from a = b = 0, with step size `lr`.
 * Returns the path: one {a, b, loss} per step, step 0 first.
 */
export function lineDescent(xs, ys, { lr = 0.1, steps = 100 } = {}) {
  const n = xs.length
  let a = 0
  let b = 0
  const out = [{ a, b, loss: lineLoss(a, b, xs, ys) }]
  for (let k = 0; k < steps; k += 1) {
    let ga = 0
    let gb = 0
    for (let i = 0; i < n; i += 1) {
      const r = a + b * xs[i] - ys[i]
      ga += (2 / n) * r
      gb += (2 / n) * r * xs[i]
    }
    a -= lr * ga
    b -= lr * gb
    out.push({ a, b, loss: lineLoss(a, b, xs, ys) })
  }
  return out
}

/** The first step at which the loss is within `rel` of `target`, or −1. */
export function stepsToReach(path, target, rel = 0.01) {
  return path.findIndex((p) => Math.abs(p.loss - target) <= rel * target)
}

// ── polynomial regression and ridge ─────────────────────────────────────────

/** The curve behind the regression data: sin(πx) on [−1, 1]. */
export const truth = (x) => Math.sin(Math.PI * x)

/**
 * Regression data: `n` points evenly spaced on [−1, 1] (or offset half a
 * step, for validation), each truth(x) plus Gaussian noise of spread 0.25.
 */
export function regressionData({ n = 10, seed = 3, offset = false } = {}) {
  const rng = seededRng(seed)
  const xs = []
  const ys = []
  for (let i = 0; i < n; i += 1) {
    const x = offset ? -1 + (2 * (i + 0.5)) / n : -1 + (2 * i) / (n - 1)
    xs.push(x)
    ys.push(truth(x) + 0.25 * gaussian(rng))
  }
  return { xs, ys }
}

export const REG_TRAIN = regressionData({ n: 10, seed: 3 })
export const REG_VALID = regressionData({ n: 40, seed: 103, offset: true })

/** Solve A w = r by Gaussian elimination with partial pivoting. */
export function solve(A, r) {
  const n = r.length
  const M = A.map((row, i) => [...row, r[i]])
  for (let c = 0; c < n; c += 1) {
    let p = c
    for (let i = c + 1; i < n; i += 1) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i
    ;[M[c], M[p]] = [M[p], M[c]]
    for (let i = c + 1; i < n; i += 1) {
      const f = M[i][c] / M[c][c]
      for (let j = c; j <= n; j += 1) M[i][j] -= f * M[c][j]
    }
  }
  const w = new Array(n).fill(0)
  for (let i = n - 1; i >= 0; i -= 1) {
    let s = M[i][n]
    for (let j = i + 1; j < n; j += 1) s -= M[i][j] * w[j]
    w[i] = s / M[i][i]
  }
  return w
}

const powers = (x, d) => Array.from({ length: d + 1 }, (_, k) => x ** k)

/**
 * Ridge regression with a polynomial of degree `degree`: minimise
 * Σ (y − p(x))² + λ Σ w_k² over k ≥ 1 (the constant is not penalised).
 * λ = 0 is ordinary least squares. Returns the coefficients, constant first.
 */
export function fitPolynomial(xs, ys, degree, lambda = 0) {
  const d = degree + 1
  const A = Array.from({ length: d }, () => new Array(d).fill(0))
  const r = new Array(d).fill(0)
  xs.forEach((x, i) => {
    const f = powers(x, degree)
    for (let j = 0; j < d; j += 1) {
      r[j] += f[j] * ys[i]
      for (let k = 0; k < d; k += 1) A[j][k] += f[j] * f[k]
    }
  })
  for (let j = 1; j < d; j += 1) A[j][j] += lambda
  return solve(A, r)
}

export const polyValue = (w, x) => w.reduce((s, c, k) => s + c * x ** k, 0)

/** Training and validation MSE of a degree-`degree` ridge fit. */
export function polyErrors(degree, lambda = 0, train = REG_TRAIN, valid = REG_VALID) {
  const w = fitPolynomial(train.xs, train.ys, degree, lambda)
  return {
    w,
    train: mse(train.xs.map((x) => polyValue(w, x)), train.ys),
    valid: mse(valid.xs.map((x) => polyValue(w, x)), valid.ys),
  }
}

// ── logistic regression ─────────────────────────────────────────────────────

export const sigmoid = (z) => 1 / (1 + Math.exp(-z))

/** Cross-entropy of one prediction p for label y (natural log). */
export const crossEntropy = (p, y) => -(y ? Math.log(p) : Math.log(1 - p))

/** Mean cross-entropy of weights [b, w1, w2] on the data. */
export function logisticLoss(w, X, y) {
  return sum(X.map((p, i) => {
    const q = sigmoid(w[0] + w[1] * p[0] + w[2] * p[1])
    return crossEntropy(Math.min(Math.max(q, 1e-12), 1 - 1e-12), y[i])
  })) / X.length
}

/**
 * Logistic regression on [1, x1, x2] by full-batch gradient descent on the
 * mean cross-entropy, from zero weights. Returns weights [b, w1, w2] and
 * `losses`, where losses[e] is the loss after e epochs (losses[0] = ln 2).
 */
export function trainLogistic(X, y, { lr = 0.5, epochs = 300 } = {}) {
  let w = [0, 0, 0]
  const losses = [logisticLoss(w, X, y)]
  const n = X.length
  for (let e = 0; e < epochs; e += 1) {
    const g = [0, 0, 0]
    for (let i = 0; i < n; i += 1) {
      const f = [1, X[i][0], X[i][1]]
      const p = sigmoid(dot(w, f))
      for (let j = 0; j < 3; j += 1) g[j] += ((p - y[i]) * f[j]) / n
    }
    w = w.map((v, j) => v - lr * g[j])
    losses.push(logisticLoss(w, X, y))
  }
  return { w, losses }
}

export const logisticProb = (w, p) => sigmoid(w[0] + w[1] * p[0] + w[2] * p[1])
export const logisticPredict = (w, X, threshold = 0.5) => X.map((p) => (logisticProb(w, p) >= threshold ? 1 : 0))

// ── k-fold cross-validation ─────────────────────────────────────────────────

/** Split indices 0..n−1 into k folds of consecutive indices. */
export function kFolds(n, k) {
  const folds = []
  for (let f = 0; f < k; f += 1) {
    const lo = Math.round((f * n) / k)
    const hi = Math.round(((f + 1) * n) / k)
    folds.push(Array.from({ length: hi - lo }, (_, i) => lo + i))
  }
  return folds
}

/**
 * k-fold cross-validated MSE of a degree-`degree` ridge fit on the data:
 * fit on k − 1 folds, score on the held-out fold, average the k scores.
 */
export function crossValidatePoly(data, degree, lambda = 0, k = 4) {
  // Interleave so each fold spans the whole range of x.
  const order = data.xs.map((_, i) => i).sort((a, b) => (a % k) - (b % k) || a - b)
  const folds = kFolds(order.length, k).map((f) => f.map((i) => order[i]))
  const errs = folds.map((held) => {
    const keep = order.filter((i) => !held.includes(i))
    const w = fitPolynomial(keep.map((i) => data.xs[i]), keep.map((i) => data.ys[i]), degree, lambda)
    return mse(held.map((i) => polyValue(w, data.xs[i])), held.map((i) => data.ys[i]))
  })
  return sum(errs) / k
}

// ── k-means ─────────────────────────────────────────────────────────────────

const dist2 = (a, b) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0)

/**
 * Lloyd's algorithm. `init` gives the starting centres; without it, k
 * distinct data points are drawn with the seed. Each point is any-dimensional
 * array. Returns every iteration's centres and assignments, and the final
 * inertia (the sum of squared distances to the assigned centre).
 */
export function kmeans(points, k, { seed = 1, init = null, maxIter = 50 } = {}) {
  let centres
  if (init) centres = init.map((c) => [...c])
  else {
    const rng = seededRng(seed)
    const idx = points.map((_, i) => i)
    for (let i = idx.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1))
      ;[idx[i], idx[j]] = [idx[j], idx[i]]
    }
    centres = idx.slice(0, k).map((i) => [...points[i]])
  }
  const history = []
  let assign = null
  for (let it = 0; it < maxIter; it += 1) {
    const next = points.map((p) => {
      let best = 0
      for (let c = 1; c < k; c += 1) if (dist2(p, centres[c]) < dist2(p, centres[best])) best = c
      return best
    })
    history.push({ centres: centres.map((c) => [...c]), assign: next })
    if (assign && next.every((a, i) => a === assign[i])) break
    assign = next
    centres = centres.map((c, ci) => {
      const mine = points.filter((_, i) => assign[i] === ci)
      if (!mine.length) return c
      return c.map((_, d) => sum(mine.map((p) => p[d])) / mine.length)
    })
  }
  const last = history[history.length - 1]
  const inertia = sum(points.map((p, i) => dist2(p, last.centres[last.assign[i]])))
  return { centres: last.centres, assign: last.assign, history, inertia, iterations: history.length }
}

/** For two clusters: the share of points whose cluster matches their label, under the better of the two namings. */
export function clusterPurity(assign, y) {
  const same = assign.filter((a, i) => a === y[i]).length
  return Math.max(same, assign.length - same) / assign.length
}

// ── support vector machines ─────────────────────────────────────────────────

export const KERNELS = {
  linear: () => (a, b) => dot(a, b),
  rbf: (gamma = 2) => (a, b) => Math.exp(-gamma * dist2(a, b)),
  poly: (degree = 2) => (a, b) => (1 + dot(a, b)) ** degree,
}

/**
 * A soft-margin SVM by the simplified SMO algorithm (Platt 1998, in the
 * short form used in Stanford's CS229 notes). Labels 0/1 are mapped to
 * −1/+1. `kernel` is a function k(a, b). The second index of each pair is
 * drawn with the seed, so a run is repeatable. The tolerance and the 200
 * quiet passes are tight on purpose: the textbook defaults (1e-3, 10 passes)
 * stopped short on these datasets, leaving a free support vector 0.23 off
 * its margin and the wrong support vectors; the test checks the KKT
 * conditions to 0.02.
 */
export function trainSVM(X, y01, { kernel = KERNELS.linear(), C = 1, tol = 1e-5, maxPasses = 200, seed = 1, maxIter = 1e6 } = {}) {
  const n = X.length
  const y = y01.map((v) => (v ? 1 : -1))
  const K = X.map((a) => X.map((b) => kernel(a, b)))
  const alpha = new Array(n).fill(0)
  let b = 0
  const rng = seededRng(seed)
  const f = (i) => {
    let s = b
    for (let j = 0; j < n; j += 1) if (alpha[j]) s += alpha[j] * y[j] * K[j][i]
    return s
  }
  let passes = 0
  let iter = 0
  while (passes < maxPasses && iter < maxIter) {
    let changed = 0
    for (let i = 0; i < n; i += 1) {
      iter += 1
      const Ei = f(i) - y[i]
      if ((y[i] * Ei < -tol && alpha[i] < C) || (y[i] * Ei > tol && alpha[i] > 0)) {
        let j = Math.floor(rng() * (n - 1))
        if (j >= i) j += 1
        const Ej = f(j) - y[j]
        const ai = alpha[i]
        const aj = alpha[j]
        const L = y[i] !== y[j] ? Math.max(0, aj - ai) : Math.max(0, ai + aj - C)
        const H = y[i] !== y[j] ? Math.min(C, C + aj - ai) : Math.min(C, ai + aj)
        if (L === H) continue
        const eta = 2 * K[i][j] - K[i][i] - K[j][j]
        if (eta >= 0) continue
        let ajNew = aj - (y[j] * (Ei - Ej)) / eta
        ajNew = Math.min(H, Math.max(L, ajNew))
        if (Math.abs(ajNew - aj) < 1e-5) continue
        const aiNew = ai + y[i] * y[j] * (aj - ajNew)
        const b1 = b - Ei - y[i] * (aiNew - ai) * K[i][i] - y[j] * (ajNew - aj) * K[i][j]
        const b2 = b - Ej - y[i] * (aiNew - ai) * K[i][j] - y[j] * (ajNew - aj) * K[j][j]
        alpha[i] = aiNew
        alpha[j] = ajNew
        b = aiNew > 0 && aiNew < C ? b1 : ajNew > 0 && ajNew < C ? b2 : (b1 + b2) / 2
        changed += 1
      }
    }
    passes = changed ? 0 : passes + 1
  }
  const support = alpha.map((a, i) => (a > 1e-6 ? i : -1)).filter((i) => i >= 0)
  const terms = support.map((i) => ({ a: alpha[i] * y[i], x: X[i] }))
  const score = (p) => terms.reduce((s, t) => s + t.a * kernel(t.x, p), b)
  return { alpha, b, support, score, predict: (P) => P.map((p) => (score(p) >= 0 ? 1 : 0)) }
}

/** For a linear SVM: the weight vector w = Σ αᵢ yᵢ xᵢ and the margin width 2/|w|. */
export function linearMargin(model, X, y01) {
  const w = [0, 0]
  model.alpha.forEach((a, i) => {
    const s = y01[i] ? 1 : -1
    w[0] += a * s * X[i][0]
    w[1] += a * s * X[i][1]
  })
  return { w, width: 2 / Math.hypot(w[0], w[1]) }
}

/** Hinge loss for a label ±1 and a score: max(0, 1 − y·score). */
export const hinge = (ySign, score) => Math.max(0, 1 - ySign * score)

/** The quadratic feature map φ(x) = (x1², √2 x1 x2, x2²) of the kernel (x·z)². */
export const quadFeatures = ([a, b]) => [a * a, Math.SQRT2 * a * b, b * b]

// ── one place to run every model on a dataset, for the figures and the lab ──

export const MODELS = [
  { key: 'logistic', label: 'Logistic' },
  { key: 'linear', label: 'Linear SVM' },
  { key: 'rbf', label: 'RBF SVM' },
  { key: 'kmeans', label: 'k-means' },
]

/**
 * Fit `model` on the training set of `kind` and score it on the test set.
 * Returns a predict(P) function for drawing, train and test accuracy, and the
 * support vector count (SVMs) or cluster centres (k-means). k-means ignores
 * the labels while fitting; its accuracy is the purity of its two clusters.
 */
export function runModel(kind, model, { n = 40 } = {}) {
  const { train, test } = splitSets(kind, n)
  if (model === 'logistic') {
    const { w } = trainLogistic(train.X, train.y)
    const predict = (P) => logisticPredict(w, P)
    return { predict, w, trainAcc: accuracy(predict(train.X), train.y), testAcc: accuracy(predict(test.X), test.y), train, test }
  }
  if (model === 'linear' || model === 'rbf') {
    const kernel = model === 'linear' ? KERNELS.linear() : KERNELS.rbf(2)
    const m = trainSVM(train.X, train.y, { kernel, C: 1, seed: 1 })
    return {
      predict: m.predict, model: m, supportCount: m.support.length, support: m.support,
      trainAcc: accuracy(m.predict(train.X), train.y), testAcc: accuracy(m.predict(test.X), test.y), train, test,
    }
  }
  if (model === 'kmeans') {
    const km = kmeans(train.X, 2, { seed: 1 })
    const flip = km.assign.filter((a, i) => a === train.y[i]).length < train.X.length / 2
    const label = (p) => {
      const c = dist2(p, km.centres[0]) <= dist2(p, km.centres[1]) ? 0 : 1
      return flip ? 1 - c : c
    }
    const predict = (P) => P.map(label)
    return {
      predict, centres: km.centres, iterations: km.iterations,
      trainAcc: clusterPurity(km.assign, train.y), testAcc: accuracy(predict(test.X), test.y), train, test,
    }
  }
  throw new Error(`unknown model ${model}`)
}

/** Predicted labels on a g × g grid over `bounds`, row 0 at the top. */
export function decisionGrid(predict, bounds, g = 24) {
  const [x0, x1, y0, y1] = bounds
  const P = []
  for (let r = 0; r < g; r += 1) {
    for (let c = 0; c < g; c += 1) {
      P.push([x0 + ((c + 0.5) * (x1 - x0)) / g, y1 - ((r + 0.5) * (y1 - y0)) / g])
    }
  }
  const labels = predict(P)
  return Array.from({ length: g }, (_, r) => labels.slice(r * g, (r + 1) * g))
}

const RUN_CACHE = new Map()

/** runModel, remembered: the figures and the lab redraw often, the data never change. */
export function cachedRun(kind, model) {
  const key = `${kind}|${model}`
  if (!RUN_CACHE.has(key)) RUN_CACHE.set(key, runModel(kind, model))
  return RUN_CACHE.get(key)
}
