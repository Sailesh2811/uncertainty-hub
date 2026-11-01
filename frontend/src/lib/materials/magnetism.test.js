/**
 * Pins the numbers Correlated Systems and Magnetism quotes, on the module the
 * chapter, its figures and the lab all read.
 */
import { describe, it, expect } from 'vitest'
import {
  MU_B, MU_B_EV, K_B, KT_EV, zeemanSplitting, zeemanFrequency, curieX, curieM, curieChi, pauliChi, pauliOverCurie, CU,
  meanFieldM, meanFieldIterates, meanFieldNearTc, CURIE_T, IRON, saturationM, MU_0, hallCoefficient, hallVoltage,
  hallResistanceSheet, densityFromHall, HALL_SAMPLES, MR_PRESETS, magnetoresistance, twoBand, julliereTMR,
  faradayAngle, isolatorLength, VERDET, isolator, kerrContrast, hubbardDimer, mottGap, dipoleEnergy,
  exchangeFromTc, volts,
} from './magnetism.js'

const fix = (v, d) => v.toFixed(d)

describe('moments and paramagnetism', () => {
  it('Bohr magneton, Zeeman splitting and kT', () => {
    expect(fix(MU_B * 1e24, 3)).toBe('9.274')
    expect(fix(MU_B_EV * 1e5, 3)).toBe('5.788')
    expect(fix(zeemanSplitting(1) * 1e3, 3)).toBe('0.116')
    expect(fix(zeemanFrequency(1), 1)).toBe('28.0')
    expect(fix(zeemanFrequency(0.35), 1)).toBe('9.8')
    expect(fix(KT_EV(300) * 1e3, 2)).toBe('25.85')
    expect(fix(MU_B / K_B, 3)).toBe('0.672')
  })

  it('Curie: tanh(μB B/kT) at the quoted points', () => {
    expect(fix(curieX(1, 300), 5)).toBe('0.00224')
    expect(fix(curieM(1, 300), 5)).toBe('0.00224')
    expect(fix(curieM(1, 1), 3)).toBe('0.586')
    expect(fix(curieX(5, 2), 3)).toBe('1.679')
    expect(fix(curieM(5, 2), 3)).toBe('0.933')
    expect(fix(curieM(10, 300), 4)).toBe('0.0224')
    expect(fix(curieX(5, 300), 4)).toBe('0.0112')
    expect(fix(curieM(1, 1), 4)).toBe('0.5861')
    expect(fix(curieM(5, 2), 4)).toBe('0.9328')
    expect(fix(curieX(1, 1), 4)).toBe('0.6717')
  })

  it('Pauli against Curie for copper', () => {
    expect(fix(curieChi(CU.n, 300) * 1e3, 2)).toBe('2.21')
    expect(fix(pauliChi(CU.n, CU.EF) * 1e5, 2)).toBe('1.22')
    expect(fix(pauliOverCurie(300, CU.EF), 4)).toBe('0.0055')
    expect(pauliChi(CU.n, CU.EF) / curieChi(CU.n, 300)).toBeCloseTo(pauliOverCurie(300, CU.EF), 4)
  })
})

describe('exchange and mean field', () => {
  it('dipole energy is tiny next to iron\'s kTc', () => {
    expect(fix(dipoleEnergy(0.3e-9) * 1.602176634e-19 * 1e25, 2)).toBe('3.19')
    expect(fix(dipoleEnergy(0.3e-9) * 1e6, 2)).toBe('1.99')
    expect(fix((dipoleEnergy(0.3e-9) * 1.602176634e-19) / K_B, 3)).toBe('0.023')
    expect(fix(KT_EV(1043), 4)).toBe('0.0899')
    expect(Math.round(KT_EV(1043) / dipoleEnergy(0.3e-9) / 1000)).toBe(45)
    expect(fix(exchangeFromTc(1043, 8), 3)).toBe('0.045')
  })

  it('self-consistent magnetisation and the near-Tc form', () => {
    expect(fix(meanFieldM(0.5, 1), 3)).toBe('0.958')
    expect(fix(meanFieldM(0.9, 1), 3)).toBe('0.525')
    expect(fix(meanFieldM(0.99, 1), 3)).toBe('0.173')
    expect(fix(meanFieldNearTc(0.99, 1), 3)).toBe('0.173')
    expect(meanFieldM(1.1, 1)).toBe(0)
    expect(meanFieldM(1, 1)).toBe(0)
    const it8 = meanFieldIterates(0.5, 1, 0.3, 8)
    expect([fix(it8[1], 3), fix(it8[2], 3)]).toEqual(['0.537', '0.791'])
    expect(fix(it8[8], 3)).toBe('0.957')
    expect(meanFieldIterates(1.25, 1, 0.3, 8)[8]).toBeLessThan(0.05)
  })

  it('four real ferromagnets at 300, 600 and 1,000 K', () => {
    expect(fix(meanFieldM(300, CURIE_T.Fe.Tc), 3)).toBe('0.998')
    expect(fix(meanFieldM(300, CURIE_T.Co.Tc), 3)).toBe('1.000')
    expect(fix(meanFieldM(300, CURIE_T.Ni.Tc), 3)).toBe('0.965')
    expect(meanFieldM(300, CURIE_T.Gd.Tc)).toBe(0)
    expect(fix(meanFieldM(300, CURIE_T.Fe.Tc), 4)).toBe('0.9981')
    expect(fix(meanFieldM(600, CURIE_T.Ni.Tc), 4)).toBe('0.3532')
    expect(fix(600 / CURIE_T.Ni.Tc, 3)).toBe('0.957')
    expect(fix(300 / CURIE_T.Gd.Tc, 3)).toBe('1.027')
    expect(fix(300 / CURIE_T.Fe.Tc, 3)).toBe('0.288')
  })

  it('Curie-Weiss enhancement of 11 at 1.1 Tc, and iron\'s saturation', () => {
    const T = 1.1 * 1043
    expect(fix(curieM(1, T) * 1e4, 2)).toBe('5.85')
    expect(fix(meanFieldM(T, 1043, 1), 5)).toBe('0.00644')
    expect(fix(meanFieldM(T, 1043, 1) / curieM(1, T), 1)).toBe('11.0')
    const Ms = saturationM(IRON.n, IRON.moment)
    expect(fix(Ms * 1e-6, 2)).toBe('1.75')
    expect(fix(MU_0 * Ms, 2)).toBe('2.20')
  })
})

describe('Hall effect and magnetoresistance', () => {
  it('Hall voltages of the two samples, a sheet, and a density', () => {
    const v = (k, B, sign = -1) => hallVoltage({ ...HALL_SAMPLES[k], B, sign })
    expect(volts(v('cu', 1))).toBe('−0.737 µV')
    expect(volts(v('si', 0.1))).toBe('−62.4 mV')
    expect(volts(v('si', 0.1, 1))).toBe('62.4 mV')
    expect(fix(hallCoefficient(CU.n) * 1e11, 2)).toBe('-7.37')
    expect(Math.round(hallResistanceSheet(1, 3e15))).toBe(2081)
    expect(Math.round(6.62607015e-34 / 1.602176634e-19 ** 2)).toBe(25813)
    expect(fix(densityFromHall({ I: 1e-3, B: 0.5, V: 0.0312, t: 1e-6 }) * 1e-23, 2)).toBe('1.00')
  })

  it('one band has none; compensated is (μB)²; half as many holes levels off at 800%', () => {
    expect(Math.abs(magnetoresistance(MR_PRESETS.single.bands, 1))).toBeLessThan(1e-12)
    expect([1, 2, 5].map((B) => fix(magnetoresistance(MR_PRESETS.compensated.bands, B) * 100, 1))).toEqual(['100.0', '400.0', '2500.0'])
    expect(fix(magnetoresistance(MR_PRESETS.uneven.bands, 1) * 100, 1)).toBe('80.0')
    expect(Math.round(magnetoresistance(MR_PRESETS.uneven.bands, 2) * 100)).toBe(246)
    expect(fix(magnetoresistance(MR_PRESETS.uneven.bands, 1000) * 100, 0)).toBe('800')
    expect(twoBand(MR_PRESETS.compensated.bands, 1).rxy).toBe(0)
  })

  it('Jullière TMR', () => {
    expect(fix(julliereTMR(0.5) * 100, 1)).toBe('66.7')
    expect(Math.round(julliereTMR(0.7) * 100)).toBe(192)
  })
})

describe('magneto-optics', () => {
  it('rod lengths for 45°', () => {
    expect(fix(isolatorLength(VERDET.tgg1064.V, 1) * 1e3, 1)).toBe('19.6')
    expect(fix(isolatorLength(VERDET.tgg633.V, 0.5) * 1e3, 1)).toBe('11.7')
    expect(fix(isolatorLength(VERDET.tgg1064.V, 0.5) * 1e3, 1)).toBe('39.3')
    expect(fix(faradayAngle(VERDET.tgg1064.V, 1, isolatorLength(VERDET.tgg1064.V, 1)), 4)).toBe(fix(Math.PI / 4, 4))
  })

  it('isolation with a rotation error', () => {
    expect(isolator(0).back).toBe(0)
    expect(fix(isolator(1).back * 1e3, 2)).toBe('1.22')
    expect(fix(isolator(1).isolationDb, 1)).toBe('29.1')
    expect(fix(isolator(5).isolationDb, 1)).toBe('15.2')
  })

  it('Kerr contrast is about 2θ/ε', () => {
    expect(fix(kerrContrast(0.1, 2) * 100, 2)).toBe('9.97')
  })
})

describe('the Hubbard dimer and the Mott gap', () => {
  it('levels, exchange, the large-U limit and double occupancy', () => {
    const d0 = hubbardDimer(1, 0)
    expect([fix(d0.singlet, 3), fix(d0.J, 3), fix(d0.double, 3)]).toEqual(['-2.000', '2.000', '0.500'])
    const d4 = hubbardDimer(1, 4)
    expect([fix(d4.singlet, 3), fix(d4.J, 3), fix(d4.Jlimit, 3)]).toEqual(['-0.828', '0.828', '1.000'])
    expect(Math.round((d4.Jlimit / d4.J - 1) * 100)).toBe(21)
    const d10 = hubbardDimer(1, 10)
    expect([fix(d10.J, 3), fix(d10.Jlimit, 3), fix(d10.double, 3)]).toEqual(['0.385', '0.400', '0.036'])
    expect(Math.round((d10.Jlimit / d10.J - 1) * 100)).toBe(4)
    const d20 = hubbardDimer(1, 20)
    expect([fix(d20.J, 3), fix(d20.Jlimit, 3), fix(d20.double, 3)]).toEqual(['0.198', '0.200', '0.010'])
    expect(Math.round((d20.Jlimit / d20.J - 1) * 100)).toBe(1)
    expect(d10.levels.reduce((n, l) => n + l.degeneracy, 0)).toBe(6)
    // The ground state of the 2 × 2 singlet block is an eigenvector.
    expect(d10.levels[0].E * d10.levels[3].E).toBeCloseTo(-4, 9)
  })

  it('a gap of U − W when U exceeds W', () => {
    expect(fix(mottGap(1.5, 1), 2)).toBe('0.50')
    expect(mottGap(0.75, 1)).toBe(0)
    expect(fix(mottGap(4, 2 * 4 * 0.4), 1)).toBe('0.8')
  })
})
