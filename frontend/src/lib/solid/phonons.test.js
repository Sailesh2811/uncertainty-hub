import { describe, it, expect } from 'vitest'
import {
  monoOmega, omegaMax, groupVelocity, phaseVelocity, soundSpeed, foldToZone, displacement,
  symmetricEigenvalues, allowedK, ringFrequencies, ringDynamicalMatrix,
  diatomicOmega, zoneEdge, opticalTop, diatomicSound, diatomicMode, diatomicPattern, branchCount,
  dos1d, modesBelow, dosDebye, debyeFraction, einsteinFraction, debyeT3Fraction, molar, R_GAS,
  DEBYE_TEMPERATURES, kelvinOf, debyeFrequency, COPPER_CHAIN, meanPhotons,
} from './phonons.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('the monatomic chain', () => {
  it('has ω = 2√(C/M)|sin(ka/2)|, zero at k = 0 and largest at the zone edge', () => {
    close(monoOmega(0), 0)
    close(monoOmega(Math.PI), 2)
    close(monoOmega(Math.PI, { C: 4, M: 1 }), 4)
    close(omegaMax({ C: 9, M: 4 }), 3)
    close(monoOmega(Math.PI / 2), Math.SQRT2)
  })

  it('matches the ring of N atoms diagonalised directly', () => {
    for (const N of [5, 8, 12, 20]) {
      const exact = ringFrequencies(new Array(N).fill(1))
      const formula = allowedK(N).map((k) => monoOmega(k)).sort((a, b) => a - b)
      expect(exact).toHaveLength(N)
      exact.forEach((w, i) => close(w, formula[i], 6))
    }
  })

  it('gives the group velocity as the slope of ω(k), and sound as the small-k limit', () => {
    for (const k of [0.3, 1, 2, 3]) {
      const h = 1e-6
      close(groupVelocity(k), (monoOmega(k + h) - monoOmega(k - h)) / (2 * h), 6)
    }
    close(groupVelocity(Math.PI), 0)
    close(phaseVelocity(1e-6), soundSpeed(), 6)
    close(soundSpeed({ C: 4, M: 1, a: 2 }), 4)
  })

  it('folds k into the zone, and a wave and its alias move the atoms identically', () => {
    close(foldToZone(2.5 * Math.PI), Math.PI / 2)
    close(foldToZone(-1.5 * Math.PI), Math.PI / 2)
    close(foldToZone(Math.PI), -Math.PI)
    for (let n = 0; n < 10; n += 1) {
      close(displacement(n, Math.PI / 2), displacement(n, Math.PI / 2 + 2 * Math.PI), 9)
    }
  })
})

describe('the Jacobi eigensolver', () => {
  it('finds the eigenvalues of a known symmetric matrix', () => {
    const v = symmetricEigenvalues([[2, 1, 0], [1, 2, 1], [0, 1, 2]])
    close(v[0], 2 - Math.SQRT2)
    close(v[1], 2)
    close(v[2], 2 + Math.SQRT2)
  })

  it('builds a symmetric, mass-weighted ring matrix', () => {
    const D = ringDynamicalMatrix([2, 1, 2, 1])
    for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) close(D[i][j], D[j][i])
    close(D[0][1], -1 / Math.SQRT2)
  })
})

describe('the diatomic chain', () => {
  it('matches a ring of alternating masses diagonalised directly', () => {
    for (const [M1, M2, N] of [[2, 1, 4], [3, 1, 6], [1, 5, 5]]) {
      const masses = []
      for (let i = 0; i < 2 * N; i += 1) masses.push(i % 2 ? M2 : M1)
      const exact = ringFrequencies(masses)
      const formula = allowedK(N).flatMap((k) => {
        const o = diatomicOmega(k, { M1, M2 })
        return [o.acoustic, o.optical]
      }).sort((a, b) => a - b)
      exact.forEach((w, i) => close(w, formula[i], 6))
    }
  })

  it('opens a gap at the zone edge between √(2C/M1) and √(2C/M2)', () => {
    const e = diatomicOmega(Math.PI)
    close(e.acoustic, 1)
    close(e.optical, Math.SQRT2)
    const z = zoneEdge()
    close(z.low, 1)
    close(z.high, Math.SQRT2)
    close(z.gap, Math.SQRT2 - 1)
    close(zoneEdge({ M1: 1, M2: 1 }).gap, 0)
    close(opticalTop(), Math.sqrt(3))
    close(diatomicOmega(0).optical, Math.sqrt(3))
    close(diatomicSound(), 1 / Math.sqrt(6))
  })

  it('gives the golden-ratio frequencies at k = π/2a for M1 = 2, M2 = 1', () => {
    const o = diatomicOmega(Math.PI / 2)
    close(o.acoustic, (Math.sqrt(5) - 1) / 2)
    close(o.optical, (Math.sqrt(5) + 1) / 2)
  })

  it('moves the atoms in phase on the acoustic branch and against each other on the optical', () => {
    close(diatomicMode(0, 'acoustic').ratio, 1)
    close(diatomicMode(0, 'optical').ratio, -2)
    close(diatomicMode(0, 'optical', { M1: 3, M2: 1 }).ratio, -3)
    // At the zone edge each branch moves one sublattice only.
    const ac = diatomicMode(Math.PI, 'acoustic')
    close(ac.u[0], 1)
    close(Math.hypot(...ac.v), 0)
    const op = diatomicMode(Math.PI, 'optical')
    close(Math.hypot(...op.u), 0)
    close(op.v[0], 1)
  })

  it('returns eigenvectors of the 2 × 2 dynamical matrix', () => {
    const p = { C: 1, M1: 2, M2: 1, a: 1 }
    for (const k of [0.4, 1.3, 2.8]) {
      for (const b of ['acoustic', 'optical']) {
        const m = diatomicMode(k, b, p)
        // Equation of motion for atom 1: ω²M1 u = 2C u − C(1 + e^(−ika)) v.
        const [vr, vi] = m.v
        const cr = 1 + Math.cos(k)
        const ci = -Math.sin(k)
        const re = 2 * m.u[0] - (cr * vr - ci * vi)
        const im = 2 * m.u[1] - (cr * vi + ci * vr)
        close(m.omega ** 2 * p.M1 * m.u[0], re, 8)
        close(m.omega ** 2 * p.M1 * m.u[1], im, 8)
      }
    }
  })

  it('lays the atoms out with atom 2 at the middle of each cell', () => {
    const pat = diatomicPattern(0, 'optical', { cells: 3 })
    expect(pat.map((p) => p.x)).toEqual([0, 0.5, 1, 1.5, 2, 2.5])
    close(pat[0].d, 0.5)
    close(pat[1].d, -1)
  })

  it('counts 3 acoustic and 3p − 3 optical branches', () => {
    expect(branchCount(1)).toEqual({ acoustic: 3, optical: 0, total: 3 })
    expect(branchCount(2)).toEqual({ acoustic: 3, optical: 3, total: 6 })
  })
})

describe('density of states', () => {
  it('integrates to one mode per atom in 1D, and piles up at the zone edge', () => {
    let s = 0
    const n = 200000
    for (let i = 0; i < n; i += 1) s += dos1d(((i + 0.5) / n) * 2) * (2 / n)
    expect(s).toBeGreaterThan(0.99)
    close(modesBelow(1), 1 / 3)
    close(dos1d(1e-9), 1 / Math.PI, 6)
    expect(dos1d(1.999)).toBeGreaterThan(10 * dos1d(1))
  })

  it('agrees with a histogram of a large ring', () => {
    const w = ringFrequencies(new Array(200).fill(1))
    const below = w.filter((x) => x < 1).length / w.length
    expect(Math.abs(below - modesBelow(1))).toBeLessThan(0.01)
  })

  it('has the Debye form 9ω²/ωD³, integrating to 3', () => {
    let s = 0
    const n = 10000
    for (let i = 0; i < n; i += 1) s += dosDebye((i + 0.5) / n, 1) / n
    close(s, 3, 6)
  })
})

describe('heat capacity', () => {
  it('reaches Dulong-Petit at high T and the T³ law at low T', () => {
    close(debyeFraction(1000, 1), 1, 4)
    close(einsteinFraction(1000, 1), 1, 4)
    expect(Math.abs(debyeFraction(0.02, 1) / debyeT3Fraction(0.02, 1) - 1)).toBeLessThan(1e-4)
    close(molar(1), 3 * R_GAS)
  })

  it('makes Einstein fall exponentially and Debye only as T³', () => {
    expect(einsteinFraction(0.05, 1)).toBeLessThan(1e-5)
    expect(debyeFraction(0.05, 1)).toBeGreaterThan(0.009)
  })

  it('gives the numbers the chapter quotes', () => {
    expect(debyeFraction(0.1, 1).toFixed(4)).toBe('0.0758')
    expect(einsteinFraction(0.1, 1).toFixed(4)).toBe('0.0045')
    expect(debyeT3Fraction(0.1, 1).toFixed(4)).toBe('0.0779')
    expect(debyeFraction(1, 1).toFixed(3)).toBe('0.952')
    expect(einsteinFraction(1, 1).toFixed(3)).toBe('0.921')
    expect(molar(debyeFraction(300, 343)).toFixed(1)).toBe('23.4')
    expect(molar(debyeFraction(20, 343)).toFixed(3)).toBe('0.385')
    expect((3 * R_GAS).toFixed(2)).toBe('24.94')
    expect(DEBYE_TEMPERATURES.copper.theta).toBe(343)
    expect(DEBYE_TEMPERATURES.diamond.theta).toBe(2230)
    expect(DEBYE_TEMPERATURES.lead.theta).toBe(105)
  })
})

describe('real units', () => {
  it('gives the illustrative copper chain a sound speed near 4 km/s and a 4.9 THz band top', () => {
    expect(Math.round(soundSpeed(COPPER_CHAIN))).toBe(3940)
    expect((omegaMax(COPPER_CHAIN) / (2 * Math.PI) / 1e12).toFixed(1)).toBe('4.9')
    expect(Math.round(kelvinOf(omegaMax(COPPER_CHAIN) / (2 * Math.PI)))).toBe(235)
  })

  it('converts Debye temperatures to frequencies, and counts thermal phonons', () => {
    expect((debyeFrequency(343) / 1e12).toFixed(2)).toBe('7.15')
    expect((debyeFrequency(2230) / 1e12).toFixed(1)).toBe('46.5')
    expect(meanPhotons(5e9, 0.02).toExponential(1)).toBe('6.2e-6')
    expect(Math.round(meanPhotons(5e9, 300))).toBe(1250)
    expect(meanPhotons(5e12, 300).toFixed(2)).toBe('0.82')
  })
})
