import { describe, it, expect } from 'vitest'
import {
  fidelity, expressibilitySample, HAAR_MEAN_FIDELITY,
  surfaceCost, surfaceGradient, gradientDescent, patternSearch,
  LOOP_INSTANCES, CLAIMS,
} from './vqaSurvey.js'

function variance(xs) {
  const m = xs.reduce((s, v) => s + v, 0) / xs.length
  return xs.reduce((s, v) => s + (v - m) ** 2, 0) / xs.length
}

describe('fidelity', () => {
  it('is 1 for a state against itself and 0 for orthogonal basis states', () => {
    const zero = [{ re: 1, im: 0 }, { re: 0, im: 0 }, { re: 0, im: 0 }, { re: 0, im: 0 }]
    const one = [{ re: 0, im: 0 }, { re: 1, im: 0 }, { re: 0, im: 0 }, { re: 0, im: 0 }]
    expect(fidelity(zero, zero)).toBeCloseTo(1, 10)
    expect(fidelity(zero, one)).toBeCloseTo(0, 10)
  })
})

describe('expressibility', () => {
  it('gives one layer of product and entangled circuits the same statistics, since a single trailing CZ cannot change a fidelity', () => {
    const a = expressibilitySample('product', 1, 300, 11)
    const b = expressibilitySample('entangled', 1, 300, 11)
    expect(a.mean).toBeCloseTo(b.mean, 10)
    expect(variance(a.fidelities)).toBeCloseTo(variance(b.fidelities), 10)
  })

  it('keeps the product family\'s fidelity variance away from the Haar value as depth grows', () => {
    const shallow = expressibilitySample('product', 2, 1200, 5)
    const deep = expressibilitySample('product', 8, 1200, 5)
    // Haar variance in dimension 4 is 3/80 = 0.0375. The product family, confined
    // to a strictly smaller manifold no matter how many layers it is given,
    // should stay measurably above that value at both depths.
    expect(variance(shallow.fidelities)).toBeGreaterThan(0.042)
    expect(variance(deep.fidelities)).toBeGreaterThan(0.042)
  })

  it('lets the entangled family\'s fidelity variance approach the Haar value as depth grows', () => {
    const deep = expressibilitySample('entangled', 8, 1200, 5)
    const haarVariance = 3 / 80
    expect(Math.abs(variance(deep.fidelities) - haarVariance)).toBeLessThan(0.01)
  })

  it('reports the correct closed-form Haar mean for two qubits', () => {
    expect(HAAR_MEAN_FIDELITY).toBeCloseTo(0.25, 10)
  })
})

describe('the synthetic cost surface', () => {
  it('is zero and flat exactly at the origin', () => {
    expect(surfaceCost(0, 0)).toBe(0)
    expect(surfaceGradient(0, 0)).toEqual([0, 0])
  })

  it('lets exact gradient descent reach the minimum from an off-center start', () => {
    const path = gradientDescent([2.4, -2.0], { rate: 0.4, steps: 30 })
    expect(path[path.length - 1].cost).toBeLessThan(1e-4)
  })

  it('lets noiseless pattern search reach the minimum too, using more evaluations than gradient descent', () => {
    const gd = gradientDescent([2.4, -2.0], { rate: 0.4, steps: 30 })
    const ps = patternSearch([2.4, -2.0], { shots: 0, steps: 30 })
    const evalsTo = (path, threshold) => path.find((p) => p.cost < threshold)?.evaluations ?? Infinity
    expect(ps[ps.length - 1].cost).toBeLessThan(1e-2)
    expect(evalsTo(ps, 0.05)).toBeGreaterThan(evalsTo(gd, 0.05))
  })

  it('makes pattern search need more evaluations to converge as shots shrink', () => {
    const evalsTo = (path, threshold) => path.find((p) => p.cost < threshold)?.evaluations ?? Infinity
    const generous = patternSearch([2.4, -2.0], { shots: 500, steps: 40, seed: 9 })
    const starved = patternSearch([2.4, -2.0], { shots: 10, steps: 40, seed: 9 })
    expect(evalsTo(starved, 0.05)).toBeGreaterThanOrEqual(evalsTo(generous, 0.05))
  })
})

describe('reference data', () => {
  it('gives every loop instance the same four roles', () => {
    for (const instance of LOOP_INSTANCES) {
      expect(instance.ansatz).toBeTruthy()
      expect(instance.cost).toBeTruthy()
      expect(instance.objective).toBeTruthy()
      expect(instance.output).toBeTruthy()
    }
  })

  it('gives every claim a reason', () => {
    for (const c of CLAIMS) {
      expect(typeof c.holds).toBe('boolean')
      expect(c.why.length).toBeGreaterThan(20)
    }
  })
})
