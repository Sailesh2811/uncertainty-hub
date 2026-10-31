import { describe, it, expect } from 'vitest'
import {
  photonEV, dBm, ledPower, ledWidth, ledBandwidth, thresholdDensity, thresholdCurrent, slopeEfficiency,
  steadyPhotons, liPower, powerFromPhotons, rates, stepResponse, turnOnDelay, measuredDelay, relaxation,
  measuredRinging, linewidth, coherenceTime, coherenceLength, transientChirp, mzmTransfer, mzmField,
  mzmLevels, maxExtinction, constellation, isGray, erfc, Qf, serTheory, snrForSer, simulateSer, fromDb,
  bitRate, shannon, shannonSnr, dB, LASER,
} from './transmitters.js'

const fix = (v, d) => v.toFixed(d)

describe('LEDs', () => {
  it('give η(hν/q)I, a line 1.8 kT wide and a √3/(2πτ) bandwidth', () => {
    expect(fix(photonEV(850e-9), 3)).toBe('1.459')
    expect(fix(ledPower(0.05) * 1e3, 2)).toBe('1.46')
    expect(fix(ledWidth(300) * 1e9, 1)).toBe('27.1')
    expect(fix(ledWidth(350) * 1e9, 1)).toBe('31.6')
    expect(fix(ledWidth(300, 1300e-9) * 1e9, 1)).toBe('63.4')
    expect(fix(ledBandwidth() / 1e6, 0)).toBe('138')
  })
})

describe('the laser in steady state', () => {
  it('reaches threshold where gain equals loss', () => {
    const Nth = thresholdDensity()
    expect(LASER.gamma * LASER.A * (Nth - LASER.N0) * LASER.tauP).toBeCloseTo(1, 12)
    expect(fix(Nth / 1e24, 3)).toBe('1.784')
    expect(fix(thresholdCurrent() * 1e3, 2)).toBe('14.29')
  })

  it('has slope η0 hν/q and gives 3.77 mW (5.76 dBm) at 30 mA', () => {
    expect(fix(slopeEfficiency(), 3)).toBe('0.240')
    expect(fix(liPower(0.03) * 1e3, 2)).toBe('3.77')
    expect(fix(dBm(liPower(0.03) * 1e3), 2)).toBe('5.76')
    expect(liPower(0.01)).toBe(0)
    expect(fix(liPower(0.02) * 1e3, 2)).toBe('1.37')
    expect(fix(liPower(0.04) * 1e3, 2)).toBe('6.17')
    expect(fix(thresholdCurrent() * 1e3 + 5 / (slopeEfficiency()), 2)).toBe('35.13')
  })

  it('is a fixed point of the rate equations (without spontaneous emission)', () => {
    const L = { ...LASER, beta: 0 }
    const I = 0.03
    const [dN, dS] = rates(thresholdDensity(L), steadyPhotons(I, L), I, L)
    expect(Math.abs(dN) / (I / (1.602e-19 * L.V))).toBeLessThan(1e-12)
    expect(Math.abs(dS) * L.tauP / steadyPhotons(I, L)).toBeLessThan(1e-12)
    expect(powerFromPhotons(steadyPhotons(I, L), L)).toBeCloseTo(liPower(I, L), 12)
    expect(fix(steadyPhotons(I) / 1e20, 2)).toBe('5.88')
  })
})

describe('the rate equations in time', () => {
  it('settle to the LI power', () => {
    const run = stepResponse(0.02, 0.03, LASER, 10e-9)
    const end = run[run.length - 1].P
    expect(Math.abs(end - liPower(0.03)) / liPower(0.03)).toBeLessThan(0.01)
  })

  it('delay the light by about τn ln((I − Ib)/(I − Ith)), plus the photon build-up', () => {
    expect(fix(turnOnDelay(0, 0.03) * 1e9, 2)).toBe('1.29')
    expect(fix(turnOnDelay(0.01, 0.03) * 1e9, 2)).toBe('0.48')
    expect(turnOnDelay(0.02, 0.03)).toBe(0)
    const r0 = stepResponse(0, 0.03)
    const r10 = stepResponse(0.01, 0.03)
    expect(fix(measuredDelay(r0, 0.03) * 1e9, 2)).toBe('1.42')
    expect(fix(measuredDelay(r10, 0.03) * 1e9, 2)).toBe('0.61')
    // The simulated delay is the formula plus a short build-up, never less.
    for (const [b, d] of [[0, r0], [0.01, r10]]) {
      const extra = measuredDelay(d, 0.03) - turnOnDelay(b, 0.03)
      expect(extra).toBeGreaterThan(0.05e-9)
      expect(extra).toBeLessThan(0.2e-9)
    }
    expect(fix(Math.max(...r0.map((p) => p.P)) * 1e3, 2)).toBe('23.62')
  })

  it('ring at the small-signal frequency for small steps, slower for a step from zero', () => {
    expect(fix(relaxation(0.03).fR / 1e9, 2)).toBe('3.98')
    expect(fix(relaxation(0.04).fR / 1e9, 2)).toBe('5.09')
    expect(fix(Math.sqrt((0.04 - thresholdCurrent()) / (0.03 - thresholdCurrent())), 2)).toBe('1.28')
    const small = measuredRinging(stepResponse(0.028, 0.03))
    expect(Math.abs(small.f - relaxation(0.03).fR) / relaxation(0.03).fR).toBeLessThan(0.01)
    expect(fix(small.f / 1e9, 2)).toBe('3.98')
    expect(fix(measuredRinging(stepResponse(0, 0.03)).f / 1e9, 2)).toBe('3.48')
    expect(fix(measuredRinging(stepResponse(0.028, 0.04)).f / 1e9, 2)).toBe('5.07')
  })
})

describe('linewidth and chirp', () => {
  it('falls as 1/P and grows by 1 + α²', () => {
    const P = liPower(0.03)
    expect(fix(linewidth(P) / 1e6, 1)).toBe('10.6')
    expect(linewidth(4 * P)).toBeCloseTo(linewidth(P) / 4, 6)
    expect(linewidth(P, { ...LASER, alphaH: 5 }) / linewidth(P, { ...LASER, alphaH: 0 })).toBeCloseTo(26, 10)
    expect(fix(coherenceTime(linewidth(P)) * 1e9, 1)).toBe('30.2')
    expect(fix(coherenceLength(linewidth(P)), 1)).toBe('9.0')
    expect(fix(linewidth(4e-3) / 1e6, 2)).toBe('9.94')
    expect(fix(coherenceLength(linewidth(4e-3)), 1)).toBe('9.6')
    expect(fix(linewidth(4 * P) / 1e6, 1)).toBe('2.6')
  })

  it('chirps 9.55 GHz on a 1 to 4 mW edge in 50 ps', () => {
    expect(fix(transientChirp(2.5, 3 / 50e-12) / 1e9, 2)).toBe('9.55')
  })
})

describe('the Mach-Zehnder modulator', () => {
  it('transmits cos²(πV/2Vπ), and its field changes sign past Vπ', () => {
    for (const V of [0, 1, 2.5, 3, 7]) expect(mzmTransfer(V, 4, 1)).toBeCloseTo(Math.cos((Math.PI * V) / 8) ** 2, 12)
    expect(mzmField(2, 4)).toBeCloseTo(-mzmField(6, 4), 12)
    expect(mzmTransfer(2, 4)).toBeCloseTo(mzmTransfer(6, 4), 12)
  })

  it('gives 7.7 dB at a 2 V swing, infinite at 4 V, and 23.0 dB with v = 0.99', () => {
    const a = mzmLevels(2, 2)
    expect([fix(a.hi, 3), fix(a.lo, 3), fix(a.erDb, 1)]).toEqual(['0.854', '0.146', '7.7'])
    expect(mzmLevels(2, 4).erDb).toBe(Infinity)
    expect(fix(mzmLevels(2, 4, 4, 0.99).erDb, 1)).toBe('23.0')
    expect(fix(dB(maxExtinction(0.99)), 1)).toBe('23.0')
    expect(fix(dB(maxExtinction(0.95)), 1)).toBe('15.9')
    expect(fix(mzmLevels(4, 4).erDb, 1)).toBe('0.0')
  })
})

describe('constellations', () => {
  it('have log₂ M bits and the expected minimum distances at unit energy', () => {
    const d = Object.fromEntries(['ook', 'bpsk', 'qpsk', 'qam16', 'qam64'].map((k) => [k, constellation(k)]))
    expect([d.ook.bits, d.bpsk.bits, d.qpsk.bits, d.qam16.bits, d.qam64.bits]).toEqual([1, 1, 2, 4, 6])
    expect([fix(d.ook.dmin, 3), fix(d.bpsk.dmin, 3), fix(d.qpsk.dmin, 3), fix(d.qam16.dmin, 3), fix(d.qam64.dmin, 3)])
      .toEqual(['1.414', '2.000', '1.414', '0.632', '0.309'])
    expect([d.qam16.rawEs, d.qam64.rawEs]).toEqual([10, 42])
    for (const c of Object.values(d)) {
      const Es = c.points.reduce((s, p) => s + p.I * p.I + p.Q * p.Q, 0) / c.M
      expect(Es).toBeCloseTo(1, 12)
    }
    expect(fix(dB(d.qpsk.dmin ** 2 / d.qam16.dmin ** 2), 1)).toBe('7.0')
  })

  it('are Gray coded: nearest neighbours differ in one bit', () => {
    for (const k of ['bpsk', 'qpsk', 'qam16', 'qam64']) expect(isGray(k)).toBe(true)
  })
})

describe('symbol errors', () => {
  it('uses an accurate Gaussian tail', () => {
    expect(fix(Qf(3) * 1e3, 2)).toBe('1.35')
    expect(fix(Qf(Math.sqrt(20)) * 1e6, 2)).toBe('3.87')
    expect(Math.abs(erfc(1) - 0.157299207050285) / 0.157299207050285).toBeLessThan(2e-7)
    expect(Math.abs(erfc(4) - 1.541725790028002e-8) / 1.541725790028002e-8).toBeLessThan(2e-7)
    expect(erfc(-1)).toBeCloseTo(2 - erfc(1), 12)
  })

  it('matches the worked examples', () => {
    expect(fix(Qf(Math.sqrt(10)) * 1e4, 2)).toBe('7.83')
    expect(fix(serTheory('qpsk', 10) * 1e3, 2)).toBe('1.56')
    expect(fix(serTheory('qam16', 100) * 1e5, 2)).toBe('1.16')
    expect(fix((serTheory('qam16', 100) / 4) * 1e6, 1)).toBe('2.9')
    expect(fix(serTheory('qam64', 100) * 1e2, 1)).toBe('5.0')
    expect(serTheory('bpsk', fromDb(10))).toBeCloseTo(Qf(Math.sqrt(20)), 15)
  })

  it('agrees with seeded simulation', () => {
    for (const [k, snr] of [['qpsk', 8], ['qam16', 14], ['qam64', 18], ['qam64', 22]]) {
      const r = simulateSer(k, snr)
      const p = serTheory(k, fromDb(snr))
      const sd = Math.sqrt((p * (1 - p)) / r.n)
      expect(Math.abs(r.ser - p)).toBeLessThan(3 * sd + 1e-9)
    }
    expect(simulateSer('qam16', 14).errors).toBe(138)
    expect(simulateSer('qam16', 16).errors).toBe(24)
    expect(simulateSer('qam16', 18).errors).toBe(3)
    expect(simulateSer('qam16', 18, 4000, 3).errors).toBe(4)
    expect(simulateSer('qam64', 18).errors).toBe(559)
    expect(simulateSer('qpsk', 8).errors).toBe(48)
    expect(fix(4000 * serTheory('qam16', fromDb(18)), 1)).toBe('2.3')
  })

  it('needs 6.79, 10.35, 17.63 and 23.97 dB for a symbol error rate of 10⁻³', () => {
    expect(fix(snrForSer('bpsk'), 2)).toBe('6.79')
    expect(fix(snrForSer('qpsk'), 2)).toBe('10.35')
    expect(fix(snrForSer('qam16'), 2)).toBe('17.63')
    expect(fix(snrForSer('qam64'), 2)).toBe('23.97')
    expect(fix(snrForSer('qam16') - snrForSer('qpsk'), 1)).toBe('7.3')
  })
})

describe('rates and the Shannon limit', () => {
  it('multiplies baud, bits and polarisations, and caps bits per hertz at log₂(1 + SNR)', () => {
    expect(bitRate(32e9, 2, 2) / 1e9).toBe(128)
    expect(bitRate(60e9, 4, 2) / 1e9).toBe(480)
    expect(bitRate(50e9, 4, 1) / 1e9).toBe(200)
    expect(fix(shannon(100), 2)).toBe('6.66')
    expect(fix(dB(shannonSnr(4)), 2)).toBe('11.76')
    expect(fix(snrForSer('qpsk') - dB(shannonSnr(2)), 1)).toBe('5.6')
    expect(fix(snrForSer('qam16') - dB(shannonSnr(4)), 1)).toBe('5.9')
    expect(fix(snrForSer('qam64') - dB(shannonSnr(6)), 1)).toBe('6.0')
  })
})
