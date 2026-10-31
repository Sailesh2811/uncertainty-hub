import { describe, it, expect } from 'vitest'
import {
  ABSORPTION, transmission, A_LAT, A_CC, cellArea, points, legLengths, fAbs, bandEnergy, pathGKMG,
  coneVelocity, V_TB, V_F, hbarV, coneEnergy, nearK, massiveCone, dosCone, densityFromEF, efFromDensity,
  gatePerVolt, dosTB, dosConeCell, bilayerBands, bilayerGap, bilayerMass, moirePeriod, moireAtoms, bmAlpha,
  magicAngle, ALPHA_MAGIC, TMDS, wavelength, kT, exciton, level2D, level3D, EXCITON_CASES, INTERLAYER, HBAR,
} from './twoD.js'

const fix = (v, d) => v.toFixed(d)

describe('light through layers', () => {
  it('absorbs πα per layer and multiplies through a stack', () => {
    expect(fix(ABSORPTION * 100, 2)).toBe('2.29')
    expect([1, 2, 3, 5].map((n) => fix(transmission(n) * 100, 1))).toEqual(['97.7', '95.5', '93.3', '89.1'])
    expect(fix((1 - transmission(5)) * 100, 1)).toBe('10.9')
    expect(transmission(0)).toBe(1)
    expect(fix(1e6 / INTERLAYER / 1e6, 2)).toBe('2.99')
  })
})

describe('the honeycomb', () => {
  it('has lattice constant 0.246 nm, a 0.0524 nm² cell and 3.82 × 10¹⁵ atoms per cm²', () => {
    expect(fix(A_LAT, 3)).toBe('0.246')
    expect(fix(cellArea(), 4)).toBe('0.0524')
    expect(fix((2 / cellArea()) * 1e14 * 1e-15, 2)).toBe('3.82')
  })

  it('puts K at 17.03 and M at 14.75 per nm', () => {
    const L = legLengths()
    expect(fix(L.GK, 2)).toBe('17.03')
    expect(fix(L.MG, 2)).toBe('14.75')
    expect(fix(L.KM, 2)).toBe('8.52')
    expect(fix(Math.hypot(...points().M), 2)).toBe('14.75')
    const p = pathGKMG(20)
    expect(p.ticks.map((t) => t.label)).toEqual(['Γ', 'K', 'M', 'Γ'])
    expect(p.length).toBeCloseTo(L.GK + L.KM + L.MG, 10)
  })
})

describe('tight binding', () => {
  it('gives |f| = 3 at Γ, 1 at M and 0 at K and K′', () => {
    const P = points()
    expect(fAbs(0, 0)).toBeCloseTo(3, 12)
    expect(fAbs(...P.M)).toBeCloseTo(1, 12)
    expect(fAbs(...P.K)).toBeCloseTo(0, 6)
    expect(fAbs(...P.Kp)).toBeCloseTo(0, 6)
  })

  it('reaches ±8.10 at Γ and ±2.70 at M for t = 2.7, and ±9.00, ±3.00 for t = 3.0', () => {
    const P = points()
    expect(fix(bandEnergy(0, 0), 2)).toBe('8.10')
    expect(fix(bandEnergy(...P.M), 2)).toBe('2.70')
    expect(fix(bandEnergy(0, 0, { t: 3 }), 2)).toBe('9.00')
    expect(fix(bandEnergy(...P.M, { t: 3 }), 2)).toBe('3.00')
  })

  it('opens a gap 2Δ at K with a mass, and barely moves Γ', () => {
    const P = points()
    expect(fix(2 * bandEnergy(...P.K, { delta: 1 }), 2)).toBe('2.00')
    expect(fix(2 * bandEnergy(...P.K, { delta: 3 }), 2)).toBe('6.00')
    expect(fix(bandEnergy(0, 0, { delta: 1 }), 2)).toBe('8.16')
    expect(fix(bandEnergy(...P.M, { delta: 1 }), 2)).toBe('2.88')
    expect(massiveCone(0, 0.5)).toBeCloseTo(0.5, 12)
  })
})

describe('the Dirac cone', () => {
  it('has ħv = 0.575 eV nm and v = 8.74 × 10⁵ m/s from t = 2.7 eV; t = 3.09 eV gives 10⁶ m/s', () => {
    expect(fix(hbarV(V_TB), 3)).toBe('0.575')
    expect(fix(V_TB * 1e-5, 2)).toBe('8.74')
    expect(fix(coneVelocity(3) * 1e-5, 2)).toBe('9.71')
    expect(fix((2 * HBAR * 1e6) / (3 * A_CC * 1e-9), 2)).toBe('3.09')
    expect(fix(hbarV(V_F), 3)).toBe('0.658')
    expect(Math.round(2.998e8 / V_F)).toBe(300)
  })

  it('matches the exact band within 2% at 0.5 per nm, and warps at 1 per nm', () => {
    expect(fix(coneEnergy(0.5), 3)).toBe('0.288')
    expect(fix(nearK(0.5, 0), 3)).toBe('0.292')
    expect(fix(nearK(0.5, Math.PI / 3), 3)).toBe('0.282')
    expect(Math.abs(nearK(0.5, 0) / coneEnergy(0.5) - 1)).toBeLessThan(0.02)
    expect(Math.abs(nearK(0.5, Math.PI / 3) / coneEnergy(0.5) - 1)).toBeLessThan(0.02)
    expect(fix(coneEnergy(1), 3)).toBe('0.575')
    expect(fix(nearK(1, 0), 3)).toBe('0.594')
    expect(fix(nearK(1, Math.PI / 3), 3)).toBe('0.553')
  })
})

describe('density of states and gating', () => {
  it('gives the carrier densities, Fermi levels and gate voltages the chapter quotes', () => {
    expect(fix(densityFromEF(0.1) * 1e-16, 2)).toBe('0.73')
    expect(fix(densityFromEF(0.2) * 1e-16, 2)).toBe('2.94')
    expect(fix(efFromDensity(1e16), 3)).toBe('0.117')
    expect(fix(gatePerVolt() * 1e-4 * 1e-10, 2)).toBe('7.18')
    expect(fix(1e16 / gatePerVolt(), 1)).toBe('13.9')
    expect(fix(densityFromEF(0.1) / gatePerVolt(), 1)).toBe('10.2')
    expect(fix(densityFromEF(0.2) / gatePerVolt(), 1)).toBe('40.9')
    expect(fix(densityFromEF(0.1) / gatePerVolt(90), 1)).toBe('3.1')
    expect(fix(dosCone(0.1) * 1e-17, 2)).toBe('1.47')
    expect(Math.round((2 / cellArea()) * 1e14 / 1e12)).toBe(3818)
  })

  it('integrates the tight-binding density to two states per cell, peaks near ±t and matches the cone near zero', () => {
    const d = dosTB({ N: 160, bins: 120 })
    const dE = d[1].E - d[0].E
    expect(d.reduce((s, b) => s + b.g, 0) * dE).toBeCloseTo(2, 6)
    const peak = d.reduce((a, b) => (b.g > a.g ? b : a))
    expect(Math.abs(Math.abs(peak.E) - 2.7)).toBeLessThan(dE)
    const near = d.reduce((a, b) => (Math.abs(b.E - 0.3) < Math.abs(a.E - 0.3) ? b : a))
    expect(Math.abs(near.g / dosConeCell(near.E) - 1)).toBeLessThan(0.15)
  })
})

describe('bilayer graphene', () => {
  it('opens Uγ1/√(γ1² + U²): 97, 178, 238 and 279 meV, and never more than γ1', () => {
    expect([0.1, 0.2, 0.3, 0.4].map((U) => fix(bilayerGap(U) * 1000, 0))).toEqual(['97', '178', '238', '279'])
    expect(bilayerGap(100)).toBeLessThan(0.39)
    expect(bilayerGap(100)).toBeGreaterThan(0.389)
  })

  it('has a mass of 0.034 m, and its low band reaches U/2 at K', () => {
    expect(fix(bilayerMass(), 3)).toBe('0.034')
    expect(bilayerBands(0, 0.2).low).toBeCloseTo(0.1, 12)
    // the band minimum, at a ring around K, is half the gap
    let min = Infinity
    for (let e = 0; e < 0.3; e += 0.0001) min = Math.min(min, bilayerBands(e, 0.2).low)
    expect(2 * min).toBeCloseTo(bilayerGap(0.2), 5)
  })
})

describe('twisted bilayer', () => {
  it('has the moiré periods, atom counts and couplings the chapter and lab quote', () => {
    expect(fix(moirePeriod(5), 2)).toBe('2.82')
    expect(fix(moirePeriod(7), 2)).toBe('2.01')
    expect(fix(moirePeriod(10), 2)).toBe('1.41')
    expect(fix(moirePeriod(2), 2)).toBe('7.05')
    expect(fix(moirePeriod(1), 2)).toBe('14.09')
    expect(fix(moirePeriod(1.1), 2)).toBe('12.81')
    expect([5, 2, 1.1, 1].map((t) => Math.round(moireAtoms(t)))).toEqual([526, 3283, 10853, 13132])
    expect([5, 7, 10, 2, 1.1, 0.8].map((t) => fix(bmAlpha(t), 3))).toEqual(['0.129', '0.092', '0.064', '0.322', '0.585', '0.804'])
  })

  it('puts the first magic angle at 1.10° with w = 110 meV and the tight-binding velocity', () => {
    const m = magicAngle()
    expect(fix(m, 2)).toBe('1.10')
    expect(bmAlpha(m)).toBeCloseTo(ALPHA_MAGIC, 10)
    expect(fix(moirePeriod(m), 1)).toBe('12.8')
    expect(Math.round(moireAtoms(m) / 100) * 100).toBe(10900)
    expect(fix(0.246 / (2 * Math.sin((0.55 * Math.PI) / 180)), 1)).toBe('12.8')
    expect(fix(magicAngle({ v: V_F }), 2)).toBe('0.96')
  })
})

describe('TMDs and excitons', () => {
  it('turns the optical gaps into wavelengths and compares the splitting with kT', () => {
    expect(Math.round(wavelength(TMDS.MoS2.monoOptical))).toBe(659)
    expect(Math.round(wavelength(TMDS.WSe2.monoOptical))).toBe(751)
    expect(fix(kT(300), 4)).toBe('0.0259')
    expect(fix(TMDS.WSe2.socVB / kT(300), 1)).toBe('17.8')
  })

  it('binds a flat exciton by 4R at half the radius', () => {
    const g = exciton(EXCITON_CASES.GaAs.mu, EXCITON_CASES.GaAs.eps)
    expect(fix(g.R3 * 1000, 2)).toBe('4.74')
    expect(fix(g.a3, 2)).toBe('11.77')
    expect(fix(g.E2 * 1000, 2)).toBe('18.97')
    expect(fix(g.a2, 2)).toBe('5.88')
    expect(fix(g.E2 / kT(300), 1)).toBe('0.7')
    const t = exciton(EXCITON_CASES.TMD.mu, EXCITON_CASES.TMD.eps)
    expect(fix(t.R3, 3)).toBe('0.168')
    expect(fix(t.E2, 3)).toBe('0.672')
    expect(fix(t.a2, 2)).toBe('0.48')
    expect(fix(t.E2 / kT(300), 1)).toBe('26.0')
    const s = exciton(0.25, 9)
    expect(fix(s.R3 * 1000, 2)).toBe('41.99')
    expect(fix(s.E2, 3)).toBe('0.168')
    expect(level2D(1, 1)).toBe(4)
    expect(level3D(1, 2)).toBe(0.25)
  })
})
