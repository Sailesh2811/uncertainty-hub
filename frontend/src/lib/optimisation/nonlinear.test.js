import { describe, it, expect } from 'vitest'
import {
  eig2, solve2, quadratic, rosenbrock, descend, runMethod, QUAD_START, ROSEN_START,
  gdRate, gdBestRate, momentumRate, momentumParams, predictedSteps, curvatureAt, doubleWell,
  expMinusTwoX, newton1d, lagrangeCircle, KKT_PROBLEM, KKT_CANDIDATES, kktCheck,
  SPLIT, splitOptimum, dualAscent, dualCurvature, penaltyRun, augmentedRun, penaltyCondition,
  EQ_PROBLEM, BB, gpPosterior, expectedImprovement, bayesOpt, randomSearch, trueMinimum,
  successRate, bayesSnapshot,
} from './nonlinear.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('linear algebra helpers', () => {
  it('eigenvalues and solves of 2 × 2 matrices', () => {
    const [lo, hi] = eig2([[2, 1], [1, 2]])
    close(lo, 1)
    close(hi, 3)
    const x = solve2([[12, 10], [10, 14]], [10, 10])
    close(x[0], 40 / 68)
    close(x[1], 20 / 68)
  })
})

describe('descent on the bowl', () => {
  it('step 1/L matches the (1 − 1/κ) prediction exactly from (1, 1)', () => {
    for (const k of [2, 10, 100]) {
      const r = descend(quadratic(k), QUAD_START, { method: 'gd', step: 1 / k })
      expect(r.iterations).toBe(predictedSteps(gdRate(k)))
    }
    expect(predictedSteps(gdRate(10))).toBe(132)
    expect(predictedSteps(gdRate(100))).toBe(1375)
    expect(predictedSteps(gdRate(1000))).toBe(13809)
  })

  it('the best fixed step zig-zags and needs about half as many steps', () => {
    const r = descend(quadratic(10), QUAD_START, { method: 'gd', step: 2 / 11 })
    expect(r.iterations).toBe(71)
    expect(r.path[1][1]).toBeLessThan(0)
    expect(r.path[2][1]).toBeGreaterThan(0)
    close(gdBestRate(10), 9 / 11)
    expect(descend(quadratic(100), QUAD_START, { method: 'gd', step: 2 / 101 }).iterations).toBe(709)
  })

  it('a step above 2/L diverges', () => {
    const r = descend(quadratic(10), QUAD_START, { method: 'gd', step: 0.21 })
    expect(r.iterations).toBeNull()
  })

  it('momentum, line search and Newton counts the chapter quotes', () => {
    const at = (k, m) => runMethod(m, quadratic(k), QUAD_START).iterations
    expect([at(10, 'gd'), at(10, 'line'), at(10, 'momentum'), at(10, 'newton')]).toEqual([132, 55, 27, 1])
    expect([at(100, 'gd'), at(100, 'line'), at(100, 'momentum'), at(100, 'newton')]).toEqual([1375, 620, 95, 1])
    expect(runMethod('line', quadratic(100), QUAD_START).evals).toBe(4705)
    const p = momentumParams(100)
    close(p.step, 4 / 121)
    close(p.beta, (9 / 11) ** 2)
    close(momentumRate(100), 9 / 11)
    expect(predictedSteps(momentumRate(100))).toBe(69)
  })

  it('Rosenbrock: 34,374, 14,446, 3,241 and 21 steps', () => {
    const at = (m) => runMethod(m, rosenbrock, ROSEN_START, { maxIter: 60000 })
    expect(at('gd').iterations).toBe(34374)
    expect(at('line').iterations).toBe(14446)
    expect(at('momentum').iterations).toBe(3241)
    const n = at('newton')
    expect(n.iterations).toBe(21)
    close(n.final[0], 1, 5)
    close(n.final[1], 1, 5)
  })
})

describe('curvature and Newton in 1D', () => {
  it('convexity at a point by the Hessian', () => {
    const a = curvatureAt(rosenbrock, [0, 1]).eigenvalues
    close(a[0], -398)
    close(a[1], 200)
    const b = curvatureAt(rosenbrock, [-1.2, 1]).eigenvalues
    expect(b[0].toFixed(1)).toBe('23.6')
    expect(Math.round(b[1])).toBe(1506)
    expect(curvatureAt(rosenbrock, [0, 1]).convexHere).toBe(false)
    const m = curvatureAt(rosenbrock, [1, 1]).eigenvalues
    expect((m[1] / m[0]).toFixed(0)).toBe('2508')
  })

  it('the double well: minima ±1.22 at −2.25, bending down inside ±0.71', () => {
    close(doubleWell.minima[1], Math.sqrt(1.5))
    close(doubleWell.f(doubleWell.minima[1]), -2.25)
    close(doubleWell.d2(doubleWell.minima[1]), 12)
    close(doubleWell.d2(0), -6)
    close(doubleWell.d2(1 / Math.SQRT2), 0)
  })

  it('Newton on eˣ − 2x converges quadratically with constant ½', () => {
    const it = newton1d(expMinusTwoX, 0, 5)
    expect(it.map((p) => p.x.toFixed(4)).slice(0, 3)).toEqual(['0.0000', '1.0000', '0.7358'])
    expect(it[1].error.toFixed(3)).toBe('0.307')
    expect(it[2].error.toFixed(4)).toBe('0.0426')
    expect(it[3].error.toExponential(2)).toBe('8.95e-4')
    expect(it[4].error.toExponential(1)).toBe('4.0e-7')
    expect(it[5].error).toBeLessThan(1e-13)
    expect((it[2].error / it[1].error ** 2).toFixed(2)).toBe('0.45')
    expect((it[3].error / it[2].error ** 2).toFixed(2)).toBe('0.49')
  })
})

describe('constraints', () => {
  it('Lagrange on the circle: (½, ½), λ = 1, f = ½', () => {
    expect(lagrangeCircle()).toEqual({ x: 0.5, y: 0.5, lambda: 1, fStar: 0.5 })
  })

  it('KKT at the three candidates', () => {
    const a = kktCheck(KKT_PROBLEM, KKT_CANDIDATES.answer)
    expect(a.satisfied).toBe(true)
    expect(a.active).toEqual([0])
    close(a.mu[0], 1)
    close(a.f, 0.5)
    const i = kktCheck(KKT_PROBLEM, KKT_CANDIDATES.interior)
    expect(i.active).toEqual([])
    expect(i.stationary).toBe(false)
    close(i.f, 1.25)
    const c = kktCheck(KKT_PROBLEM, KKT_CANDIDATES.corner)
    expect(c.active).toEqual([0, 2])
    expect(c.stationary).toBe(true)
    close(c.mu[2], -2)
    expect(c.dualFeasible).toBe(false)
    expect(c.satisfied).toBe(false)
    close(c.f, 1)
  })

  it('a point outside the triangle is not feasible', () => {
    expect(kktCheck(KKT_PROBLEM, [2, 1]).feasible).toBe(false)
  })
})

describe('duality', () => {
  it('the price is 4, outputs 4, 2, 1, cost 14', () => {
    expect(splitOptimum(SPLIT)).toEqual({ y: 4, x: [4, 2, 1], cost: 14 })
    close(dualCurvature(SPLIT), 1.75)
  })

  it('dual ascent rounds by step size', () => {
    const h = dualAscent(SPLIT, { step: 0.5 })
    expect(h.iterations).toBe(8)
    expect(h.history.slice(0, 4).map((r) => r.y.toFixed(4))).toEqual(['0.0000', '3.5000', '3.9375', '3.9922'])
    expect(dualAscent(SPLIT, { step: 0.25 }).iterations).toBe(28)
    expect(dualAscent(SPLIT, { step: 1 }).iterations).toBe(55)
    expect(dualAscent(SPLIT, { step: 1 }).history[1].y).toBe(7)
    expect(dualAscent(SPLIT, { step: 1.2 }).iterations).toBeNull()
    expect((2 / 1.75).toFixed(2)).toBe('1.14')
    expect(dualAscent(SPLIT, { step: 1 / 1.75 }).iterations).toBe(1)
  })

  it('demand 14 doubles the price', () => {
    expect(splitOptimum({ a: [1, 2, 4], b: 14 })).toEqual({ y: 8, x: [8, 4, 2], cost: 56 })
  })
})

describe('penalty against augmented Lagrangian', () => {
  it('the penalty misses by about 1/ρ and grows ill-conditioned', () => {
    const p = penaltyRun([1, 10, 100, 1000])
    expect(p.map((r) => r.violation.toPrecision(3))).toEqual(['0.571', '0.118', '0.0132', '0.00133'])
    expect(p.map((r) => r.condition.toFixed(1))).toEqual(['2.1', '7.8', '67.8', '667.8'])
    close(penaltyCondition(1000), p[3].condition)
  })

  it('the augmented Lagrangian at ρ = 10 converges to λ = 4/3', () => {
    const a = augmentedRun(10, { iters: 6 })
    expect(a.map((r) => r.violation.toPrecision(3))).toEqual(['0.118', '0.0138', '0.00163', '0.000192', '0.0000225', '0.00000265'])
    expect(a[0].lambda.toFixed(3)).toBe('1.176')
    expect(a[1].lambda.toFixed(3)).toBe('1.315')
    close(a[5].lambda, EQ_PROBLEM.lambdaStar, 4)
    close(a[5].x, 2 / 3, 5)
    close(a[0].violation, penaltyRun([10])[0].violation)
    expect((a[1].violation / a[0].violation).toFixed(3)).toBe('0.118')
    expect(a[3].violation).toBeLessThan(penaltyRun([1000])[0].violation)
  })
})

describe('Bayesian optimisation', () => {
  it('the test function has three valleys and a global minimum of −0.779 at 1.826', () => {
    const t = trueMinimum()
    expect(t.f.toFixed(3)).toBe('-0.779')
    expect(t.x.toFixed(3)).toBe('1.826')
    expect(BB.f(0).toFixed(3)).toBe('1.024')
  })

  it('the Gaussian process passes through its data', () => {
    const X = [0.5, 1.5, 2.5]
    const Y = X.map(BB.f)
    const post = gpPosterior(X, Y, X)
    post.forEach((p, i) => {
      close(p.mean, Y[i], 4)
      expect(p.sd).toBeLessThan(0.01)
    })
    expect(gpPosterior(X, Y, [3])[0].sd).toBeGreaterThan(0.3)
  })

  it('expected improvement favours uncertainty: 0.0429 against 0.00024', () => {
    expect(expectedImprovement(-0.5, 0.3, -0.7).toFixed(4)).toBe('0.0429')
    expect(expectedImprovement(-0.6, 0.05, -0.7).toFixed(5)).toBe('0.00024')
    expect(expectedImprovement(-0.6, 0, -0.7)).toBe(0)
  })

  it('seed 2: Bayesian −0.776, random −0.715; the first picks explore', () => {
    const bo = bayesOpt({ budget: 10, seed: 2 })
    const rs = randomSearch({ budget: 10, seed: 2 })
    expect(Math.min(...bo.Y).toFixed(3)).toBe('-0.776')
    expect(Math.min(...rs.Y).toFixed(3)).toBe('-0.715')
    expect(bo.X.slice(4, 7).map((x) => x.toFixed(3))).toEqual(['3.000', '2.650', '0.000'])
    expect(bayesSnapshot(bo, 6).best.toFixed(3)).toBe('-0.180')
    expect(Math.min(...bayesOpt({ budget: 6, seed: 2 }).Y).toFixed(3)).toBe('-0.180')
  })

  it('over 20 seeds: 20 against 3 at budget 10, 1 against 2 at budget 6', () => {
    expect(successRate({ budget: 10, seeds: 20 })).toEqual({ bo: 20, rs: 3, seeds: 20 })
    expect(successRate({ budget: 6, seeds: 20 })).toEqual({ bo: 1, rs: 2, seeds: 20 })
  }, 30000)
})
