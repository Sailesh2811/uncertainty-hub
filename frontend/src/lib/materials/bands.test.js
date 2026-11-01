import { describe, it, expect } from 'vitest'
import {
  C_E, kT, MATERIALS, bandGap, parabolicEnergy, curvatureMass, effectiveDos, bandDos, intrinsicDensity,
  intrinsicOffset, fermiLevel, pnJunction, pnBands, algaasGap, bandOffsets, infiniteWellLevel, quantumWell,
  cutoffWavelength, DETECTORS, chargingEnergy,
} from './bands.js'
import { intrinsicRatio } from '../solid/electrons.js'

const fix = (v, d) => v.toFixed(d)

describe('band gaps and masses', () => {
  it('follows the Varshni fit to the 300 K textbook gaps', () => {
    expect(fix(bandGap('Si', 300), 4)).toBe('1.1245')
    expect(fix(bandGap('Si', 0), 2)).toBe('1.17')
    expect(fix(bandGap('Ge', 300), 2)).toBe('0.66')
    expect(fix(bandGap('GaAs', 300), 2)).toBe('1.42')
    expect(fix(bandGap('Si', 400), 4)).toBe('1.0969')
    // The gap shrinks monotonically as the crystal warms.
    for (const m of Object.keys(MATERIALS)) expect(bandGap(m, 400)).toBeLessThan(bandGap(m, 4))
  })

  it('reads a mass off a parabola by its curvature', () => {
    expect(fix(curvatureMass((k) => parabolicEnergy(k, 0.067), 0.3), 4)).toBe('0.0670')
    expect(fix(curvatureMass((k) => parabolicEnergy(k, 0.5), 0.2), 4)).toBe('0.5000')
    expect(fix(parabolicEnergy(0.5, 0.067), 4)).toBe('0.1422')
    expect(fix(parabolicEnergy(0.5, 1), 4)).toBe('0.0095')
    expect(fix(C_E, 4)).toBe('0.0381')
  })
})

describe('carriers', () => {
  it('gives Nc, Nv and ni at 300 K', () => {
    const { Nc, Nv } = bandDos('Si', 300)
    expect(fix(Nc / 1e19, 2)).toBe('2.82')
    expect(fix(Nv / 1e19, 2)).toBe('1.83')
    // A free-electron mass gives the familiar 2.5 × 10¹⁹ per cm³ at 300 K.
    expect(fix(effectiveDos(1, 300) / 1e19, 2)).toBe('2.51')
    expect(fix(intrinsicDensity('Si', 300) / 1e9, 2)).toBe('8.14')
    expect(fix(intrinsicDensity('Ge', 300) / 1e13, 2)).toBe('1.72')
    expect(fix(intrinsicDensity('GaAs', 300) / 1e6, 2)).toBe('2.11')
    expect(Math.round(intrinsicDensity('Ge', 300) / intrinsicDensity('Si', 300) / 100) * 100).toBe(2100)
    expect(Math.round(intrinsicDensity('Si', 300) / intrinsicDensity('GaAs', 300) / 50) * 50).toBe(3850)
    expect(Math.round(intrinsicDensity('Si', 400) / intrinsicDensity('Si', 300) / 10) * 10).toBe(530)
    expect(fix(intrinsicDensity('Si', 350) / intrinsicDensity('Si', 300), 1)).toBe('35.1')
    expect(fix(intrinsicRatio(1.12, 300, 350), 1)).toBe('27.8')
    expect(fix(intrinsicOffset('GaAs', 300) * 1000, 1)).toBe('37.8')
  })

  it('holds np = ni² whatever the doping', () => {
    for (const Nd of [1e15, 1e16]) {
      const r = fermiLevel('Si', 300, { Nd })
      expect(r.n * r.p / intrinsicDensity('Si', 300) ** 2).toBeCloseTo(1, 6)
    }
  })

  it('puts EF at Ei in a pure crystal, even when every carrier has frozen out', () => {
    const r = fermiLevel('Si', 4)
    expect(r.fromEi).toBe(0)
    expect(r.EF).toBeGreaterThan(0.5)
    expect(r.n).toBeLessThan(1)
  })

  it('doped silicon at 300 K, 77 K and 4 K', () => {
    const r = fermiLevel('Si', 300, { Nd: 1e16 })
    expect(fix(r.n / 1e15, 2)).toBe('9.96')
    expect(Math.round(r.p)).toBe(6648)
    expect(fix(r.belowEc, 3)).toBe('0.205')
    expect(fix(r.fromEi, 3)).toBe('0.362')
    expect(fix(r.ionised * 100, 1)).toBe('99.6')
    expect(fix(intrinsicDensity('Si', 300) ** 2 / 1e16 / 1e3, 1)).toBe('6.6')
    const cold = fermiLevel('Si', 77, { Nd: 1e16 })
    expect(fix(cold.ionised * 100, 1)).toBe('36.4')
    expect(fix(cold.n / 1e15, 2)).toBe('3.64')
    const frozen = fermiLevel('Si', 4, { Nd: 1e16 })
    expect(frozen.n).toBeLessThan(1)
    expect(fix(frozen.ionised * 100, 1)).toBe('0.0')
    expect(Math.round(MATERIALS.Si.Ed / kT(4))).toBe(131)
    const hot = fermiLevel('Si', 400, { Nd: 1e16 })
    expect([fix(hot.ionised * 100, 1), fix(hot.n / 1e15, 2)]).toEqual(['99.8', '9.98'])
    const p = fermiLevel('Si', 300, { Na: 1e16 })
    expect([fix(p.ionised * 100, 1), fix(p.fromEi, 3)]).toEqual(['98.8', '-0.362'])
    const ge = fermiLevel('Ge', 500, { Nd: 1e15 })
    expect([fix(ge.n / 1e16, 2), fix(ge.p / 1e16, 2)]).toEqual(['1.67', '1.57'])
  })
})

describe('the p-n junction', () => {
  it('Si, 10¹⁷ and 10¹⁶ at 300 K, with and without bias', () => {
    const j = pnJunction('Si', 300, { Na: 1e17, Nd: 1e16 })
    expect([fix(j.Vbi, 3), fix(j.W, 3), fix(j.xn, 3), fix(j.xp, 3), fix(j.Emax, 1)]).toEqual(['0.785', '0.337', '0.306', '0.031', '46.6'])
    const rev = pnJunction('Si', 300, { Na: 1e17, Nd: 1e16, V: -2 })
    expect([fix(rev.drop, 3), fix(rev.W, 3), fix(rev.Emax, 1)]).toEqual(['2.785', '0.635', '87.7'])
    const fwd = pnJunction('Si', 300, { Na: 1e17, Nd: 1e16, V: 0.5 })
    expect([fix(fwd.drop, 3), fix(fwd.W, 3)]).toEqual(['0.285', '0.203'])
    const sym = pnJunction('Si', 300, { Na: 1e16, Nd: 1e16 })
    expect([fix(sym.Vbi, 3), fix(sym.W, 3), fix(sym.xn, 3)]).toEqual(['0.725', '0.437', '0.218'])
    // Charge balance: Na xp = Nd xn.
    expect(1e17 * j.xp).toBeCloseTo(1e16 * j.xn, -10)
  })

  it('draws bands that bend by the drop, with Fermi levels split by the bias', () => {
    for (const V of [-2, 0, 0.5]) {
      const b = pnBands('Si', 300, { Na: 1e17, Nd: 1e16, V })
      expect(b.Ec(-1) - b.Ec(1)).toBeCloseTo(b.drop, 9)
      expect(b.EFn - b.EFp).toBeCloseTo(V, 9)
      expect(b.Ec(0.1) - b.Ev(0.1)).toBeCloseTo(b.Eg, 9)
    }
    expect(fix(pnBands('Si', 300, { Na: 1e17, Nd: 1e16 }).EFp, 3)).toBe('0.135')
  })
})

describe('heterostructures and wells', () => {
  it('AlGaAs gaps and offsets', () => {
    expect(fix(algaasGap(0.3), 4)).toBe('1.7981')
    const o = bandOffsets(0.3)
    expect([fix(o.dEg, 3), fix(o.dEc, 3), fix(o.dEv, 3)]).toEqual(['0.374', '0.243', '0.131'])
  })

  it('GaAs well levels in meV', () => {
    const meV = (L, x) => quantumWell(L, x).levels.map((E) => fix(E * 1000, 1))
    expect(fix(quantumWell(10, 0.3).depth * 1000, 1)).toBe('243.2')
    expect(meV(10, 0.3)).toEqual(['32.5', '124.8', '240.3'])
    expect(meV(20, 0.3)).toHaveLength(5)
    expect(meV(20, 0.3)[0]).toBe('10.5')
    expect(meV(5, 0.3)).toEqual(['82.2', '242.3'])
    expect(meV(2, 0.3)).toEqual(['175.5'])
    expect(meV(10, 0.1)[0]).toBe('23.1')
    expect(fix(quantumWell(10, 0.1).depth * 1000, 1)).toBe('81.1')
    expect(fix(infiniteWellLevel(1, 10) * 1000, 1)).toBe('56.1')
    // A finite well always sits below the infinite one of the same width.
    for (const L of [2, 5, 10, 20]) expect(quantumWell(L, 0.3).levels[0]).toBeLessThan(infiniteWellLevel(1, L))
  })
})

describe('devices', () => {
  it('cutoff wavelengths and a dot charging energy', () => {
    const cut = (k) => Math.round(cutoffWavelength(DETECTORS[k].Eg))
    expect([cut('GaAs'), cut('Si'), cut('InGaAs'), cut('Ge')]).toEqual([873, 1107, 1653, 1879])
    expect(fix(1239.84198 / 1550, 2)).toBe('0.80')
    expect(fix(chargingEnergy(50, 11.9), 2)).toBe('3.80')
    expect(fix(kT(300) * 1000, 2)).toBe('25.85')
    expect(fix(kT(0.1) * 1e6, 2)).toBe('8.62')
    expect(Math.round(chargingEnergy(50, 11.9) / (kT(0.1) * 1000))).toBe(441)
  })
})
