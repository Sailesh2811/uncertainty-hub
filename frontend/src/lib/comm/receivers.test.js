import { describe, it, expect } from 'vitest'
import {
  PIN_DEFAULT, responsivity, dbmToW, wToDbm, erfc, berFromQ, qFromBer, qFactor, bestThreshold,
  noiseBandwidth, thermalSigma, budget, dominantNoise, sensitivity, thermalLimitedSensitivity, frontEndNep,
  pinBandwidth, bestWidth, excessNoise, apdBudget, optimumGain, apdSensitivity,
  quantumLimitBer, quantumLimitPhotons, powerForPhotons, photonsPerBit, coherentSnr, db, FEC,
  eyeStream, eyeOpening, eyeBer, photonEnergy, seededRng,
} from './receivers.js'
import { erf } from '../toolkit/statisticsNoise.js'
import { shotNoise, johnsonCurrent } from '../sensing/classicalNoise.js'

const rx = PIN_DEFAULT
const fix = (v, d) => v.toFixed(d)

describe('decibels, erfc, Q and BER', () => {
  it('converts dBm both ways', () => {
    expect(dbmToW(0)).toBeCloseTo(1e-3, 15)
    expect(dbmToW(-20)).toBeCloseTo(1e-5, 15)
    expect(wToDbm(dbmToW(-24.58))).toBeCloseTo(-24.58, 10)
  })

  it('erfc agrees with 1 − erf where erf is accurate, and with known tail values', () => {
    for (const x of [0, 0.3, 1, 1.7, 2.2]) expect(erfc(x)).toBeCloseTo(1 - erf(x), 6)
    expect(erfc(-1)).toBeCloseTo(2 - erfc(1), 12)
    // erfc(6/√2) = 1.973 × 10⁻⁹ (tables), to the rational form's 1.2 × 10⁻⁷ relative error.
    expect(Math.abs(erfc(6 / Math.SQRT2) / 1.9731752e-9 - 1)).toBeLessThan(1e-6)
  })

  it('BER = ½ erfc(Q/√2): Q 3, 4, 6, 7 and the inverse', () => {
    expect(berFromQ(3)).toBeCloseTo(1.35e-3, 5)
    expect(fix(berFromQ(4) * 1e5, 2)).toBe('3.17')
    expect(fix(berFromQ(6) * 1e10, 2)).toBe('9.87')
    expect(fix(berFromQ(7) * 1e12, 2)).toBe('1.28')
    expect(fix(qFromBer(1e-9), 2)).toBe('6.00')
    expect(fix(qFromBer(1e-12), 2)).toBe('7.03')
    for (const q of [2, 4.5, 6.5]) expect(qFromBer(berFromQ(q))).toBeCloseTo(q, 6)
  })

  it('the best threshold equalises the two tails in units of their own σ', () => {
    const [i1, i0, s1, s0] = [10, 0, 2, 1]
    const t = bestThreshold(i1, i0, s1, s0)
    expect((i1 - t) / s1).toBeCloseTo((t - i0) / s0, 12)
    expect((i1 - t) / s1).toBeCloseTo(qFactor(i1, i0, s1, s0), 12)
  })
})

describe('the PIN receiver', () => {
  it('reuses the sensing lesson: R = 1.00 A/W, shot and thermal noise agree with its formulas', () => {
    expect(fix(responsivity(rx.eta, rx.lambdaNm), 2)).toBe('1.00')
    const df = noiseBandwidth(rx.bitRate)
    expect(df).toBe(5e9)
    const b = budget(rx, dbmToW(-25))
    expect(b.shot1).toBeCloseTo(shotNoise(b.i1, df), 15)
    // With noise figure 1 the thermal term is exactly the Johnson current of RF.
    expect(thermalSigma({ ...rx, noiseFigure: 1 }, df)).toBeCloseTo(johnsonCurrent(rx.tK, rx.rfOhm, df), 15)
    expect(fix(thermalSigma(rx, df) * 1e6, 3)).toBe('0.576')
    expect(fix(b.dark * 1e9, 2)).toBe('4.00')
  })

  it('at −25 dBm: I1 6.32 µA, σ1 0.584, σ0 0.576 µA, Q 5.45, BER 2.48 × 10⁻⁸, thermal', () => {
    const b = budget(rx, dbmToW(-25))
    expect(fix(b.i1 * 1e6, 2)).toBe('6.33')
    expect(fix(b.s1 * 1e6, 3)).toBe('0.584')
    expect(fix(b.s0 * 1e6, 3)).toBe('0.576')
    expect(fix(b.q, 2)).toBe('5.45')
    expect(fix(b.ber * 1e8, 2)).toBe('2.48')
    expect(dominantNoise(b)).toBe('thermal')
  })

  it('sensitivity −24.58 dBm at Q 6 and −23.91 at Q 7; the thermal estimate −24.62 dBm; NEP 8.14 pW/√Hz', () => {
    expect(fix(wToDbm(sensitivity(rx, 6)), 2)).toBe('-24.58')
    expect(fix(sensitivity(rx, 6) * 1e6, 2)).toBe('3.48')
    expect(fix(wToDbm(sensitivity(rx, qFromBer(1e-12))), 2)).toBe('-23.88')
    expect(fix(wToDbm(sensitivity(rx, qFromBer(1e-12))) - wToDbm(sensitivity(rx, 6)), 2)).toBe('0.70')
    expect(fix(thermalLimitedSensitivity(rx, 6) * 1e6, 2)).toBe('3.45')
    expect(fix(wToDbm(thermalLimitedSensitivity(rx, 6)), 2)).toBe('-24.62')
    expect(fix(frontEndNep(rx) * 1e12, 2)).toBe('8.14')
    expect(budget(rx, sensitivity(rx, 6)).q).toBeCloseTo(6, 6)
  })

  it('sensitivity grows as √B: −27.61, −24.58, −21.54 dBm', () => {
    const s = (B) => wToDbm(sensitivity({ ...rx, bitRate: B }, 6))
    expect([s(2.5e9), s(10e9), s(40e9)].map((v) => fix(v, 2))).toEqual(['-27.61', '-24.58', '-21.54'])
    expect(fix(s(40e9) - s(2.5e9), 2)).toBe('6.07')
  })

  it('resistor and temperature: 1,000 Ω gives −26.07 dBm, and 77 K with it −28.98', () => {
    expect(fix(wToDbm(sensitivity({ ...rx, rfOhm: 1000 }, 6)), 2)).toBe('-26.07')
    expect(fix(wToDbm(sensitivity({ ...rx, rfOhm: 1000, tK: 77 }, 6)), 2)).toBe('-28.98')
    expect(fix(Math.sqrt(300 / 77), 2)).toBe('1.97')
  })

  it('shot noise overtakes thermal noise only near −9.86 dBm', () => {
    let lo = -60
    let hi = 20
    for (let i = 0; i < 100; i += 1) {
      const m = (lo + hi) / 2
      const b = budget(rx, dbmToW(m))
      if (b.shot1 < b.thermal) lo = m
      else hi = m
    }
    expect(fix(lo, 2)).toBe('-9.86')
    const b10 = budget(rx, dbmToW(-10))
    expect(fix(bestThreshold(b10.i1, 0, b10.s1, b10.s0) / b10.i1, 3)).toBe('0.416')
  })
})

describe('photodiode speed', () => {
  const A = Math.PI * (15e-6) ** 2
  it('1 µm: 10.0 ps, 80.7 fF, 4.04 ps, 11.3 GHz; best width 0.635 µm gives 12.5 GHz', () => {
    const b = pinBandwidth({ widthM: 1e-6, areaM2: A })
    expect(fix(b.tTr * 1e12, 1)).toBe('10.0')
    expect(fix(b.cap * 1e15, 1)).toBe('80.7')
    expect(fix(b.tRc * 1e12, 2)).toBe('4.04')
    expect(fix(b.f3 / 1e9, 1)).toBe('11.3')
    const w = bestWidth({ areaM2: A })
    expect(fix(w * 1e6, 3)).toBe('0.635')
    const best = pinBandwidth({ widthM: w, areaM2: A })
    expect(best.tTr).toBeCloseTo(best.tRc, 18)
    expect(fix(best.f3 / 1e9, 1)).toBe('12.5')
    expect(fix(pinBandwidth({ widthM: 4e-6, areaM2: A }).f3 / 1e9, 2)).toBe('3.88')
    for (const f of [0.8, 1.2]) expect(pinBandwidth({ widthM: w * f, areaM2: A }).f3).toBeLessThan(best.f3)
  })
})

describe('avalanche photodiodes', () => {
  const pT = dbmToW(-30)
  it('excess noise: F(1) = 1, F(10) = 7.57 at kA 0.7, and F → 2 for kA → 0', () => {
    expect(excessNoise(1, 0.7)).toBe(1)
    expect(fix(excessNoise(10, 0.7), 2)).toBe('7.57')
    expect(excessNoise(1000, 0)).toBeCloseTo(2, 2)
  })

  it('gain 1 is the PIN receiver', () => {
    expect(apdBudget(rx, pT, 1, 0.7).q).toBeCloseTo(budget(rx, pT).q, 12)
    expect(fix(budget(rx, pT).q, 2)).toBe('1.73')
  })

  it('at −30 dBm, kA 0.7: Q 8.89 at M 10, 5.02 at M 60, best 8.90 at M 10.5; kA 0.2 best 12.07 at 16.7', () => {
    expect(fix(apdBudget(rx, pT, 10, 0.7).q, 2)).toBe('8.89')
    expect(fix(apdBudget(rx, pT, 60, 0.7).q, 2)).toBe('5.02')
    const o = optimumGain(rx, pT, 0.7)
    expect([fix(o.m, 1), fix(o.q, 2)]).toEqual(['10.5', '8.90'])
    const o2 = optimumGain(rx, pT, 0.2)
    expect([fix(o2.m, 1), fix(o2.q, 2)]).toEqual(['16.7', '12.07'])
  })

  it('APD sensitivity: −32.56 dBm at M 12.6 (7.98 dB better); kA 0.2: 10.11 dB at M 22.8', () => {
    const pin = wToDbm(sensitivity(rx, 6))
    const a = apdSensitivity(rx, 6, 0.7)
    expect([fix(wToDbm(a.p), 2), fix(a.m, 1), fix(pin - wToDbm(a.p), 2)]).toEqual(['-32.56', '12.6', '7.98'])
    const b = apdSensitivity(rx, 6, 0.2)
    expect([fix(b.m, 1), fix(pin - wToDbm(b.p), 2)]).toEqual(['22.8', '10.11'])
  })
})

describe('the quantum limit', () => {
  it('BER = ½ e^(−Np): 10.0 photons per bit for 10⁻⁹, 13.5 for 10⁻¹²', () => {
    const n = quantumLimitPhotons(1e-9)
    expect(fix(n, 1)).toBe('10.0')
    expect(fix(2 * n, 1)).toBe('20.0')
    expect(quantumLimitBer(2 * n)).toBeCloseTo(1e-9, 20)
    expect(fix(quantumLimitPhotons(1e-12), 1)).toBe('13.5')
  })

  it('a seeded Poisson count of 1s reproduces ½ e^(−Np) for a small Np', () => {
    const rng = seededRng(3)
    const Np = 2
    let zeros = 0
    const N = 40000
    for (let i = 0; i < N; i += 1) {
      let k = 0
      let p = Math.exp(-Np)
      let c = p
      const u = rng()
      while (u > c) { k += 1; p *= Np / k; c += p }
      if (k === 0) zeros += 1
    }
    // Half the bits are 1s, so BER = ½ × fraction of 1s with no photon.
    expect(Math.abs(0.5 * zeros / N - quantumLimitBer(Np))).toBeLessThan(0.003)
  })

  it('−48.92 dBm at 10 Gb/s; PIN needs 2,717 per bit (24.33 dB more), APD 433 (16.36 dB)', () => {
    const n = quantumLimitPhotons(1e-9)
    const p = powerForPhotons(n, rx.bitRate, rx.lambdaNm)
    expect(fix(p * 1e8, 2)).toBe('1.28')
    expect(fix(wToDbm(p), 2)).toBe('-48.92')
    const pin = photonsPerBit(sensitivity(rx, 6), rx.bitRate, rx.lambdaNm)
    const apd = photonsPerBit(apdSensitivity(rx, 6, 0.7).p, rx.bitRate, rx.lambdaNm)
    expect(Math.round(pin)).toBe(2717)
    expect(Math.round(apd)).toBe(433)
    expect(fix(10 * Math.log10(pin / n), 2)).toBe('24.33')
    expect(fix(10 * Math.log10(apd / n), 2)).toBe('16.36')
    expect(fix(photonEnergy(1550) * 1e19, 2)).toBe('1.28')
    expect(Math.round((2 * dbmToW(-20) * 1e-10) / photonEnergy(1550))).toBe(15606)
  })
})

describe('coherent detection and FEC', () => {
  it('a −40 dBm signal: 7.60 dB at a −20 dBm LO, 20.15 at 0 dBm, limit 20.96 dB', () => {
    const ps = dbmToW(-40)
    const at = (lo) => coherentSnr(rx, ps, dbmToW(lo))
    expect(fix(db(at(-20).snr), 2)).toBe('7.60')
    expect(fix(db(at(0).snr), 2)).toBe('20.15')
    expect(fix(db(at(0).limit), 2)).toBe('20.96')
    expect(fix(at(0).limit, 0)).toBe('125')
    expect(fix(at(0).shot / at(0).thermal, 2)).toBe('4.84')
    expect(fix(1 / (at(-20).shot / at(-20).thermal), 1)).toBe('20.5')
    for (const lo of [-30, -10, 10, 20]) expect(at(lo).snr).toBeLessThan(at(lo).limit)
    expect(fix(budget(rx, ps).q, 2)).toBe('0.17')
  })

  it('pre-FEC thresholds: Q 2.67 and 2.05', () => {
    expect(fix(qFromBer(FEC.hard.ber), 2)).toBe('2.67')
    expect(fix(qFromBer(FEC.soft.ber), 2)).toBe('2.05')
  })
})

describe('the eye diagram', () => {
  it('noiseless openings at seed 1: 0.975, 0.778, 0.584', () => {
    const o = (fc) => eyeOpening(eyeStream({ bits: 64, spb: 16, fc, sigma: 0, seed: 1 })).opening
    expect([o(0.7), o(0.35), o(0.25)].map((v) => fix(v, 3))).toEqual(['0.975', '0.778', '0.584'])
    // Noise does not change the noiseless opening.
    expect(eyeOpening(eyeStream({ bits: 64, spb: 16, fc: 0.7, sigma: 0.15, seed: 1 })).opening).toBeCloseTo(o(0.7), 12)
  })

  it('40,000 bits at σ 0.15, seed 1: 19 and 380 errors, measured beside predicted', () => {
    const a = eyeBer({ bits: 40000, fc: 0.7, sigma: 0.15, seed: 1 })
    expect([a.errors, fix(a.measured * 1e4, 2), fix(a.predicted * 1e4, 2)]).toEqual([19, '4.75', '5.01'])
    const b = eyeBer({ bits: 40000, fc: 0.25, sigma: 0.15, seed: 1 })
    expect([b.errors, fix(b.measured * 1e3, 2), fix(b.predicted * 1e3, 2)]).toEqual([380, '9.50', '9.80'])
    expect(Math.round(b.measured / a.measured)).toBe(20)
    const c = eyeBer({ bits: 40000, fc: 0.7, sigma: 0.1, seed: 1 })
    expect([c.errors, fix(c.predicted * 1e7, 2)]).toEqual([0, '4.12'])
  })

  it('measured errors scatter around the prediction over many seeds', () => {
    let measured = 0
    let predicted = 0
    for (let seed = 1; seed <= 8; seed += 1) {
      const r = eyeBer({ bits: 20000, fc: 0.35, sigma: 0.2, seed })
      measured += r.errors
      predicted += r.predicted * r.n
    }
    expect(Math.abs(measured - predicted)).toBeLessThan(4 * Math.sqrt(predicted))
  })
})
