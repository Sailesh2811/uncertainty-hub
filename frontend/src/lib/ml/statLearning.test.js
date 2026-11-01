import { describe, it, expect } from 'vitest'
import {
  mse, accuracy, confusion, scores, makeDataset, splitSets, BOUNDS, TOY, fitLine, lineLoss, lineDescent, stepsToReach,
  regressionData, REG_TRAIN, solve, fitPolynomial, polyValue, polyErrors, sigmoid, crossEntropy, trainLogistic,
  logisticLoss, logisticPredict, kFolds, crossValidatePoly, kmeans, clusterPurity, KERNELS, trainSVM, linearMargin,
  hinge, quadFeatures, runModel, cachedRun, decisionGrid,
} from './statLearning.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('statLearning', () => {
  it('scores predictions', () => {
    close(mse([1, 2, 3, 4], [1, 2, 2, 4]), 0.25)
    expect(accuracy([1, 0, 1, 1], [1, 0, 0, 1])).toBe(0.75)
    expect(confusion([1, 1, 0, 0, 1], [1, 0, 1, 0, 1])).toEqual({ tp: 2, fp: 1, tn: 1, fn: 1 })
    const s = scores({ tp: 40, fp: 5, tn: 45, fn: 10 })
    close(s.accuracy, 0.85)
    close(s.precision, 40 / 45)
    close(s.recall, 0.8)
  })

  it('makes repeatable datasets of the right shape inside their bounds', () => {
    for (const kind of ['blobs', 'moons', 'circles', 'xor']) {
      const a = makeDataset(kind, { n: 30, seed: 5 })
      expect(makeDataset(kind, { n: 30, seed: 5 })).toEqual(a)
      expect(a.X).toHaveLength(60)
      expect(a.y.filter((v) => v === 1)).toHaveLength(30)
      const [x0, x1, y0, y1] = BOUNDS[kind]
      const inside = a.X.filter(([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1).length
      expect(inside / a.X.length).toBeGreaterThan(0.95)
      expect(makeDataset(kind, { n: 30, seed: 6 })).not.toEqual(a)
    }
    const xor = makeDataset('xor', { n: 50 })
    xor.X.forEach(([a, b], i) => expect(a * b > 0 ? 1 : 0).toBe(xor.y[i]))
    const { train, test } = splitSets('blobs')
    expect(train).not.toEqual(test)
  })

  it('fits the least-squares line in closed form and by descent', () => {
    const L = fitLine(TOY.xs, TOY.ys)
    close(L.a, 0.9)
    close(L.b, 0.9)
    close(lineLoss(L.a, L.b, TOY.xs, TOY.ys), 0.175)
    for (const [da, db] of [[0.01, 0], [-0.01, 0], [0, 0.01], [0, -0.01]]) {
      expect(lineLoss(L.a + da, L.b + db, TOY.xs, TOY.ys)).toBeGreaterThan(0.175)
    }
    const p = lineDescent(TOY.xs, TOY.ys, { lr: 0.1, steps: 400 })
    close(p[400].a, 0.9, 6)
    close(p[400].b, 0.9, 6)
    close(p[1].a, 0.45)
    close(p[1].b, 0.9)
    expect(stepsToReach(p, 0.175)).toBe(29)
  })

  it('diverges above 2 over the largest curvature, 2/8.405 = 0.238', () => {
    // The MSE Hessian for a line is (2/n)[[n, Σx], [Σx, Σx²]] = [[2, 3], [3, 7]].
    const tr = 9
    const det = 5
    const top = (tr + Math.sqrt(tr * tr - 4 * det)) / 2
    expect(top.toFixed(3)).toBe('8.405')
    expect((2 / top).toFixed(3)).toBe('0.238')
    expect(lineDescent(TOY.xs, TOY.ys, { lr: 0.23, steps: 300 })[300].loss).toBeLessThan(0.1751)
    expect(lineDescent(TOY.xs, TOY.ys, { lr: 0.245, steps: 300 })[300].loss).toBeGreaterThan(1e3)
  })

  it('solves linear systems and fits polynomials', () => {
    const w = solve([[2, 1], [1, 3]], [3, 5])
    close(2 * w[0] + w[1], 3)
    close(w[0] + 3 * w[1], 5)
    const xs = [-1, -0.5, 0, 0.5, 1]
    const c = fitPolynomial(xs, xs.map((x) => 1 - 2 * x + 0.5 * x ** 3), 3)
    close(c[0], 1, 8)
    close(c[1], -2, 8)
    close(c[2], 0, 8)
    close(c[3], 0.5, 8)
    const e9 = polyErrors(9, 0)
    expect(e9.train).toBeLessThan(1e-12)
    REG_TRAIN.xs.forEach((x, i) => close(polyValue(e9.w, x), REG_TRAIN.ys[i], 6))
    for (let d = 1; d <= 9; d += 1) expect(polyErrors(d).train).toBeLessThanOrEqual(polyErrors(d - 1).train + 1e-12)
    expect(polyErrors(9, 0.01).train).toBeGreaterThan(e9.train)
    expect(polyErrors(9, 0.01).valid).toBeLessThan(e9.valid)
    expect(regressionData({ n: 10, seed: 3 })).toEqual(REG_TRAIN)
  })

  it('trains logistic regression downhill from ln 2', () => {
    const { train } = splitSets('blobs')
    const r = trainLogistic(train.X, train.y, { epochs: 50 })
    close(r.losses[0], Math.log(2))
    for (let e = 1; e < r.losses.length; e += 1) expect(r.losses[e]).toBeLessThanOrEqual(r.losses[e - 1] + 1e-12)
    close(r.losses[50], logisticLoss(r.w, train.X, train.y))
    close(sigmoid(0), 0.5)
    close(crossEntropy(sigmoid(2), 1), -Math.log(sigmoid(2)))
    expect(logisticPredict([0, 1, 0], [[0.5, 0], [-0.5, 0]])).toEqual([1, 0])
    expect(logisticPredict([0, 1, 0], [[0.5, 0]], 0.7)).toEqual([0])
  })

  it('splits folds and cross-validates', () => {
    const folds = kFolds(10, 5)
    expect(folds.flat()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(folds.every((f) => f.length === 2)).toBe(true)
    expect(crossValidatePoly(REG_TRAIN, 3, 0, 5)).toBeLessThan(crossValidatePoly(REG_TRAIN, 1, 0, 5))
  })

  it('runs k-means to a fixed point', () => {
    const r = kmeans([[1], [2], [3], [8], [9], [10]], 2, { init: [[1], [2]] })
    expect(r.centres).toEqual([[2], [9]])
    expect(r.iterations).toBe(3)
    close(r.inertia, 4)
    const b = kmeans([[1], [2], [3], [8], [9], [10]], 2, { init: [[9], [10]] })
    expect(b.centres.map((c) => c[0]).sort((x, y) => x - y)).toEqual([2, 9])
    close(b.history[1].centres[0][0], 4.6)
    expect(clusterPurity([0, 0, 1, 1], [1, 1, 0, 0])).toBe(1)
    expect(clusterPurity([0, 1, 0, 1], [0, 0, 1, 1])).toBe(0.5)
  })

  it('finds the maximum margin between two points', () => {
    const X = [[1, 1], [-1, -1]]
    const m = trainSVM(X, [1, 0], { C: 100 })
    const { w, width } = linearMargin(m, X, [1, 0])
    close(w[0], 0.5, 6)
    close(w[1], 0.5, 6)
    close(m.b, 0, 6)
    close(width, 2 * Math.SQRT2, 6)
    close(hinge(1, 0.4), 0.6)
    expect(hinge(1, 1.5)).toBe(0)
    close(hinge(-1, -0.3), 0.7)
  })

  it('meets the SVM optimality conditions on the blobs', () => {
    const { train } = splitSets('blobs')
    const C = 1
    const m = trainSVM(train.X, train.y, { C, seed: 1 })
    const ys = train.y.map((v) => (v ? 1 : -1))
    close(m.alpha.reduce((s, a, i) => s + a * ys[i], 0), 0, 6)
    train.X.forEach((p, i) => {
      const yf = ys[i] * m.score(p)
      if (m.alpha[i] < 1e-6) expect(yf).toBeGreaterThan(1 - 0.02)
      else if (m.alpha[i] > C - 1e-6) expect(yf).toBeLessThan(1 + 0.02)
      else expect(Math.abs(yf - 1)).toBeLessThan(0.02)
    })
  })

  it('computes kernels as inner products of features', () => {
    const lin = KERNELS.linear()
    close(lin([1, 2], [3, 1]) ** 2, 25)
    const f = quadFeatures([1, 2])
    const g = quadFeatures([3, 1])
    close(f.reduce((s, v, i) => s + v * g[i], 0), 25)
    close(KERNELS.poly(2)([1, 2], [3, 1]), 36)
    close(KERNELS.rbf(2)([0, 0], [1, 0]), Math.exp(-2))
  })

  it('runs every model on a dataset, deterministically', () => {
    const r = runModel('circles', 'rbf')
    expect(r.testAcc).toBe(1)
    expect(r.supportCount).toBe(25)
    expect(cachedRun('circles', 'rbf')).toBe(cachedRun('circles', 'rbf'))
    const g = decisionGrid(r.predict, BOUNDS.circles, 10)
    expect(g).toHaveLength(10)
    expect(g[5][5]).toBe(1)
    expect(g[0][0]).toBe(0)
  })
})
