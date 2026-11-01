import { describe, it, expect } from 'vitest'
import {
  H, KB, fmt, erf, normalPdf, normalCdf, within, probBetween, BASES, expBetween, sumOf, sdOfMean,
  addInQuadrature, interval95, intervalRuns, cltSums, standardise, describe as stats, fractionIn, histogram,
  boltzmann, partition, gibbsAverage, ratio, tempOf, excitedPopulation, meanPhotons, vacuumProbability,
  ladderAverage, oscillatorEnergyOverKT, johnsonVrms, johnsonPsd, noiseTrace, psd, psdSlope, logSlope,
  allanDeviation, allanCurve, allanSlope, adevWhite, adevWalk, bestAveraging, seededRng,
} from './statisticsNoise.js'

describe('statisticsNoise', () => {
  it('uses the exact SI constants', () => {
    expect(H).toBe(6.62607015e-34)
    expect(KB).toBe(1.380649e-23)
  })

  it('formats small and large numbers with Unicode powers of ten', () => {
    expect(fmt(6.1558e-6, 2)).toBe('6.2 × 10⁻⁶')
    expect(fmt(1249.7, 4)).toBe('1,250')
    expect(fmt(0.0832, 2)).toBe('0.083')
    expect(fmt(9.1e-7, 2)).toBe('9.1 × 10⁻⁷')
    expect(fmt(0)).toBe('0')
  })

  it('has an erf good to 10⁻⁶, a normalised density and the 68, 95, 99.7 rule', () => {
    expect(erf(0)).toBeCloseTo(0, 6)
    expect(erf(1)).toBeCloseTo(0.8427008, 6)
    expect(erf(-1)).toBeCloseTo(-0.8427008, 6)
    expect(normalPdf(0)).toBeCloseTo(1 / Math.sqrt(2 * Math.PI), 12)
    let area = 0
    for (let x = -8; x < 8; x += 0.001) area += normalPdf(x + 0.0005) * 0.001
    expect(area).toBeCloseTo(1, 6)
    expect(normalCdf(0)).toBeCloseTo(0.5, 6)
    expect(within(1)).toBeCloseTo(0.6827, 4)
    expect(within(2)).toBeCloseTo(0.9545, 4)
    expect(within(3)).toBeCloseTo(0.9973, 4)
    expect(probBetween(90, 110, 100, 5)).toBeCloseTo(0.9545, 4)
    expect(1 - normalCdf(2)).toBeCloseTo(0.0228, 4)
  })

  it('knows the three base distributions', () => {
    expect(BASES.uniform.variance).toBeCloseTo(1 / 12, 12)
    expect(BASES.coin.variance).toBe(0.25)
    expect(expBetween(0, 2)).toBeCloseTo(1 - Math.exp(-2), 12)
    // Sample moments of each sampler agree with the declared ones.
    for (const k of Object.keys(BASES)) {
      const rng = seededRng(7)
      const xs = Array.from({ length: 40000 }, () => BASES[k].draw(rng()))
      const d = stats(xs)
      expect(d.mean).toBeCloseTo(BASES[k].mean, 1)
      expect(d.sd ** 2).toBeCloseTo(BASES[k].variance, 1)
    }
  })

  it('adds variances, not standard deviations', () => {
    expect(addInQuadrature(3, 4)).toBe(5)
    expect(sumOf(48, 0.5, 1 / 12).sd).toBeCloseTo(2, 12)
    expect(sumOf(12, 0.5, 1 / 12)).toEqual({ mean: 6, sd: 1 })
    expect(sdOfMean(10, 100)).toBe(1)
    const [lo, hi] = interval95(5.02, 0.2, 25)
    expect(lo).toBeCloseTo(4.9416, 4)
    expect(hi).toBeCloseTo(5.0984, 4)
  })

  it('95% intervals cover the truth about 95% of the time', () => {
    const twenty = intervalRuns({ mu: 5, sigma: 0.2, n: 25, runs: 20, seed: 1 })
    expect(twenty.filter((r) => r.covers)).toHaveLength(19)
    const many = intervalRuns({ mu: 5, sigma: 0.2, n: 25, runs: 1000, seed: 1 })
    expect(many.filter((r) => r.covers)).toHaveLength(955)
  })

  it('central limit: the exponential sum loses its skew as n grows', () => {
    const f = (n) => {
      const z = standardise(cltSums('exponential', n, 10000, 1), 'exponential', n)
      return { in1: fractionIn(z, -1, 1), skew: stats(z).skew }
    }
    expect(f(1).in1).toBeCloseTo(0.8685, 4)
    expect(f(30).in1).toBeCloseTo(0.6919, 4)
    expect(f(1).skew).toBeCloseTo(2.03, 2)
    expect(f(30).skew).toBeCloseTo(0.36, 2)
    expect(histogram([-0.1, 0.1, 0.6, 5], -1, 1, 4)).toEqual([0, 1, 1, 1])
  })

  it('Boltzmann and Gibbs', () => {
    const p = boltzmann([0, Math.log(4)])
    expect(p[0]).toBeCloseTo(0.8, 12)
    expect(p[1]).toBeCloseTo(0.2, 12)
    expect(partition([0, 1, 2])).toBeCloseTo(1.5032, 4)
    expect(gibbsAverage([0, 1, 2], [0, 1, 2])).toBeCloseTo(0.4248, 4)
  })

  it('thermal population of a 5 GHz qubit and resonator', () => {
    expect(tempOf(5e9)).toBeCloseTo(0.23996, 5)
    expect(ratio(5e9, 0.02)).toBeCloseTo(12.0, 2)
    expect(excitedPopulation(5e9, 0.02)).toBeCloseTo(6.16e-6, 8)
    expect(excitedPopulation(5e9, 0.1)).toBeCloseTo(0.0832, 4)
    expect(excitedPopulation(5e9, 300)).toBeCloseTo(0.4998, 4)
    expect(meanPhotons(5e9, 300)).toBeCloseTo(1249.7, 1)
    expect(meanPhotons(5e9, 0.1)).toBeCloseTo(0.0998, 4)
    expect(ladderAverage(ratio(5e9, 0.1))).toBeCloseTo(meanPhotons(5e9, 0.1), 10)
    expect(vacuumProbability(5e9, 0.1)).toBeCloseTo(1 - Math.exp(-ratio(5e9, 0.1)), 12)
    // Equipartition: kT per oscillator when hot, far less when cold.
    expect(oscillatorEnergyOverKT(ratio(5e9, 300))).toBeCloseTo(1, 6)
    expect(oscillatorEnergyOverKT(ratio(5e9, 0.02))).toBeCloseTo(6.0, 2)
  })

  it('Johnson noise of 50 Ω in 1 MHz', () => {
    expect(johnsonVrms(300, 50, 1e6)).toBeCloseTo(0.910e-6, 9)
    expect(johnsonVrms(4, 50, 1e6)).toBeCloseTo(0.105e-6, 9)
    expect(johnsonVrms(300, 1000, 1e4)).toBeCloseTo(0.407e-6, 9)
    expect(johnsonPsd(300, 50) * 1e6).toBeCloseTo(johnsonVrms(300, 50, 1e6) ** 2, 20)
  })

  it('spectra and Allan deviations have the textbook slopes', () => {
    const slopes = {}
    for (const k of ['white', 'flicker', 'walk']) {
      const y = noiseTrace(k, 4096, 1)
      slopes[k] = { psd: psdSlope(psd(y)), adev: allanSlope(allanCurve(y), 4, 256) }
    }
    expect(slopes.white.psd).toBeCloseTo(0, 0)
    expect(slopes.flicker.psd).toBeCloseTo(-1, 0)
    expect(slopes.walk.psd).toBeCloseTo(-2, 0)
    expect(Math.abs(slopes.white.adev + 0.5)).toBeLessThan(0.1)
    expect(Math.abs(slopes.flicker.adev)).toBeLessThan(0.15)
    expect(Math.abs(slopes.walk.adev - 0.5)).toBeLessThan(0.1)
    expect(logSlope([1, 10, 100], [1, 0.1, 0.01])).toBeCloseTo(-1, 12)
  })

  it('white noise of σ has Allan deviation σ/√m; a walk of σ has σ√((2m² + 1)/(6m))', () => {
    const y = noiseTrace('white', 4096, 1)
    expect(allanDeviation(y, 1)).toBeCloseTo(1.003, 3)
    expect(allanDeviation(y, 16)).toBeCloseTo(adevWhite(1, 16), 1)
    expect(adevWalk(1, 1)).toBeCloseTo(Math.sqrt(0.5), 12)
    expect(allanDeviation(noiseTrace('walk', 4096, 1), 1)).toBeCloseTo(0.715, 3)
    expect(allanDeviation(y, 4096)).toBeNull()
  })

  it('the qubit drift trace bottoms out near √3 w/r = 173 s', () => {
    expect(bestAveraging(2, 0.02)).toBeCloseTo(173.2, 1)
    expect(adevWhite(2, 100)).toBeCloseTo(0.2, 12)
    const c = allanCurve(noiseTrace('drift', 4096, 1))
    const best = c.reduce((a, b) => (b.adev < a.adev ? b : a))
    expect(best.tau).toBe(128)
    expect(best.adev).toBeCloseTo(0.232, 3)
    expect(c[0].adev).toBeCloseTo(2.006, 3)
  })
})
