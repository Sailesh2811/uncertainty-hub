import { describe, it, expect } from 'vitest'
import {
  PLAN, sidebands, sidebandPowers, imageRejectionDb, gainFromDb, irrSmallDb, corrected, BENCH_MIXER, calibrate,
  adcRecord, demodulate, demodNoise,
  READOUT, transmission, iqPoints, separationOf, sigmaAt, overlapError, assignment, bestIntegration, shots,
  thermalDbmPerHz, johnsonDensityNv, johnsonVrms, noiseFigureDb, benchTrace, welch, lowBandExcess, spectrumSlope, cornerExcess,
  driftTrace, allanCurve, allanSlope,
  crossCorrelate, crossStderr, samplesFor, coherence, coherenceTimeNs, quantisation, fpgaLoad,
} from './rf.js'
import { dispersiveShift } from '../../components/chapters/figures/scMath.js'
import { bestAveraging } from '../toolkit/statisticsNoise.js'

const fix = (v, d) => v.toFixed(d)

describe('IQ modulation and the image', () => {
  it('puts the wanted tone at LO + IF and the image at LO − IF, and swaps them with the sign of Q', () => {
    const up = sidebands(PLAN, 1)
    const down = sidebands(PLAN, -1)
    expect([fix(up.wanted, 3), fix(up.image, 3)]).toEqual(['6.000', '5.800'])
    expect([fix(down.wanted, 3), fix(down.image, 3)]).toEqual(['5.800', '6.000'])
  })

  it('leaks no image from a perfect mixer, and a known image from the bench mixer', () => {
    const ideal = sidebandPowers(1, 0)
    expect(ideal.wanted).toBeCloseTo(1, 12)
    expect(ideal.image).toBeCloseTo(0, 12)
    const g = gainFromDb(BENCH_MIXER.gDb)
    expect(fix(g, 4)).toBe('1.0593')
    expect(fix(imageRejectionDb(g, 4), 1)).toBe('26.9')
    expect(fix(imageRejectionDb(g, 0), 1)).toBe('30.8')
    expect(fix(imageRejectionDb(1, 4), 1)).toBe('29.1')
    expect(fix(imageRejectionDb(1, 1), 1)).toBe('41.2')
    expect(fix(imageRejectionDb(gainFromDb(0.1), 1), 1)).toBe('39.6')
  })

  it('agrees with the small-error approximation 4/(ε² + δ²)', () => {
    for (const [gd, dd] of [[0.5, 4], [0.1, 1], [0, 2], [0.3, 0]]) {
      const g = gainFromDb(gd)
      expect(Math.abs(imageRejectionDb(g, dd) - irrSmallDb(g, dd))).toBeLessThan(0.3)
    }
  })

  it('cancels the image exactly with the inverse correction, and to 53 dB on a coarse grid', () => {
    const g = gainFromDb(BENCH_MIXER.gDb)
    expect(corrected(g, 4, 1 / g, -4).image).toBeCloseTo(0, 12)
    const best = calibrate(g, 4)
    expect([fix(best.cg, 2), fix(best.cPhi, 1), fix(best.irrDb, 1)]).toEqual(['0.94', '-4.0', '53.3'])
    expect(fix(corrected(g, 4, 0.95, -4).irrDb, 1)).toBe('50.1')
    expect(fix(corrected(g, 4, 1 / g, -3.5).irrDb, 1)).toBe('47.2')
  })
})

describe('digital demodulation', () => {
  it('recovers amplitude and phase exactly from a clean record', () => {
    const d = demodulate(adcRecord({ n: 1000, sigma: 0 }))
    expect([fix(d.I, 4), fix(d.Q, 4), fix(d.amp, 4), fix(d.phiDeg, 2)]).toEqual(['0.8660', '0.5000', '1.0000', '30.00'])
  })

  it('averages noise down as σ√(2/n)', () => {
    expect([100, 1000, 10000].map((n) => fix(demodNoise(1, n), 4))).toEqual(['0.1414', '0.0447', '0.0141'])
    const d = demodulate(adcRecord({ n: 1000, sigma: 1, seed: 1 }))
    expect([fix(d.amp, 3), fix(d.phiDeg, 1)]).toEqual(['1.005', '33.8'])
    // The scatter over many seeds matches σ√(2/n).
    const Is = Array.from({ length: 400 }, (_, s) => demodulate(adcRecord({ n: 1000, sigma: 1, seed: 100 + s })).I)
    const m = Is.reduce((a, b) => a + b, 0) / Is.length
    const sd = Math.sqrt(Is.reduce((a, b) => a + (b - m) ** 2, 0) / (Is.length - 1))
    expect(Math.abs(sd / demodNoise(1, 1000) - 1)).toBeLessThan(0.1)
  })
})

describe('dispersive readout in the IQ plane', () => {
  it('uses the Superconducting Chip shift and puts the two states on a circle', () => {
    const p = iqPoints()
    expect(p.chi).toBeCloseTo(Math.abs(dispersiveShift(READOUT.gMHz, READOUT.deltaMHz, READOUT.alphaMHz)), 12)
    expect(fix(p.chi, 3)).toBe('0.653')
    expect(p.p0.map((v) => fix(v, 3))).toEqual(['0.369', '-0.483'])
    expect(p.p1.map((v) => fix(v, 3))).toEqual(['0.369', '0.483'])
    expect(fix(p.separation, 3)).toBe('0.965')
    expect(p.separation).toBeCloseTo(separationOf((2 * p.chi) / READOUT.kappaMHz), 12)
    // Largest separation, 1, when 2χ = κ.
    expect(separationOf(1)).toBe(1)
    expect(transmission(0, 1)).toEqual([1, -0])
  })

  it('narrows the blobs as 1/√τ and gives the assignment fidelity', () => {
    expect([0.25, 1, 2, 4].map((t) => fix(sigmaAt(t), 3))).toEqual(['0.500', '0.250', '0.177', '0.125'])
    expect(fix(overlapError(0.965, 0.25) * 100, 2)).toBe('2.68')
    const at = (t) => fix(assignment(t).fidelity * 100, 2)
    expect([at(0.5), at(1), at(2), at(4), at(8)]).toEqual(['91.18', '96.85', '98.71', '98.07', '96.30'])
    const a1 = assignment(1)
    expect([fix(a1.p10 * 100, 2), fix(a1.p01 * 100, 2)]).toEqual(['2.68', '3.61'])
  })

  it('has a best integration time, longer for a longer T1', () => {
    const b = bestIntegration()
    expect([fix(b.tauUs, 2), fix(b.fidelity * 100, 2)]).toEqual(['2.14', '98.72'])
    const b2 = bestIntegration({ t1Us: 200 })
    expect([fix(b2.tauUs, 2), fix(b2.fidelity * 100, 2)]).toEqual(['2.80', '99.59'])
  })

  it('reproduces the fidelity with seeded single shots', () => {
    const s1 = shots(1)
    expect([s1.wrong0, s1.wrong1, fix(s1.fidelity * 100, 2)]).toEqual([30, 33, '96.85'])
    const s2 = shots(2)
    expect([s2.wrong0, s2.wrong1, fix(s2.fidelity * 100, 2)]).toEqual([5, 16, '98.95'])
    const s05 = shots(0.5)
    expect([s05.wrong0, s05.wrong1]).toEqual([78, 88])
  })
})

describe('noise spectra', () => {
  it('gives the thermal floor and the Johnson density of 50 Ω', () => {
    expect([300, 290, 4, 0.02].map((t) => fix(thermalDbmPerHz(t), 1))).toEqual(['-173.8', '-174.0', '-192.6', '-215.6'])
    expect([fix(johnsonDensityNv(300), 3), fix(johnsonDensityNv(4), 3)]).toEqual(['0.910', '0.105'])
    expect(fix(johnsonVrms(300, 50, 1e6) * 1e6, 3)).toBe('0.910')
    expect([2, 4, 40].map((t) => fix(noiseFigureDb(t), 3))).toEqual(['0.030', '0.059', '0.561'])
  })

  it('averages the Welch estimate down as 1/√segments', () => {
    const tr = benchTrace()
    const at = (s) => welch(tr, s)
    expect([1, 4, 16, 64].map((s) => fix(at(s).scatter, 2))).toEqual(['1.00', '0.49', '0.23', '0.14'])
    expect([1, 4, 16, 64].map((s) => fix(at(s).mean, 2))).toEqual(['2.07', '2.03', '2.01', '1.99'])
  })

  it('sees 1/f noise lift the low end of the spectrum', () => {
    const white = welch(benchTrace(), 16)
    const flick = welch(benchTrace({ flicker: 1 }), 16)
    expect([fix(lowBandExcess(white), 2), fix(lowBandExcess(flick), 2)]).toEqual(['0.86', '9.04'])
    expect([fix(spectrumSlope(white, 0.001, 0.01), 2), fix(spectrumSlope(flick, 0.001, 0.01), 2)]).toEqual(['0.10', '-0.64'])
    expect([fix(cornerExcess(100, 1e4), 0), fix(cornerExcess(5e7, 1e4), 4)]).toEqual(['101', '1.0002'])
  })

  it('finds white noise and a random walk in the Allan deviation of a drifting frequency', () => {
    const cur = allanCurve(driftTrace())
    const at = (tau) => cur.find((c) => c.tau === tau).adev
    expect([fix(at(1), 3), fix(at(64), 3), fix(at(512), 3)]).toEqual(['0.989', '0.143', '0.301'])
    const min = cur.reduce((a, b) => (b.adev < a.adev ? b : a))
    expect(min.tau).toBe(64)
    expect([fix(allanSlope(cur, 1, 16), 2), fix(allanSlope(cur, 128, 512), 2)]).toEqual(['-0.49', '0.40'])
    expect(fix(bestAveraging(1, 0.02), 1)).toBe('86.6')
  })
})

describe('correlation and coherence', () => {
  it('finds a signal 20 dB under the noise by cross-correlation', () => {
    const at = (n) => crossCorrelate({ n })
    expect([1e3, 1e4, 1e5, 1e6].map((n) => fix(at(n).cross, 4))).toEqual(['-0.0523', '0.0139', '0.0117', '0.0098'])
    expect([1e3, 1e4, 1e5, 1e6].map((n) => fix(crossStderr(n), 4))).toEqual(['0.0319', '0.0101', '0.0032', '0.0010'])
    expect(fix(at(1e6).auto, 3)).toBe('1.011')
    expect([samplesFor(1), samplesFor(5)]).toEqual([10202, 255050])
  })

  it('measures g1 of a 1 MHz oscillator by digital correlation', () => {
    const c = coherence()
    expect(c.map((x) => x.tauNs)).toEqual([0, 100, 320, 640])
    expect(c.map((x) => fix(x.measured, 3))).toEqual(['1.000', '0.731', '0.364', '0.128'])
    expect(c.map((x) => fix(x.theory, 3))).toEqual(['1.000', '0.730', '0.366', '0.134'])
    expect(fix(coherenceTimeNs(1), 0)).toBe('318')
  })

  it('states the converter and FPGA numbers', () => {
    expect([fix(quantisation(12).sineSnrDb, 1), fix(quantisation(14).sineSnrDb, 1)]).toEqual(['74.0', '86.0'])
    expect(fpgaLoad(8).samplesPerSecond).toBe(8e9)
    expect(fpgaLoad(1).samplesPerMicrosecond).toBe(1000)
  })
})
