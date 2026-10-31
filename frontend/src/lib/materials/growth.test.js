/**
 * The growth module against hand-checked values and the limits each model
 * must obey.
 */
import { describe, it, expect } from 'vitest'
import {
  meanFreePath, impingementFlux, monolayerTime, TORR, vapourTemperature, vapourEnthalpy, vapourPressure, GA,
  cellFlux, growthRate, micronsPerHour, gaasMonolayer, gaasMonolayerThickness, impurityRatio, electronWavelength,
  rheedIntensity, LATTICE, mismatch, ingaas, criticalThickness, ingaasCritical, CVD, cvdRate, cvdReactionRate,
  cvdRegime, doublingRise, cvdSensitivity, photonEnergy, scheil, SEGREGATION, siDensity, spinsInBox, DOT_BOX,
  SI29_NATURAL, dephasingGain, METHODS, transport, beamPressure, pulsesPerCell, secondsPerCell,
} from './growth.js'

const fix = (v, d) => v.toFixed(d)

describe('kinetic theory', () => {
  it('gives nitrogen at 300 K the textbook mean free path and monolayer times', () => {
    expect(fix(meanFreePath(1e5) * 1e9, 1)).toBe('68.1')
    expect(fix(meanFreePath(1e-8) * 1e-3, 0)).toBe('681')
    expect(fix(impingementFlux(1e-4) * 1e-18, 2)).toBe('2.87')
    expect(fix(monolayerTime(1e-4), 2)).toBe('3.48')
    expect(fix(monolayerTime(1e-8) / 3600, 2)).toBe('9.66')
    expect(fix(monolayerTime(1e-6 * TORR), 2)).toBe('2.61')
    expect(fix(beamPressure(), 3)).toBe('0.034')
  })

  it('scales both lengths and times as one over the pressure', () => {
    expect(meanFreePath(1) / meanFreePath(10)).toBeCloseTo(10, 10)
    expect(monolayerTime(1e-3) / monolayerTime(1e-2)).toBeCloseTo(10, 10)
  })
})

describe('the gallium cell', () => {
  it('passes through its two fit points and gives ΔH = 2.73 eV', () => {
    expect(vapourPressure(GA.T1)).toBeCloseTo(1, 10)
    expect(vapourPressure(GA.T2)).toBeCloseTo(10, 8)
    expect(Math.round(vapourTemperature())).toBe(31650)
    expect(fix(vapourEnthalpy(), 2)).toBe('2.73')
  })

  it('grows GaAs at 0.397 ML/s at 1200 K', () => {
    expect(fix(vapourPressure(1200), 3)).toBe('0.109')
    expect(fix(cellFlux(1200) * 1e-18, 2)).toBe('2.49')
    expect(fix(gaasMonolayer() * 1e-18, 2)).toBe('6.26')
    expect(fix(gaasMonolayerThickness() * 1e9, 3)).toBe('0.283')
    expect(fix(growthRate(1200), 3)).toBe('0.397')
    expect(fix(micronsPerHour(growthRate(1200)), 3)).toBe('0.404')
    expect(fix(growthRate(1250), 2)).toBe('1.12')
    expect(fix(growthRate(1250) / growthRate(1200), 2)).toBe('2.81')
    expect(fix(growthRate(1200) / growthRate(1150), 2)).toBe('3.08')
    expect(fix(growthRate(1300) / growthRate(1200), 2)).toBe('7.31')
    expect(fix(impurityRatio(1e-8, 1200) * 1e4, 2)).toBe('1.16')
    expect(fix(impurityRatio(1e-4, 1200), 2)).toBe('1.16')
  })

  it('gives a 15 kV RHEED electron a 0.00994 nm wavelength', () => {
    expect(fix(electronWavelength(15000) * 1e9, 5)).toBe('0.00994')
  })
})

describe('RHEED', () => {
  it('peaks at every completed layer and is dark at half coverage', () => {
    for (const D of [0, 1, 2, 7]) expect(rheedIntensity(D)).toBeCloseTo(1, 12)
    for (const D of [0.5, 1.5, 3.5]) expect(rheedIntensity(D)).toBeCloseTo(0, 12)
    expect(rheedIntensity(0.25)).toBeCloseTo(0.25, 12)
  })

  it('decays without oscillation for random deposition', () => {
    expect(fix(rheedIntensity(1, 'random'), 4)).toBe('0.0183')
    expect(rheedIntensity(2, 'random')).toBeLessThan(rheedIntensity(1.5, 'random'))
  })
})

describe('strain', () => {
  it('gives the mismatches of the common pairs', () => {
    expect(fix(mismatch(LATTICE.InAs, LATTICE.GaAs) * 100, 2)).toBe('7.16')
    expect(fix(mismatch(LATTICE.AlAs, LATTICE.GaAs) * 100, 3)).toBe('0.138')
    expect(fix(ingaas(0.2) * 1e9, 4)).toBe('0.5734')
    expect(fix(mismatch(ingaas(0.2), LATTICE.GaAs) * 100, 2)).toBe('1.43')
  })

  it('solves Matthews-Blakeslee self-consistently', () => {
    const f = mismatch(ingaas(0.2), LATTICE.GaAs)
    const h = criticalThickness(f)
    const b = LATTICE.GaAs / Math.SQRT2
    const rhs = (b * (1 - 0.31 * 0.25)) / (2 * Math.PI * f * 1.31 * 0.5) * (Math.log(h / b) + 1)
    expect(h).toBeCloseTo(rhs, 15)
    expect(fix(ingaasCritical(0.2), 1)).toBe('34.1')
    expect(fix(ingaasCritical(0.1), 1)).toBe('78.6')
    expect(fix(ingaasCritical(0.3), 1)).toBe('20.6')
    expect(Math.round(ingaasCritical(0.05))).toBe(178)
    expect(fix(criticalThickness(mismatch(LATTICE.InAs, LATTICE.GaAs)) * 1e9, 2)).toBe('4.19')
    expect(fix(criticalThickness(mismatch(LATTICE.InAs, LATTICE.GaAs)) / gaasMonolayerThickness(), 1)).toBe('14.8')
    expect(Math.round(criticalThickness(mismatch(LATTICE.AlAs, LATTICE.GaAs)) * 1e9)).toBe(532)
  })
})

describe('CVD', () => {
  it('crosses over at T* and follows its two limits', () => {
    expect(cvdRate(CVD.Tstar)).toBeCloseTo(CVD.Gmax / 2, 10)
    expect(cvdRate(700) / cvdReactionRate(700)).toBeGreaterThan(0.99)
    expect(cvdRate(1300) / CVD.Gmax).toBeGreaterThan(0.98)
    expect([cvdRegime(800), cvdRegime(1000), cvdRegime(1200)]).toEqual(['Reaction limited', 'Crossover', 'Transport limited'])
  })

  it('gives the rates and sensitivities the lesson quotes', () => {
    expect(fix(cvdRate(800), 2)).toBe('1.27')
    expect(fix(cvdRate(1200), 1)).toBe('94.8')
    expect(fix(cvdSensitivity(800) * 100, 2)).toBe('2.69')
    expect(fix(cvdSensitivity(1200) * 100, 4)).toBe('0.0630')
    expect(fix(doublingRise(800), 1)).toBe('25.5')
    expect(fix(cvdRate(805) / cvdRate(800), 3)).toBe('1.143')
    expect(fix(cvdRate(1205) / cvdRate(1200), 3)).toBe('1.003')
  })
})

describe('methods, PLD and bulk', () => {
  it('sorts the methods into beam and gas', () => {
    expect(METHODS.map((m) => transport(m))).toEqual(['Beam', 'Beam at low pressure, gas at high', 'Flowing gas', 'Flowing gas'])
  })

  it('counts PLD pulses and the KrF photon energy', () => {
    expect(fix(pulsesPerCell(), 1)).toBe('19.5')
    expect(fix(secondsPerCell(), 1)).toBe('3.9')
    expect(fix(photonEnergy(248), 2)).toBe('5.00')
  })

  it('gives the Scheil profile, which starts at k and conserves the dopant', () => {
    for (const { k } of Object.values(SEGREGATION)) {
      expect(scheil(0, k)).toBeCloseTo(k, 12)
      // Dopant frozen by fs = 0.99 is 1 − (1 − fs)^k of C0, so as fs → 1
      // every atom ends in the solid.
      let sum = 0
      const n = 200000
      for (let i = 0; i < n; i += 1) sum += (0.99 * scheil((0.99 * (i + 0.5)) / n, k)) / n
      expect(sum).toBeCloseTo(1 - 0.01 ** k, 4)
    }
    expect(fix(scheil(0.9, 0.8), 2)).toBe('1.27')
    expect(fix(scheil(0.9, 0.35), 2)).toBe('1.56')
    expect(fix(scheil(0.9, 0.8) / 0.8, 2)).toBe('1.58')
    expect(fix(scheil(0.9, 0.35) / 0.35, 2)).toBe('4.47')
    expect(fix(scheil(0.9, 0.008) / 0.008, 1)).toBe('9.8')
  })

  it('counts the silicon spin bath', () => {
    expect(fix(siDensity() * 1e-27, 1)).toBe('49.9')
    expect(Math.round(spinsInBox(DOT_BOX, 1))).toBe(99880)
    expect(Math.round(spinsInBox(DOT_BOX, SI29_NATURAL) / 10) * 10).toBe(4680)
    expect(Math.round(spinsInBox(DOT_BOX, 800e-6))).toBe(80)
    expect(Math.round(spinsInBox(DOT_BOX, 50e-6))).toBe(5)
    expect(fix(dephasingGain(800e-6), 2)).toBe('7.65')
    expect(fix(dephasingGain(50e-6), 1)).toBe('30.6')
  })
})
