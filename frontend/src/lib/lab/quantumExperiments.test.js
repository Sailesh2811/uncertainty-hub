import { describe, it, expect } from 'vitest'
import {
  H, E, C, ME, RINF, RH, H_OVER_E, HC_EV_NM, LAMBDA_C_PM,
  lineFit, xIntercept, zScore, toCsv, fitDemo, withError, zText,
  HG_LINES, METALS, photonEv, freqHz, thresholdNm, stoppingVoltage, photoReadings, fitPlanck,
  fhCurrent, fhReadings, fhPeaks, fitFranckHertz, HG_EXCITATION_EV, FH_OFFSET_V,
  balmerNm, balmerLimitNm, hydrogenLevelEv, gratingAngleDeg, lambdaFromAngle, balmerReadings, fitRydberg,
  comptonShiftPm, comptonReadings, fitCompton, photonKev, MO_KALPHA_PM,
  SEMICONDUCTORS, absorption, taucReadings, fitTauc, lambdaOfEv, benchSummary,
} from './quantumExperiments.js'
import { seededRng } from '../toolkit/probability.js'
import { gaussian } from '../toolkit/statisticsNoise.js'

describe('constants', () => {
  it('derives h/e, hc, the hydrogen Rydberg constant and the Compton wavelength from the SI values', () => {
    expect(H_OVER_E).toBeCloseTo(4.135667696e-15, 23)
    expect(HC_EV_NM).toBeCloseTo(1239.84198, 4)
    expect(RH / RINF).toBeCloseTo(1 / (1 + ME / 1.67262192369e-27), 12)
    expect(RH).toBeCloseTo(10967758.34, 1)
    expect(LAMBDA_C_PM).toBeCloseTo((H / (ME * C)) * 1e12, 12)
    expect(LAMBDA_C_PM).toBeCloseTo(2.42631, 5)
    expect(E).toBe(1.602176634e-19)
  })
})

describe('lineFit', () => {
  it('reproduces the textbook formulas on a small hand example', () => {
    const f = lineFit([1, 2, 3, 4], [2.1, 3.9, 6.2, 7.8])
    expect(f.slope).toBeCloseTo(1.94, 12)
    expect(f.intercept).toBeCloseTo(0.15, 12)
    // Residuals 0.01, −0.13, 0.23, −0.11: s² = 0.082/2.
    expect(f.slopeSe).toBeCloseTo(Math.sqrt(0.041 / 5), 12)
    expect(f.interceptSe).toBeCloseTo(Math.sqrt(0.041 * (1 / 4 + 6.25 / 5)), 12)
  })

  it('is exact on a perfect line, with zero error', () => {
    const f = lineFit([0, 1, 2, 3], [1, 3, 5, 7])
    expect(f.slope).toBeCloseTo(2, 12)
    expect(f.slopeSe).toBeCloseTo(0, 12)
    expect(f.r2).toBeCloseTo(1, 12)
  })

  it('gives slope errors that cover the truth about 68% of the time over many runs', () => {
    let inside = 0
    const runs = 2000
    const rng = seededRng(5)
    for (let k = 0; k < runs; k += 1) {
      const xs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
      const ys = xs.map((x) => 2 * x + 1 + gaussian(rng))
      const f = lineFit(xs, ys)
      if (Math.abs(f.slope - 2) <= f.slopeSe) inside += 1
    }
    // A t-distribution with 8 degrees of freedom puts about 65% within one SE.
    expect(inside / runs).toBeGreaterThan(0.6)
    expect(inside / runs).toBeLessThan(0.7)
  })

  it('finds where a line meets the axis, with an error that includes the covariance', () => {
    const f = lineFit([1.474, 1.524], [1.125, 2.25])
    expect(f.slope).toBeCloseTo(22.5, 9)
    expect(xIntercept(f).x0).toBeCloseTo(1.424, 9)
    // Monte Carlo check of the propagated error on a noisy line.
    const rng = seededRng(3)
    const xs = [1.45, 1.5, 1.55, 1.6, 1.65, 1.7]
    const x0s = []
    let se = 0
    for (let k = 0; k < 3000; k += 1) {
      const fit = lineFit(xs, xs.map((x) => 22.5 * (x - 1.424) + 0.1 * gaussian(rng)))
      const r = xIntercept(fit)
      x0s.push(r.x0)
      se += r.se
    }
    const mean = x0s.reduce((a, b) => a + b, 0) / x0s.length
    const sd = Math.sqrt(x0s.reduce((a, b) => a + (b - mean) ** 2, 0) / x0s.length)
    expect(mean).toBeCloseTo(1.424, 3)
    expect(se / 3000 / sd).toBeGreaterThan(0.85)
    expect(se / 3000 / sd).toBeLessThan(1.15)
  })

  it('writes z, results with errors and CSV the way the chapter does', () => {
    expect(zScore(6.66, 0.1, 6.626)).toBeCloseTo(0.34, 9)
    expect(zText(-2.012)).toBe('−2.0')
    expect(zText(0.34)).toBe('0.3')
    expect(withError(6.6596e-34, 9.74e-36, { exp: -34, unit: 'J s' })).toBe('(6.66 ± 0.10) × 10⁻³⁴ J s')
    expect(withError(2.1412, 0.041, { unit: 'eV' })).toBe('2.14 ± 0.04 eV')
    expect(toCsv(['a', 'b'], [[1, null], [2, 3]])).toBe('a,b\n1,\n2,3')
  })

  it('the first figure: more readings, a smaller error (seed 9, σ = 1)', () => {
    const at = (n) => fitDemo(1, n, 9).fit
    expect(at(5).slope.toFixed(2)).toBe('1.83')
    expect(at(5).slopeSe.toFixed(2)).toBe('0.14')
    expect(at(10).slope.toFixed(2)).toBe('1.94')
    expect(at(10).slopeSe.toFixed(2)).toBe('0.10')
    expect(at(20).slope.toFixed(2)).toBe('1.97')
    expect(at(20).slopeSe.toFixed(2)).toBe('0.08')
    for (const s of [0.5, 1, 2]) {
      expect(fitDemo(s, 10, 9).fit.slopeSe).toBeLessThan(fitDemo(s, 5, 9).fit.slopeSe)
      expect(fitDemo(s, 20, 9).fit.slopeSe).toBeLessThan(fitDemo(s, 10, 9).fit.slopeSe)
    }
  })
})

describe('the photoelectric effect', () => {
  it('has the lamp lines and thresholds the chapter quotes', () => {
    expect(HG_LINES.map((l) => photonEv(l).toFixed(3))).toEqual(['3.397', '3.064', '2.845', '2.270', '2.149'])
    expect(thresholdNm(METALS.cs.phi).toFixed(0)).toBe('579')
    expect(thresholdNm(METALS.zn.phi).toFixed(0)).toBe('286')
    expect(stoppingVoltage(404.656, 2.14)).toBeCloseTo(0.924, 3)
    expect(stoppingVoltage(546.074, 2.14)).toBeCloseTo(0.130, 3)
    expect(stoppingVoltage(576.96, 2.36)).toBeNull()
  })

  it('recovers h exactly from noiseless voltages', () => {
    const r = fitPlanck(photoReadings({ metal: 'cs', seed: 1, sigma: 0 }))
    expect(r.h / H).toBeCloseTo(1, 3)
    // Readings are rounded to 1 mV, so φ comes back to the nearest few mV.
    expect(r.phi).toBeCloseTo(2.14, 2)
  })

  it('seed 1 on caesium and sodium gives the numbers in the chapter and the steps', () => {
    const cs = photoReadings({ metal: 'cs', seed: 1 })
    expect(cs.map((r) => r.vs)).toEqual([1.276, 0.946, 0.704, 0.127, 0.035])
    const r = fitPlanck(cs)
    expect(withError(r.h, r.hSe, { exp: -34, unit: 'J s' })).toBe('(6.66 ± 0.10) × 10⁻³⁴ J s')
    expect(withError(r.phi, r.phiSe, { unit: 'eV' })).toBe('2.14 ± 0.04 eV')
    expect(zText(zScore(r.h, r.hSe, H))).toBe('0.3')
    const na = fitPlanck(photoReadings({ metal: 'na', seed: 1 }))
    expect(na.points).toBe(3)
    expect(withError(na.h, na.hSe, { exp: -34, unit: 'J s' })).toBe('(6.84 ± 0.20) × 10⁻³⁴ J s')
    expect(zText(zScore(na.h, na.hSe, H))).toBe('1.1')
    expect(fitPlanck(photoReadings({ metal: 'zn', seed: 1 }))).toBeNull()
  })

  it('never records a negative stopping voltage', () => {
    for (let seed = 1; seed < 40; seed += 1) {
      for (const r of photoReadings({ metal: 'cs', seed })) expect(r.vs).toBeGreaterThanOrEqual(0)
    }
  })
})

describe('Franck-Hertz', () => {
  it('puts the model maxima exactly at U₀ + nE₁', () => {
    const fine = []
    for (let i = 0; i <= 30000; i += 1) fine.push({ U: i / 1000, I: fhCurrent(i / 1000) })
    const peaks = fhPeaks(fine)
    expect(peaks).toHaveLength(5)
    peaks.forEach((p, i) => expect(p).toBeCloseTo(FH_OFFSET_V + (i + 1) * HG_EXCITATION_EV, 2))
    expect(fhCurrent(1.5)).toBe(0)
  })

  it('is continuous, with no jump where the envelope is blended', () => {
    let worst = 0
    for (let i = 1; i <= 30000; i += 1) worst = Math.max(worst, Math.abs(fhCurrent(i / 1000) - fhCurrent((i - 1) / 1000)))
    expect(worst).toBeLessThan(0.5)
  })

  it('seed 1 gives the maxima, spacing and line quoted', () => {
    const peaks = fhPeaks(fhReadings({ seed: 1 }))
    expect(peaks.map((p) => p.toFixed(2))).toEqual(['6.93', '11.77', '16.66', '21.52', '26.44'])
    const r = fitFranckHertz(peaks)
    expect(withError(r.e1, r.e1Se, { digits: 3, unit: 'eV' })).toBe('4.876 ± 0.007 eV')
    expect(r.lineNm.toFixed(1)).toBe('254.3')
    expect(zText(zScore(r.e1, r.e1Se, HG_EXCITATION_EV))).toBe('−1.5')
    expect(lambdaOfEv(HG_EXCITATION_EV).toFixed(1)).toBe('253.8')
  })

  it('finds five maxima, numbered from the first, on many seeds, and no bias in the spacing on average', () => {
    let sum = 0
    for (let seed = 1; seed <= 30; seed += 1) {
      const p = fhPeaks(fhReadings({ seed }))
      expect(p).toHaveLength(5)
      expect(p[0]).toBeGreaterThan(6.5)
      expect(p[0]).toBeLessThan(7.3)
      sum += fitFranckHertz(p).e1
    }
    expect(sum / 30).toBeCloseTo(HG_EXCITATION_EV, 2)
  })
})

describe('the Balmer lines', () => {
  it('has the wavelengths, levels and angles the chapter quotes', () => {
    expect([3, 4, 5, 6].map((n) => balmerNm(n).toFixed(2))).toEqual(['656.47', '486.27', '434.17', '410.29'])
    expect(balmerLimitNm().toFixed(1)).toBe('364.7')
    expect(hydrogenLevelEv(2).toFixed(2)).toBe('-3.40')
    expect((hydrogenLevelEv(3) - hydrogenLevelEv(2)).toFixed(3)).toBe('1.889')
    expect((hydrogenLevelEv(4) - hydrogenLevelEv(2)).toFixed(2)).toBe('2.55')
    expect(gratingAngleDeg(balmerNm(3), 600).toFixed(2)).toBe('23.20')
    expect(lambdaFromAngle(23.2, 600).toFixed(1)).toBe('656.6')
    expect((RH * (0.25 - 1 / 9)).toPrecision(5)).toBe('1.5233e+6')
  })

  it('seed 1 gives the Rydberg constants quoted, and the finer grating the smaller error', () => {
    const r6 = fitRydberg(balmerReadings({ linesPerMm: 600, seed: 1 }))
    const r12 = fitRydberg(balmerReadings({ linesPerMm: 1200, seed: 1 }))
    expect(balmerReadings({ linesPerMm: 600, seed: 1 })[0].theta.toFixed(2)).toBe('23.22')
    expect(balmerReadings({ linesPerMm: 1200, seed: 1 })[0].theta.toFixed(2)).toBe('52.00')
    expect(withError(r6.r, r6.rSe, { exp: 7, digits: 4, unit: 'per m' })).toBe('(1.0990 ± 0.0025) × 10⁷ per m')
    expect(withError(r12.r, r12.rSe, { exp: 7, digits: 4, unit: 'per m' })).toBe('(1.0977 ± 0.0010) × 10⁷ per m')
    expect(zText(zScore(r6.r, r6.rSe, RH))).toBe('0.9')
    expect(r12.rSe).toBeLessThan(r6.rSe)
  })
})

describe('Compton scattering', () => {
  it('has the shifts and energies quoted', () => {
    expect(comptonShiftPm(90).toFixed(3)).toBe('2.426')
    expect(comptonShiftPm(180).toFixed(3)).toBe('4.853')
    expect(comptonShiftPm(0)).toBeCloseTo(0, 12)
    expect((MO_KALPHA_PM + comptonShiftPm(90)).toFixed(2)).toBe('73.50')
    expect(photonKev(MO_KALPHA_PM).toFixed(2)).toBe('17.45')
    expect(photonKev(MO_KALPHA_PM + comptonShiftPm(90)).toFixed(2)).toBe('16.87')
    expect((photonKev(MO_KALPHA_PM) - photonKev(MO_KALPHA_PM + comptonShiftPm(90))).toFixed(2)).toBe('0.58')
  })

  it('seed 1 lands 2.0 standard errors low; seed 3 lands 0.7 low', () => {
    const r1 = fitCompton(comptonReadings({ seed: 1 }))
    expect(withError(r1.lambdaC, r1.lambdaCSe, { digits: 3, unit: 'pm' })).toBe('2.373 ± 0.027 pm')
    expect(zText(zScore(r1.lambdaC, r1.lambdaCSe, LAMBDA_C_PM))).toBe('−2.0')
    expect(withError(r1.h, r1.hSe, { exp: -34, unit: 'J s' })).toBe('(6.48 ± 0.07) × 10⁻³⁴ J s')
    const r3 = fitCompton(comptonReadings({ seed: 3 }))
    expect(withError(r3.lambdaC, r3.lambdaCSe, { digits: 3, unit: 'pm' })).toBe('2.402 ± 0.035 pm')
    expect(zText(zScore(r3.lambdaC, r3.lambdaCSe, LAMBDA_C_PM))).toBe('−0.7')
  })
})

describe('the band gap', () => {
  it('follows the Tauc form, zero below the gap', () => {
    expect(absorption(1.4, 1.424)).toBe(0)
    expect((absorption(1.474, 1.424) * 1.474) ** 2).toBeCloseTo(1.125, 9)
    expect((absorption(1.524, 1.424) * 1.524) ** 2).toBeCloseTo(2.25, 9)
    expect(lambdaOfEv(1.424).toFixed(1)).toBe('870.7')
  })

  it('recovers the gap from noiseless readings, for each material', () => {
    for (const [key, m] of Object.entries(SEMICONDUCTORS)) {
      const r = fitTauc(taucReadings({ material: key, seed: 1 }).map((p) => ({ ...p, y: (absorption(p.ev, m.eg) * p.ev) ** 2 })))
      expect(r.eg).toBeCloseTo(m.eg, 6)
    }
  })

  it('seed 1 gives the gaps quoted', () => {
    const g = fitTauc(taucReadings({ material: 'gaas', seed: 1 }))
    expect(g.points).toBe(17)
    expect(withError(g.eg, g.egSe, { digits: 3, unit: 'eV' })).toBe('1.431 ± 0.007 eV')
    expect(g.edgeNm.toFixed(0)).toBe('867')
    const p = fitTauc(taucReadings({ material: 'inp', seed: 1 }))
    expect(withError(p.eg, p.egSe, { digits: 3, unit: 'eV' })).toBe('1.351 ± 0.007 eV')
  })
})

describe('the five benches together', () => {
  it('seed 1 sits at the z values the chapter quotes, all within about two standard errors', () => {
    const rows = benchSummary(1)
    expect(rows.map((r) => zText(r.z))).toEqual(['0.3', '−1.5', '0.9', '−2.0', '1.0'])
    expect(rows.filter((r) => Math.abs(r.z) < 1)).toHaveLength(3)
    for (const r of rows) expect(Math.abs(r.z)).toBeLessThan(2.1)
  })

  it('each bench is unbiased over many seeds: the mean z is near 0 and its spread near 1', () => {
    const zs = { photo: [], fh: [], balmer: [], compton: [], gap: [] }
    for (let seed = 1; seed <= 60; seed += 1) for (const r of benchSummary(seed)) zs[r.key].push(r.z)
    for (const list of Object.values(zs)) {
      const mean = list.reduce((a, b) => a + b, 0) / list.length
      const sd = Math.sqrt(list.reduce((a, b) => a + (b - mean) ** 2, 0) / list.length)
      expect(Math.abs(mean)).toBeLessThan(0.6)
      expect(sd).toBeGreaterThan(0.6)
      expect(sd).toBeLessThan(2)
    }
  })

  it('a quiz example: 1.400 ± 0.010 against 1.424 is 2.4 standard errors low', () => {
    expect(zText(zScore(1.4, 0.01, 1.424))).toBe('−2.4')
    expect(freqHz(365.015) / 1e14).toBeCloseTo(8.2132, 3)
  })
})
