import { describe, it, expect } from 'vitest'
import {
  E, C, H, KB, bandwidthOf, snrPower, dB, photonEnergy, photonEnergyEv, photonRate, responsivity, photocurrent,
  shotNoise, johnsonCurrent, quadrature, crossoverCurrent, noiseBudget, shotLimitedSnr, photonCounts, meanSd, nep,
  detectivity, johnsonNep, telegraphPsd, telegraphCorner, fractionUp, dwellTimes, telegraphTrace, switchesIn,
  trapRates, trapSumPsd, trapRipple, trapSumSlope, logSlope, logGrid, flickerPlusWhite, lockinGain, lockinBandwidth, si,
} from './classicalNoise.js'
import { johnsonVrms } from '../toolkit/statisticsNoise.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const rel = (a, b, tol = 1e-12) => expect(Math.abs(a - b) / Math.abs(b)).toBeLessThan(tol)

describe('constants and photodetection', () => {
  it('uses the exact SI constants', () => {
    expect(E).toBe(1.602176634e-19)
    expect(C).toBe(299792458)
    expect(H).toBe(6.62607015e-34)
    expect(KB).toBe(1.380649e-23)
  })

  it('photon energy is hc/λ: 0.800 eV at 1550 nm and 1.59 eV at 780 nm', () => {
    rel(photonEnergy(1550), (H * C) / 1550e-9)
    expect(photonEnergyEv(1550)).toBeCloseTo(0.79990, 4)
    expect(photonEnergyEv(780)).toBeCloseTo(1.5895, 4)
    expect(photonRate(1e-3, 1550)).toBeCloseTo(7.803e15, -12)
  })

  it('responsivity is ηe/hν, so proportional to η and to λ', () => {
    expect(responsivity(1, 1550)).toBeCloseTo(1.2502, 4)
    expect(responsivity(0.8, 1550)).toBeCloseTo(1.0001, 4)
    expect(responsivity(0.9, 780)).toBeCloseTo(0.5662, 4)
    rel(responsivity(0.8, 1550) / responsivity(0.8, 775), 2)
    rel(photocurrent(1e-3, 0.8, 1550), responsivity(0.8, 1550) * 1e-3)
    // One electron per photon times η: I = η e Ṅ.
    rel(photocurrent(1e-3, 0.8, 1550), 0.8 * E * photonRate(1e-3, 1550))
  })
})

describe('shot and Johnson noise', () => {
  it('shot noise is √(2eIΔf): 17.9 nA for 1 mA in 1 MHz, 0.566 nA for 1 µA', () => {
    expect(shotNoise(1e-3, 1e6)).toBeCloseTo(1.790e-8, 10)
    expect(shotNoise(1e-6, 1e6)).toBeCloseTo(5.661e-10, 12)
  })

  it('Johnson current is the Statistics and Noise voltage divided by R', () => {
    rel(johnsonCurrent(300, 1e3, 1e6), johnsonVrms(300, 1e3, 1e6) / 1e3)
    expect(johnsonCurrent(300, 1e3, 1e6)).toBeCloseTo(4.070e-9, 11)
    expect(johnsonCurrent(300, 1e6, 1e6)).toBeCloseTo(1.287e-10, 12)
  })

  it('the crossover current 2kT/(eR) is where the two are equal', () => {
    expect(crossoverCurrent(300, 1e3)).toBeCloseTo(5.170e-5, 7)
    expect(crossoverCurrent(300, 1e6)).toBeCloseTo(5.170e-8, 10)
    expect(crossoverCurrent(4, 1e3)).toBeCloseTo(6.894e-7, 9)
    const i = crossoverCurrent(300, 1e3)
    rel(shotNoise(i, 1e6), johnsonCurrent(300, 1e3, 1e6), 1e-12)
  })

  it('independent noises add in quadrature', () => {
    close(quadrature(3, 4), 5)
    close(quadrature(), 0)
  })

  it('the budget names the dominant term and gives the SNR', () => {
    const lo = noiseBudget({ powerW: 1e-6, eta: 0.8, lambdaNm: 1550, ohms: 1e3, tK: 300, bandwidthHz: 1e6 })
    expect(lo.dominant).toBe('johnson')
    expect(lo.total).toBeCloseTo(4.110e-9, 11)
    expect(lo.snrDb).toBeCloseTo(47.73, 2)
    const hi = noiseBudget({ powerW: 1e-6, eta: 0.8, lambdaNm: 1550, ohms: 1e6, tK: 300, bandwidthHz: 1e6 })
    expect(hi.dominant).toBe('shot')
    expect(hi.snrDb).toBeCloseTo(64.72, 2)
    const cold = noiseBudget({ powerW: 1e-6, eta: 0.8, lambdaNm: 1550, ohms: 1e3, tK: 4, bandwidthHz: 1e6 })
    expect(cold.dominant).toBe('shot')
    // Dark current adds shot noise of its own.
    const dark = noiseBudget({ powerW: 1e-6, eta: 0.8, lambdaNm: 1550, ohms: 1e6, tK: 300, bandwidthHz: 1e6, darkA: 1e-6 })
    rel(dark.shot, shotNoise(dark.signal + 1e-6, 1e6))
  })

  it('the shot-limited SNR is I/(2eΔf): 64.9 dB for 1 µA, 94.9 dB for 1 mA, in 1 MHz', () => {
    rel(shotLimitedSnr(1e-6, 1e6), snrPower(1e-6, shotNoise(1e-6, 1e6)))
    expect(dB(shotLimitedSnr(photocurrent(1e-6, 0.8, 1550), 1e6))).toBeCloseTo(64.94, 2)
    expect(dB(shotLimitedSnr(1e-3, 1e6))).toBeCloseTo(94.94, 2)
  })

  it('averaging for τ gives a bandwidth 1/(2τ)', () => {
    close(bandwidthOf(1e-3), 500)
    close(bandwidthOf(0.1), 5)
  })

  it('seeded photon counts have a spread of about √N', () => {
    const a = meanSd(photonCounts(100, 2000, 1))
    expect(a.mean.toFixed(2)).toBe('99.96')
    expect(a.sd.toFixed(2)).toBe('10.02')
    const b = meanSd(photonCounts(1000, 2000, 1))
    expect(b.sd.toFixed(2)).toBe('31.92')
    expect(photonCounts(100, 50, 7)).toEqual(photonCounts(100, 50, 7))
  })
})

describe('noise equivalent power', () => {
  it('Johnson-limited NEP is 4.07 pW/√Hz on 1 kΩ and 0.129 pW/√Hz on 1 MΩ', () => {
    expect(johnsonNep(300, 1e3, 1)).toBeCloseTo(4.070e-12, 14)
    expect(johnsonNep(300, 1e6, 1)).toBeCloseTo(1.287e-13, 15)
    rel(nep(4e-12, 2), 2e-12)
    expect(detectivity(0.01, johnsonNep(300, 1e3, 1))).toBeCloseTo(2.457e10, -7)
  })
})

describe('telegraph and 1/f noise', () => {
  const t = { up: 100, down: 300 }

  it('a telegraph signal is a Lorentzian with corner (γu + γd)/2π', () => {
    expect(telegraphCorner(t)).toBeCloseTo(63.66, 2)
    close(fractionUp(t), 0.25)
    close(dwellTimes(t).up, 1 / 300)
    close(dwellTimes(t).down, 1 / 100)
    close(telegraphPsd(0, t), 0.001875)
    close(telegraphPsd(telegraphCorner(t), t), 0.0009375)
    // Above the corner it falls as 1/f².
    expect(logSlope([1e4, 1e5], [telegraphPsd(1e4, t), telegraphPsd(1e5, t)])).toBeCloseTo(-2, 2)
  })

  it('the spectrum integrates to the variance Δ² p(1 − p)', () => {
    const f = logGrid(1e-3, 1e7, 4000)
    let area = 0
    for (let i = 1; i < f.length; i += 1) area += 0.5 * (telegraphPsd(f[i], t) + telegraphPsd(f[i - 1], t)) * (f[i] - f[i - 1])
    expect(area).toBeCloseTo(0.25 * 0.75, 3)
  })

  it('the seeded trace spends about a quarter of its time up', () => {
    const tr = telegraphTrace(t, 20000, 1e-4, 1)
    expect((tr.reduce((s, x) => s + x, 0) / tr.length).toFixed(3)).toBe('0.239')
    expect(switchesIn(tr)).toBe(284)
  })

  it('traps spread evenly in log rate sum to 1/f (McWhorter)', () => {
    expect(trapRates(5, 1, 1e4).map((g) => Math.round(g))).toEqual([1, 10, 100, 1000, 10000])
    close(trapSumPsd(10, [100]), telegraphPsd(10, { up: 50, down: 50 }))
    expect(trapRipple(trapRates(1, 1, 1e4), 1, 1e4).toFixed(2)).toBe('5.05')
    expect(trapRipple(trapRates(3, 1, 1e4), 1, 1e4).toFixed(2)).toBe('2.61')
    expect(trapRipple(trapRates(5, 1, 1e4), 1, 1e4).toFixed(2)).toBe('1.12')
    expect(trapRipple(trapRates(9, 1, 1e4), 1, 1e4).toFixed(2)).toBe('1.03')
    expect(trapSumSlope(trapRates(9, 1, 1e4), 1, 1e4)).toBeCloseTo(-1, 2)
  })

  it('a lock-in moves the signal above the 1/f corner', () => {
    close(flickerPlusWhite(1e3, 1, 1e3), 2)
    expect(lockinGain(1, 1e4, 1e3)).toBeCloseTo(30.17, 2)
    expect(lockinGain(1, 100, 1e3)).toBeCloseTo(9.54, 2)
    close(lockinBandwidth(0.1), 2.5)
  })
})

describe('formatting', () => {
  it('prints SI prefixes', () => {
    expect(si(51.7e-6, 'A')).toBe('51.7 µA')
    expect(si(5.66e-8, 'A')).toBe('56.6 nA')
    expect(si(1.0002, 'A/W')).toBe('1 A/W')
    expect(si(0, 'A')).toBe('0 A')
  })
})
