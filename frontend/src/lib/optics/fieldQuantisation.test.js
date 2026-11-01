import { describe, it, expect } from 'vitest'
import {
  C, H, HBAR, KB, EPS0, E_CHARGE, A0, mode1D, modeLadder, freeSpectralRange, modeNumber, count1D, count3D,
  countFormula, modeDensity, modesInBand, bandWidthHz, levelEnergy, zeroPoint, energySplit, fieldPerPhoton,
  meanSquareField, couplingHz, CAVITIES, occupation, planck, rayleighJeans, peakFrequency, WIEN_X,
  radiationConstant, casimirPressure, casimirForce, zeroPointSum1D,
} from './fieldQuantisation.js'

const rel = (a, b, tol = 1e-9) => expect(Math.abs(a - b) / Math.abs(b)).toBeLessThan(tol)

describe('cavity modes', () => {
  it('a 1D cavity has modes at n c / 2L, spaced by c / 2L', () => {
    rel(mode1D(0.025, 1), 5.99584916e9)
    expect(modeLadder(0.025, 4).map((f) => +(f / 1e9).toFixed(3))).toEqual([5.996, 11.992, 17.988, 23.983])
    rel(freeSpectralRange(0.1), 1.49896229e9)
    rel(modeNumber(0.1, 1.55e-6), 129032.258064516, 1e-9)
    expect(count1D(0.025, 30e9)).toBe(5)
  })

  it('counts 3D modes by brute force, and the count approaches 8π f³ V / 3c³ from below', () => {
    // Brute force over every triple, independently of count3D.
    const brute = (L, f) => {
      const R = (2 * L * f) / C
      let n = 0
      for (let i = 1; i <= R; i += 1) for (let j = 1; j <= R; j += 1) for (let k = 1; k <= R; k += 1) {
        if (i * i + j * j + k * k <= R * R * (1 + 1e-12)) n += 1
      }
      return 2 * n
    }
    for (const f of [10e9, 20e9, 30e9, 50e9]) expect(count3D(0.03, f)).toBe(brute(0.03, f))
    expect([10e9, 30e9, 200e9].map((f) => count3D(0.03, f))).toEqual([2, 156, 63508])
    const ratios = [10e9, 30e9, 100e9, 200e9].map((f) => count3D(0.03, f) / countFormula(0.03 ** 3, f))
    for (let i = 1; i < ratios.length; i += 1) expect(ratios[i]).toBeGreaterThan(ratios[i - 1])
    expect(ratios[3]).toBeCloseTo(0.946, 3)
    expect(countFormula(0.03 ** 3, 30e9)).toBeCloseTo(226.7, 1)
  })

  it('the mode density is the derivative of the smooth count per volume', () => {
    const nu = 1e12
    const d = 1e6
    rel((countFormula(1, nu + d) - countFormula(1, nu - d)) / (2 * d), modeDensity(nu), 1e-6)
  })

  it('1 cm³ holds about 4.0 × 10¹¹ modes between 500 and 501 nm', () => {
    rel(bandWidthHz(500e-9, 1e-9), 1.199169832e12)
    const n = modesInBand(1e-6, C / 500e-9, bandWidthHz(500e-9, 1e-9))
    expect(n / 1e11).toBeCloseTo(4.02, 2)
  })
})

describe('one mode is an oscillator', () => {
  it('levels sit at (n + ½) h f and the electric and magnetic energy share a constant sum', () => {
    rel(levelEnergy(7e9, 0), zeroPoint(7e9))
    rel(levelEnergy(7e9, 3) - levelEnergy(7e9, 2), H * 7e9)
    expect(zeroPoint(7e9) / E_CHARGE * 1e6).toBeCloseTo(14.47, 2)
    for (const ph of [0, 0.3, 1, 2.5]) {
      const s = energySplit(ph)
      expect(s.electric + s.magnetic).toBeCloseTo(1, 12)
    }
  })

  it('E1 comes from half the zero-point energy being electric', () => {
    for (const c of CAVITIES) {
      const E = fieldPerPhoton(c.f, c.V)
      rel(EPS0 * E * E * c.V, (HBAR * 2 * Math.PI * c.f) / 2)
    }
    expect(meanSquareField(0)).toBe(1)
    expect(meanSquareField(1)).toBe(3)
  })

  it('the three example cavities: E1 and the coupling to a dipole e·a0', () => {
    const [box, micro, cpw] = CAVITIES.map((c) => fieldPerPhoton(c.f, c.V))
    expect(box * 1e4).toBeCloseTo(2.05, 2)
    expect(cpw).toBeCloseTo(0.555, 3)
    expect(micro / 1e5).toBeCloseTo(2.69, 2)
    const d = E_CHARGE * A0
    expect(couplingHz(d, box)).toBeCloseTo(2.62, 2)
    expect(couplingHz(d, cpw) / 1e3).toBeCloseTo(7.10, 2)
    expect(couplingHz(d, micro) / 1e9).toBeCloseTo(3.44, 2)
    // A transmon at g/2π = 100 MHz in the coplanar field acts like a dipole of about 14,000 e·a0.
    expect(Math.round(((1e8 * H) / cpw / d) / 1000)).toBe(14)
  })
})

describe('Planck', () => {
  it('a mode holds 1/(e^(hf/kT) − 1) photons', () => {
    expect(occupation(5e9, 0.02) * 1e6).toBeCloseTo(6.16, 2)
    expect(occupation(5e9, 300)).toBeCloseTo(1249.7, 1)
    expect(occupation(7e9, 0.02) * 1e8).toBeCloseTo(5.07, 2)
    expect(occupation(C / 500e-9, 300)).toBeLessThan(1e-41)
    expect(occupation(1e9, 0)).toBe(0)
  })

  it('Planck matches Rayleigh-Jeans at low frequency and falls far below it at high', () => {
    expect(planck(5e9, 300) / rayleighJeans(5e9, 300)).toBeCloseTo(0.9996, 4)
    expect(planck(1e14, 300) / rayleighJeans(1e14, 300)).toBeLessThan(1e-5)
  })

  it('peaks where Wien says, and integrates to a T⁴', () => {
    const T = 300
    const h = 1e9
    const nu = peakFrequency(T)
    expect(planck(nu, T)).toBeGreaterThan(planck(nu - 1e11, T))
    expect(planck(nu, T)).toBeGreaterThan(planck(nu + 1e11, T))
    expect(nu / 1e12).toBeCloseTo(17.64, 2)
    expect(peakFrequency(2.725) / 1e9).toBeCloseTo(160.2, 1)
    expect(C / peakFrequency(5800) * 1e9).toBeCloseTo(879, 0)
    let sum = 0
    for (let f = h / 2; f < 3e14; f += h) sum += planck(f, T) * h
    rel(sum, radiationConstant() * T ** 4, 1e-4)
    expect(WIEN_X).toBeCloseTo(3 * (1 - Math.exp(-WIEN_X)), 12)
    expect(KB).toBe(1.380649e-23)
  })
})

describe('Casimir', () => {
  it('pressure π²ħc/(240 d⁴): 1.30 mPa at 1 µm, 13.0 Pa at 100 nm, sixteen times per halving', () => {
    expect(casimirPressure(1e-6) * 1e3).toBeCloseTo(1.300, 3)
    expect(casimirPressure(1e-7)).toBeCloseTo(13.0, 1)
    rel(casimirPressure(0.5e-6) / casimirPressure(1e-6), 16)
    expect(casimirPressure(0.5e-6)).toBeCloseTo(0.0208, 4)
    expect(casimirForce(1e-6, 1e-4) * 1e7).toBeCloseTo(1.30, 2)
    expect(casimirPressure(1e-6) / 101325 * 1e8).toBeCloseTo(1.28, 2)
  })

  it('the zero-point sum grows without bound as the cut-off rises', () => {
    const a = zeroPointSum1D(0.025, 30e9)
    const b = zeroPointSum1D(0.025, 300e9)
    rel(a, (H * (5.99584916e9 * 15)) / 2, 1e-8)
    expect(b / a).toBeCloseTo(85, 6)
  })
})
