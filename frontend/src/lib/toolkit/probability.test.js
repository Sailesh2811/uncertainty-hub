import { describe, it, expect } from 'vitest'
import {
  PRESETS, isDistribution, normalise, mean, variance, pmMean, pmVariance, pick, sampleSeeded, frequencies,
  runningFrequency, standardError, shotsFor, band95, zScore, marginals, productOf, independenceGap, isIndependent,
  conditionalAGivenB, conditionalBGivenA, readoutPosterior, READOUT, twoPaths, deg, sum,
} from './probability.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('distributions', () => {
  it('checks normalisation and normalises weights', () => {
    for (const p of Object.values(PRESETS)) expect(isDistribution(p.p)).toBe(true)
    expect(isDistribution([0.6, 0.3, 0.2, 0])).toBe(false)
    expect(isDistribution([1.2, -0.2, 0, 0])).toBe(false)
    expect(normalise([0.6, 0.3, 0.2, 0]).map((x) => x.toFixed(4))).toEqual(['0.5455', '0.2727', '0.1818', '0.0000'])
    expect(normalise([0, 0, 0, 0])).toEqual([0.25, 0.25, 0.25, 0.25])
  })

  it('biased is the product of p(a = 1) = 0.4 and p(b = 1) = 0.3', () => {
    const { a, b } = marginals(PRESETS.biased.p)
    close(a[1], 0.4)
    close(b[1], 0.3)
    expect(isIndependent(PRESETS.biased.p)).toBe(true)
  })
})

describe('mean and variance', () => {
  it('matches the general formulas for a ±1 outcome', () => {
    for (const pp of [0, 0.2, 0.5, 0.8, 0.9, 1]) {
      close(pmMean(pp), mean([1, -1], [pp, 1 - pp]))
      close(pmVariance(pp), variance([1, -1], [pp, 1 - pp]))
    }
  })

  it('counts of 1s in two fair bits have mean 1 and variance 0.5', () => {
    close(mean([0, 1, 1, 2], [0.25, 0.25, 0.25, 0.25]), 1)
    close(variance([0, 1, 1, 2], [0.25, 0.25, 0.25, 0.25]), 0.5)
  })
})

describe('sampling', () => {
  it('is reproducible from a seed and counts every shot', () => {
    expect(sampleSeeded(PRESETS.uniform.p, 1000, 1)).toEqual(sampleSeeded(PRESETS.uniform.p, 1000, 1))
    expect(sum(sampleSeeded(PRESETS.uniform.p, 1000, 1))).toBe(1000)
    expect(sampleSeeded(PRESETS.bell.p, 1000, 3)[1]).toBe(0)
  })

  it('never picks an outcome of probability 0, even for u near 1', () => {
    expect(pick([0.5, 0, 0, 0.5], 0.9999999999)).toBe(3)
    expect(pick([0.3, 0.3, 0.3, 0.1 - 1e-12, 0], 0.99999999999999)).toBe(3)
  })

  it('frequencies approach the probabilities over a long run', () => {
    const f = frequencies(sampleSeeded(PRESETS.biased.p, 100000, 5))
    f.forEach((x, i) => expect(Math.abs(x - PRESETS.biased.p[i])).toBeLessThan(4 * standardError(PRESETS.biased.p[i], 100000)))
  })

  it('a running frequency extends the same stream', () => {
    const run = runningFrequency([0.7, 0.3], 1, [10, 100, 1000, 10000], 1)
    expect(run.map((r) => r.n)).toEqual([10, 100, 1000, 10000])
    expect(Math.abs(run[3].f - 0.3)).toBeLessThan(Math.abs(run[0].f - 0.3))
  })
})

describe('error bars', () => {
  it('1,000 shots at 0.5 give 0.0158; 2,500 shots give 0.01', () => {
    close(standardError(0.5, 1000), 0.0158, 4)
    expect(shotsFor(0.5, 0.01)).toBe(2500)
    expect(shotsFor(0.5, 0.005)).toBe(10000)
    close(standardError(0.5, 4000) / standardError(0.5, 1000), 0.5)
    const [lo, hi] = band95(0.5, 1000)
    close(lo, 0.468, 3)
    close(hi, 0.532, 3)
    close(zScore(0.54, 0.5, 1000), 2.53, 2)
  })
})

describe('joint and conditional', () => {
  const t = [0.4, 0.1, 0.2, 0.3]
  it('marginals, products and the independence gap', () => {
    const { a, b } = marginals(t)
    close(a[0], 0.5)
    close(b[0], 0.6)
    close(productOf(t)[0], 0.3)
    close(independenceGap(t), 0.1)
    close(independenceGap(PRESETS.bell.p), 0.25)
  })

  it('conditionals, including a zero condition', () => {
    close(conditionalAGivenB(t, 1, 1), 0.75)
    close(conditionalBGivenA(t, 0, 0), 0.8)
    close(conditionalAGivenB(PRESETS.bell.p, 1, 1), 1)
    expect(conditionalAGivenB([1, 0, 0, 0], 1, 1)).toBeNull()
  })

  it('Bayes on the readout', () => {
    close(readoutPosterior({ prior: 0.5, ...READOUT }).posterior, 0.45 / 0.46)
    close(readoutPosterior({ prior: 0.1, ...READOUT }).posterior, 0.833, 3)
  })
})

describe('two paths', () => {
  it('adds amplitudes before squaring', () => {
    close(twoPaths(0.5, 0.5, 0).quantum, 1)
    close(twoPaths(0.5, 0.5, Math.PI).quantum, 0)
    close(twoPaths(0.5, 0.5, deg(90)).quantum, 0.5)
    close(twoPaths(0.5, 0.5, 1.234).classical, 0.5)
    close(twoPaths(0.6, 0.3, 0).quantum, 0.81)
    close(twoPaths(0.6, 0.3, Math.PI).quantum, 0.09)
  })
})
