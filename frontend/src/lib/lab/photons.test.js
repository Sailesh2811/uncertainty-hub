import { describe, it, expect } from 'vitest'
import {
  poissonSample, binomialSample, allClick, seededRng, SOURCE, heraldingRates, heraldingCounts, pumpForCar,
  grangier, grangierLaser, grangierCounts, sigmaFromFilter, dipWidthUm, overlapFromAngle, homScan, homRate, HOM,
  bellRate, correlation, bellTest, sOfVisibility, apparentVisibility, bellState, bellFidelity, tomographyRun, minEigen,
  LINEAR_CNOT_SUCCESS, cnotRate, qrngP1, minEntropy, vonNeumann, vonNeumannYield, qrngRun,
  hwpError, signalError, bb84Expected, bb84Run, qberLimit,
} from './photons.js'
import { homCoincidence, C_LIGHT } from '../optics/coherence.js'

const fix = (v, d) => v.toFixed(d)

describe('counting', () => {
  it('draws Poisson and binomial numbers with the right mean, and the same ones for the same seed', () => {
    const rng = seededRng(3)
    const small = Array.from({ length: 4000 }, () => poissonSample(4, rng))
    const big = Array.from({ length: 4000 }, () => poissonSample(400, rng))
    const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length
    const vari = (xs) => mean(xs.map((x) => (x - mean(xs)) ** 2))
    expect(mean(small)).toBeCloseTo(4, 0)
    expect(vari(small)).toBeCloseTo(4, 0)
    expect(mean(big) / 400).toBeCloseTo(1, 2)
    expect(vari(big) / 400).toBeCloseTo(1, 1)
    expect(poissonSample(0, rng)).toBe(0)
    const b = Array.from({ length: 2000 }, () => binomialSample(1000, 0.3, rng))
    expect(mean(b) / 300).toBeCloseTo(1, 2)
    expect(binomialSample(10, 1, rng)).toBe(10)
    const a = seededRng(9)
    const c = seededRng(9)
    expect(poissonSample(1e4, a)).toBe(poissonSample(1e4, c))
  })

  it('computes "all click" by inclusion and exclusion', () => {
    // One stream hitting both: P = 1 − e^−m. Independent streams: product.
    expect(allClick([{ mean: 0.3, hits: ['a', 'b'] }], ['a', 'b'])).toBeCloseTo(1 - Math.exp(-0.3), 12)
    const s = [{ mean: 0.2, hits: ['a'] }, { mean: 0.5, hits: ['b'] }]
    expect(allClick(s, ['a', 'b'])).toBeCloseTo((1 - Math.exp(-0.2)) * (1 - Math.exp(-0.5)), 12)
    expect(allClick(s, ['a'])).toBeCloseTo(1 - Math.exp(-0.2), 12)
  })
})

describe('the heralded source', () => {
  it('matches R η, R η η and N1 N2 τ at low power, and CAR ≈ 1/(Rτ)', () => {
    const r = heraldingRates(10)
    expect(r.R).toBe(1e6)
    expect(fix(r.mu, 4)).toBe('0.0020')
    expect(r.N1 / (r.R * SOURCE.etaH)).toBeCloseTo(1, 2)
    expect(r.N2 / (r.R * SOURCE.etaI)).toBeCloseTo(1, 2)
    expect(r.trueC / (r.R * SOURCE.etaH * SOURCE.etaI)).toBeCloseTo(1, 2)
    expect(fix(r.acc, 1)).toBe('100.4')
    expect([fix(r.car, 1), fix(heraldingRates(100).car, 1)]).toEqual(['497.6', '49.8'])
    expect(r.car * r.R * SOURCE.tau).toBeCloseTo(1, 1)
    expect(fix(r.multiPair * 1e6, 2)).toBe('2.00')
    expect(pumpForCar(100)).toBeCloseTo(50, 9)
    // Klyshko recovers the efficiencies from the exact rates.
    expect([fix(r.etaH, 2), fix(r.etaI, 2)]).toEqual(['0.25', '0.20'])
  })

  it('gives the seeded counts the lab and chapter quote', () => {
    const c = heraldingCounts(10)
    expect([c.n1, c.n2, c.nc]).toEqual([250921, 200963, 50047])
    expect([fix(c.acc, 1), fix(c.trueC, 0), fix(c.car, 0), fix(c.etaH, 3), fix(c.etaI, 3), fix(c.Rest / 1e6, 2)])
      .toEqual(['100.9', '49946', '495', '0.249', '0.199', '1.01'])
    expect(fix(heraldingCounts(100).car, 0)).toBe('50')
  })
})

describe('Grangier', () => {
  it('gives α near 1.7 μ for heralded pairs and exactly 1 for a laser', () => {
    const g10 = grangier(10)
    const g100 = grangier(100)
    expect([fix(g10.alpha, 5), fix(g100.alpha, 4)]).toEqual(['0.00352', '0.0342'])
    expect([fix(g10.alpha / g10.mu, 2), fix(g100.alpha / g100.mu, 2)]).toEqual(['1.76', '1.71'])
    expect(grangierLaser(0.01).alpha).toBeCloseTo(1, 8)
    expect(grangierLaser(1).alpha).toBeCloseTo(1, 8)
  })

  it('reads α and its error from seeded counts', () => {
    const c = grangierCounts(10)
    expect([c.nh, c.nha, c.nhb, c.nhab]).toEqual([2505901, 250896, 250310, 86])
    expect([fix(c.alpha, 4), fix(c.sigma, 4), fix(c.sigma / c.alpha, 3)]).toEqual(['0.0034', '0.0004', '0.108'])
    expect(c.below).toBeGreaterThan(2600)
    expect(Math.round(c.below / 100) * 100).toBe(2700)
    const d = grangierCounts(100)
    expect([fix(d.alpha, 4), fix(d.sigma, 4)]).toEqual(['0.0341', '0.0004'])
  })
})

describe('Hong-Ou-Mandel', () => {
  it('turns a filter into a photon length and a dip width', () => {
    const dNu = (C_LIGHT * 3e-9) / (810e-9) ** 2
    expect(fix(dNu / 1e12, 2)).toBe('1.37')
    expect(fix(sigmaFromFilter(3e-9) * 1e15, 0)).toBe('137')
    expect(fix(4 * Math.sqrt(Math.LN2), 2)).toBe('3.33')
    expect(fix(4 * Math.sqrt(Math.LN2) * sigmaFromFilter(3e-9) * 1e15, 0)).toBe('455')
    expect([1e-9, 3e-9, 10e-9].map((d) => fix(dipWidthUm(d), 1))).toEqual(['409.4', '136.5', '40.9'])
    expect(fix(dipWidthUm(3e-9) / dipWidthUm(10e-9), 2)).toBe('3.33')
  })

  it('uses the Optical Coherence curve, with D = cos²θ', () => {
    expect(homRate(1e6)).toBeCloseTo(HOM.pairs + HOM.acc, 6)
    expect(homRate(0)).toBeCloseTo(HOM.acc, 9)
    expect(homRate(0, { thetaDeg: 45 })).toBeCloseTo(2 * HOM.pairs * homCoincidence(0, 1, 0.5) + HOM.acc, 9)
    expect([fix(overlapFromAngle(20), 3), fix(overlapFromAngle(30), 2), fix(Math.cos(Math.PI / 6), 2)]).toEqual(['0.883', '0.75', '0.87'])
  })

  it('reads visibility and width from a seeded scan', () => {
    const s = homScan({ dLambda: 3e-9 })
    expect([s.base, s.min, s.xMin, fix(s.visibility, 3), fix(s.width, 1)]).toEqual([20202, 52, 0, '0.997', '137.5'])
    expect([fix(homScan({ dLambda: 3e-9, thetaDeg: 20 }).visibility, 3), homScan({ dLambda: 3e-9, thetaDeg: 20 }).min]).toEqual(['0.881', 2405])
    expect(fix(homScan({ dLambda: 3e-9, thetaDeg: 45 }).visibility, 3)).toBe('0.501')
    expect([fix(homScan({ dLambda: 10e-9 }).width, 1), fix(homScan({ dLambda: 1e-9 }).width, 1)]).toEqual(['41.4', '412.6'])
    expect(homScan({ dLambda: 3e-9, thetaDeg: 90 }).visibility).toBeLessThan(0.1)
  })
})

describe('the Bell test', () => {
  it('gives ¼[1 + V cos 2(a − b)] and S = 2√2 V', () => {
    expect(bellRate(0, 0, { bell: { pairs: 4, T: 1 } })).toBeCloseTo(2, 12)
    expect(bellRate(0, 90, { bell: { pairs: 4, T: 1 } })).toBeCloseTo(0, 12)
    expect([1, 0.95, 0.75, 0.7].map((V) => fix(sOfVisibility(V), 3))).toEqual(['2.828', '2.687', '2.121', '1.980'])
    expect(fix(1 / Math.SQRT2, 3)).toBe('0.707')
    expect(fix(0.95 / Math.SQRT2, 4)).toBe('0.6718')
    expect(fix(apparentVisibility(0.95, 300), 3)).toBe('0.731')
  })

  it('computes a correlation and its error from four counts', () => {
    const c = correlation([16842, 3347, 3280, 16694])
    expect([16842 + 3347 + 3280 + 16694, 16842 + 16694 - 3347 - 3280]).toEqual([40163, 26909])
    expect(fix(c.E, 4)).toBe('0.6700')
    expect(c.sigma).toBeGreaterThan(0)
    expect(correlation([10, 0, 0, 10]).E).toBe(1)
  })

  it('reproduces the seeded runs the chapter and lab quote', () => {
    const b = bellTest({ V: 0.95 })
    expect(b.runs[0].counts).toEqual([16842, 3347, 3280, 16694])
    expect(b.raw.E.map((e) => fix(e, 4))).toEqual(['0.6700', '-0.6632', '0.6688', '0.6734'])
    expect([fix(b.raw.value, 3), fix(b.raw.sigma, 3), fix(b.raw.sigmas, 1)]).toEqual(['2.675', '0.007', '90.8'])
    const n = bellTest({ V: 0.95, acc: 300 })
    expect([fix(n.raw.value, 3), fix(n.raw.sigma, 3), fix(n.raw.sigmas, 1), fix(n.corrected.value, 3), fix(n.corrected.sigma, 3)])
      .toEqual(['2.055', '0.008', '7.3', '2.672', '0.010'])
    const w = bellTest({ V: 0.7 })
    expect([fix(w.raw.value, 3), fix(w.raw.sigma, 3), fix(w.raw.sigmas, 1)]).toEqual(['1.966', '0.009', '-3.9'])
    const m = bellTest({ V: 0.75, acc: 100 })
    expect([fix(m.raw.value, 3), fix(m.corrected.value, 3)]).toEqual(['1.915', '2.107'])
  })
})

describe('tomography', () => {
  it('starts from a source of fidelity (1 + 3V)/4', () => {
    expect(fix(bellFidelity(0.95), 4)).toBe('0.9625')
    expect(minEigen(bellState(0.95))).toBeCloseTo(0.0125, 9)
  })

  it('gives a negative eigenvalue from linear inversion and a state from maximum likelihood', () => {
    const t = tomographyRun({ V: 0.95, shots: 200 })
    expect(Object.keys(t.counts)).toHaveLength(9)
    expect(Object.values(t.counts).flat()).toHaveLength(36)
    expect(Object.values(t.counts).flat().reduce((s, x) => s + x, 0)).toBe(1800)
    expect([fix(t.truth.fidelity, 4), fix(t.linear.fidelity, 4), fix(t.linear.minEigen, 4), fix(t.closest.fidelity, 4), fix(t.mle.fidelity, 4)])
      .toEqual(['0.9625', '0.9675', '-0.0244', '0.9535', '0.9660'])
    expect(t.mle.minEigen).toBeGreaterThanOrEqual(-1e-9)
    expect(t.closest.minEigen).toBeGreaterThanOrEqual(-1e-9)
    expect(fix(tomographyRun({ V: 0.95, shots: 50 }).linear.minEigen, 4)).toBe('-0.1229')
    expect(fix(tomographyRun({ V: 0.95, shots: 1000 }).linear.minEigen, 4)).toBe('-0.0076')
    expect(fix(tomographyRun({ V: 1, shots: 1000 }).linear.minEigen, 4)).toBe('-0.0204')
  })
})

describe('gates, random numbers and BB84', () => {
  it('gives the linear-optics CNOT one success in nine', () => {
    expect(fix(LINEAR_CNOT_SUCCESS * 100, 1)).toBe('11.1')
    expect(cnotRate(9000)).toBeCloseTo(1000, 9)
    expect(cnotRate(900)).toBeCloseTo(100, 9)
  })

  it('computes the bias, the min-entropy and both extractors', () => {
    expect(qrngP1()).toBe(0.5)
    expect(fix(qrngP1({ t: 0.55 }), 4)).toBe('0.4500')
    expect(fix(qrngP1({ etaB: 0.5 }), 4)).toBe('0.4545')
    expect([fix(minEntropy(0.45), 4), fix(minEntropy(0.4), 3), minEntropy(0.5)]).toEqual(['0.8625', '0.737', 1])
    expect(vonNeumann([0, 1, 1, 0, 0, 0, 1, 1, 1, 0])).toEqual([0, 1, 1])
    expect(vonNeumannYield(0.5)).toBe(0.25)
    const q = qrngRun({ t: 0.55 })
    expect([fix(q.fraction, 4), q.vnLength, fix(q.vnFraction, 4), q.toeplitz]).toEqual(['0.4531', 4934, '0.4964', 17183])
    expect([fix(20000 * 0.8625, 0), fix(2 * Math.log2(1e10), 1)]).toEqual(['17250', '66.4'])
    expect(qrngRun().toeplitz).toBe(19933)
  })

  it('turns a wave plate offset into a QBER, and a QBER into a key', () => {
    expect([2, 5, 10].map((t) => fix(hwpError(t) * 100, 2))).toEqual(['0.49', '3.02', '11.70'])
    expect(fix(Math.sin((5 * Math.PI) / 180) ** 2 * 100, 1)).toBe('0.8')
    expect(signalError(0, 1)).toBe(0.25)
    const e = bb84Expected()
    expect([fix(e.Q, 4), fix((0.5 * 1e-5) / e.Q * 100, 3)]).toEqual(['0.0952', '0.005'])
    expect(fix(qberLimit() * 100, 2)).toBe('9.81')
    expect(fix(qberLimit(1) * 100, 1)).toBe('11.0')
    const angle = (Math.asin(Math.sqrt(qberLimit())) * 180) / Math.PI / 2
    expect(fix(angle, 1)).toBe('9.1')
    const r2 = bb84Run({ thetaDeg: 2 })
    expect([r2.clicks, r2.sifted, r2.errors, fix(r2.qber * 100, 2), r2.secret]).toEqual([19161, 9658, 47, '0.49', 8731])
    const r5 = bb84Run({ thetaDeg: 5 })
    expect([fix(r5.qber * 100, 2), r5.secret]).toEqual(['3.01', 5589])
    const r10 = bb84Run({ thetaDeg: 10 })
    expect([fix(r10.qber * 100, 2), r10.secret]).toEqual(['11.69', 0])
    expect(fix(bb84Run({ f: 1 }).qber * 100, 2)).toBe('24.98')
  })
})
