import { describe, it, expect } from 'vitest'
import {
  eigSym, perturb, twoLevel, twoLevelGround, xMatrix, x4Matrix, oscLevels, exactOscillator, x4Diagonal,
  quarticSecond, quarticSecondCoeff, quarticSecondBySum, linearSecond, gaussianEnergy,
  bestGaussian, exactGround, mixedTrialEnergy, percentAbove, dispersive, rad,
} from './approximation.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('linear algebra', () => {
  it('diagonalises a symmetric matrix', () => {
    const { values, vectors } = eigSym([[2, 1], [1, 2]])
    close(values[0], 1)
    close(values[1], 3)
    close(Math.abs(vectors[0][0]), Math.SQRT1_2)
  })

  it('builds x and x⁴ in the number basis with the textbook elements', () => {
    const X = xMatrix(4)
    close(X[0][1], Math.sqrt(0.5))
    close(X[2][3], Math.sqrt(1.5))
    const X4 = x4Matrix(6)
    for (let n = 0; n < 6; n += 1) close(X4[n][n], x4Diagonal(n))
    close(x4Diagonal(0), 0.75)
    close(x4Diagonal(1), 3.75)
  })
})

describe('perturbation theory', () => {
  it('agrees with the two-level closed form to order g²', () => {
    const p = perturb([0, 1], [[0, 0.1], [0.1, 0]])
    close(p.first[0], 0)
    close(p.second[0], -0.01)
    close(p.second[1], 0.01)
    close(p.state[0][1], -0.1)
    const r = twoLevel(1, 0.1)
    close(r.secondA, -0.01)
    expect(r.exactA).toBeCloseTo(-0.009902, 6)
    close(r.exactA + r.exactB, 1)
  })

  it('gives the closed-form second-order coefficients for x⁴, checked by the sum over states', () => {
    for (let n = 0; n < 4; n += 1) close(quarticSecondBySum(n), quarticSecondCoeff(n), 8)
    close(quarticSecondCoeff(0), -21 / 8)
  })

  it('matches the exact quartic levels at small λ, including the next coefficient 333/16', () => {
    const l = 0.002
    const e = exactOscillator(l, 'quartic')[0]
    expect(Math.abs(e - quarticSecond(0, l))).toBeLessThan(3e-7)
    // (E − two terms)/λ³ → 333/16 = 20.8 as λ → 0; at λ = 0.002 the fourth term pulls it to about 20.3.
    expect((e - quarticSecond(0, l)) / l ** 3).toBeCloseTo(20.3, 0)
  })

  it('reproduces the published ground energy 0.559146 at λ = 0.1, and is converged', () => {
    expect(exactOscillator(0.1, 'quartic')[0]).toBeCloseTo(0.559146, 6)
    expect(exactOscillator(0.1, 'quartic', 40)[0]).toBeCloseTo(exactOscillator(0.1, 'quartic', 80)[0], 9)
  })

  it('shifts every level by exactly −λ²/2 for a linear term', () => {
    const ex = exactOscillator(0.5, 'linear')
    for (let n = 0; n < 3; n += 1) close(ex[n], linearSecond(n, 0.5), 9)
    const p = perturb(oscLevels(20), xMatrix(20))
    for (let n = 0; n < 5; n += 1) close(p.second[n], -0.5)
  })
})

describe('the variational method', () => {
  it('is exact for the oscillator with b = 1', () => {
    const best = bestGaussian(1, 0)
    close(best.b, 1, 6)
    close(best.E, 0.5, 9)
    close(exactGround(1, 0), 0.5, 9)
  })

  it('gives b⁶ = 1/6 and 0.6814 for x⁴ alone, above the exact 0.667986', () => {
    const best = bestGaussian(0, 1)
    close(best.b, 6 ** (-1 / 6), 6)
    expect(best.E).toBeCloseTo(0.6814, 4)
    // E = 2^(−2/3) × 1.0603621, the ground energy of p² + x⁴, rescaled.
    expect(exactGround(0, 1)).toBeCloseTo(0.667986, 6)
    expect(exactGround(0, 1, 60)).toBeCloseTo(0.667986, 6)
    expect(best.E).toBeGreaterThan(exactGround(0, 1))
  })

  it('never goes below the exact ground energy for any width', () => {
    for (const [k, lam] of [[0, 1], [1, 0.1], [1, 0]]) {
      const e0 = exactGround(k, lam)
      for (let b = 0.3; b <= 2; b += 0.01) expect(gaussianEnergy(b, k, lam)).toBeGreaterThanOrEqual(e0 - 1e-12)
    }
  })

  it('weighs the mixed trial state as a balance point', () => {
    close(mixedTrialEnergy(0), 0.5)
    close(mixedTrialEnergy(rad(30)), 1)
    close(mixedTrialEnergy(rad(90)), 2.5)
  })

  it('reports percent above', () => {
    close(percentAbove(0.6814, 0.6680), 2.006, 2)
    close(dispersive(70, 1500), 3.2667, 3)
  })

  it('finds the lower eigenvector of two levels', () => {
    const v = twoLevelGround(1, 0.1)
    expect(v.ca).toBeCloseTo(0.995, 3)
    expect(v.cb).toBeCloseTo(-0.0985, 4)
    expect(v.cb / v.ca).toBeCloseTo(-0.099, 3)
  })
})
