import { describe, it, expect } from 'vitest'
import {
  coherentDist, thermalDist, fockDist, thin, meanOf, varianceOf, fano, g2, clickProbability, multiPhotonShare,
  measuredRate, darkProbability, hbt, quadrature, homodyne, withEfficiency, differenceVariance, homodyneSamples,
  sampleStats, heterodyne, heterodyneSamples, measuredSqueezing, squeezingLimit, etaNeeded, rFromDb, dbFromR,
  dbRelShot, fockQuadratureVariance, binomial, deg, fmt, photonRate, photocurrent, responsivity,
} from './photodetection.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const sum = (xs) => xs.reduce((s, x) => s + x, 0)

describe('from power to photons', () => {
  it('1 µW at 1550 nm is 7.80 × 10¹² photons per second; at η = 0.8 that is 1.00 µA', () => {
    expect(photonRate(1e-6, 1550e-9) / 1e12).toBeCloseTo(7.803, 3)
    expect(photocurrent(1e-6, 1550e-9, 0.8) * 1e6).toBeCloseTo(1.000, 3)
    expect(responsivity(1550e-9, 0.8)).toBeCloseTo(1.000, 3)
  })
})

describe('photon-number distributions', () => {
  it('are normalised and have the textbook moments', () => {
    for (const d of [coherentDist(3), thermalDist(1, 200), fockDist(4)]) close(sum(d), 1, 9)
    close(meanOf(coherentDist(3)), 3)
    close(varianceOf(coherentDist(3)), 3)
    close(g2(coherentDist(3)), 1)
    close(meanOf(thermalDist(1, 200)), 1)
    close(varianceOf(thermalDist(1, 200)), 2, 6)
    close(g2(thermalDist(1, 200)), 2, 6)
    close(g2(fockDist(4)), 0.75)
    expect(binomial(5, 2)).toBe(10)
  })

  it('binomial thinning keeps a coherent state Poisson and a thermal state thermal', () => {
    const t = thin(coherentDist(4), 0.25)
    coherentDist(1).slice(0, 15).forEach((p, n) => close(t[n], p, 12))
    const tt = thin(thermalDist(1, 200), 0.5)
    thermalDist(0.5, 200).slice(0, 15).forEach((p, n) => close(tt[n], p, 9))
  })

  it('a Fock state becomes binomial, and g2 is unchanged by loss for every state', () => {
    const t = thin(fockDist(2), 0.5)
    close(t[0], 0.25)
    close(t[1], 0.5)
    close(t[2], 0.25)
    close(fano(t), 0.5)
    for (const d of [fockDist(2), fockDist(5), coherentDist(2), thermalDist(1, 200)]) {
      for (const eta of [0.9, 0.5, 0.1]) close(g2(thin(d, eta)), g2(d), 6)
    }
  })
})

describe('click detectors, dark counts, dead time, HBT', () => {
  it('a click detector fires with probability η on one photon, and 1 − e^(−ημ) on a coherent state', () => {
    close(clickProbability(fockDist(1), 0.6), 0.6)
    close(clickProbability(coherentDist(2), 0.5), 1 - Math.exp(-1), 12)
    close(clickProbability(fockDist(0), 0.9, 1e-4), 1e-4)
  })

  it('multi-photon share, dark probability and dead time', () => {
    expect(multiPhotonShare(0.1)).toBeCloseTo(0.0492, 4)
    close(darkProbability(100, 1e-9), 1e-7, 15)
    close(measuredRate(1e6, 50e-9), 1e6 / 1.05)
    close(measuredRate(1e7, 50e-9), 1e7 / 1.5)
  })

  it('HBT: a single photon never coincides, a coherent state gives 1 even with dark counts', () => {
    expect(hbt(fockDist(1), 0.5).pc).toBe(0)
    expect(hbt(fockDist(1), 0.5, 1e-4).g2).toBeCloseTo(0.0008, 4)
    close(hbt(coherentDist(0.1), 0.5).g2, 1, 9)
    close(hbt(coherentDist(0.1), 0.5, 1e-4).g2, 1, 9)
    expect(hbt(thermalDist(0.1, 200), 0.5).g2).toBeCloseTo(1.9524, 4)
  })
})

describe('homodyne and heterodyne', () => {
  it('quadrature statistics', () => {
    close(quadrature({ kind: 'vacuum' }, 1.3).variance, 0.5)
    close(quadrature({ kind: 'coherent', alpha: 2, phase: 0 }, 0).mean, 2 * Math.SQRT2)
    close(quadrature({ kind: 'coherent', alpha: 2, phase: 0 }, deg(60)).mean, Math.SQRT2)
    close(quadrature({ kind: 'thermal', nbar: 1 }, 0.4).variance, 1.5)
    close(fockQuadratureVariance(1), 1.5)
    const sq = { kind: 'squeezed', r: rFromDb(10) }
    close(quadrature(sq, 0).variance, 0.05)
    close(quadrature(sq, Math.PI / 2).variance, 5)
    close(dbFromR(rFromDb(7)), 7)
    // Squeezing keeps the minimum uncertainty product.
    close(quadrature(sq, 0).variance * quadrature(sq, Math.PI / 2).variance, 0.25)
  })

  it('efficiency mixes in vacuum', () => {
    const e = withEfficiency({ mean: 2, variance: 0.05 }, 0.9)
    close(e.mean, 2 * Math.sqrt(0.9))
    close(e.variance, 0.9 * 0.05 + 0.05)
    close(homodyne({ kind: 'coherent', alpha: 2, phase: 0 }, 0, 0.81).mean, 0.9 * 2 * Math.SQRT2)
    close(homodyne({ kind: 'vacuum' }, 0, 0.3).variance, 0.5)
  })

  it('the vacuum difference count has the oscillator\'s own shot noise', () => {
    close(differenceVariance(0.5, 1e6), 1e6)
    close(differenceVariance(0.05, 1e6), 1e5)
  })

  it('seeded samples match the exact statistics', () => {
    const s = sampleStats(homodyneSamples({ kind: 'vacuum' }, 0, 1, 2000, 1))
    expect(Math.abs(s.variance - 0.5)).toBeLessThan(0.05)
    const q = sampleStats(homodyneSamples({ kind: 'squeezed', r: rFromDb(10) }, 0, 1, 2000, 1))
    expect(dbRelShot(q.variance)).toBeCloseTo(-9.91, 2)
    expect(homodyneSamples({ kind: 'vacuum' }, 0, 1, 5, 3)).toEqual(homodyneSamples({ kind: 'vacuum' }, 0, 1, 5, 3))
  })

  it('heterodyne adds one vacuum unit to each quadrature', () => {
    const v = heterodyne({ kind: 'vacuum' })
    close(v.x.variance, 1)
    close(v.p.variance, 1)
    expect(dbRelShot(1)).toBeCloseTo(3.01, 2)
    const s = heterodyne({ kind: 'squeezed', r: rFromDb(10) })
    close(s.x.variance, 0.55)
    close(s.p.variance, 5.5)
    expect(heterodyneSamples({ kind: 'vacuum' }, 1, 3, 2)).toHaveLength(3)
  })
})

describe('what loss does to squeezing', () => {
  it('measured squeezing, the limit, and the efficiency 15 dB needs', () => {
    expect(measuredSqueezing(10, 1).squeezed).toBeCloseTo(-10, 9)
    expect(measuredSqueezing(10, 0.9).squeezed).toBeCloseTo(-7.212, 3)
    expect(measuredSqueezing(10, 0.9).anti).toBeCloseTo(9.590, 3)
    expect(measuredSqueezing(20, 0.95).squeezed).toBeCloseTo(-12.255, 3)
    close(squeezingLimit(0.9), -10)
    expect(squeezingLimit(0.95)).toBeCloseTo(-13.010, 3)
    expect(etaNeeded(15)).toBeCloseTo(0.9684, 4)
    close(etaNeeded(10), 0.9)
  })

  it('formats with a real minus sign', () => {
    expect(fmt(-7.2125, 2)).toBe('−7.21')
    expect(fmt(-0.0001, 2)).toBe('0.00')
    expect(fmt(3.01, 1)).toBe('3.0')
  })
})
