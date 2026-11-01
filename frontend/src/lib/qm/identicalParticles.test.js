import { describe, it, expect } from 'vitest'
import {
  psi, simpson, meanX2, xab, twoParticle, jointDensity, exists, separation2, exchangeTerm, rmsSeparation,
  leftOverlap, sameHalf, numericSeparation2, numericNorm, exchange, det, slater, fill, e1eV, occupation,
  overlap, coincidence, visibility, KINDS,
} from './identicalParticles.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('one particle in a box', () => {
  it('normalised states with ⟨x²⟩ = 1/3 − 1/(2n²π²)', () => {
    for (const n of [1, 2, 3, 4]) {
      close(simpson((x) => psi(n, x) ** 2, 0, 1), 1, 8)
      close(simpson((x) => x * x * psi(n, x) ** 2, 0, 1), meanX2(n), 8)
    }
    close(meanX2(1), 0.282673, 6)
    close(meanX2(2), 0.320668, 6)
  })

  it('⟨x⟩ab matches its integral, and vanishes when a − b is even', () => {
    for (const [a, b] of [[1, 2], [1, 3], [2, 3], [1, 4], [2, 4]]) {
      close(xab(a, b), simpson((x) => x * psi(a, x) * psi(b, x), 0, 1), 8)
    }
    close(xab(1, 2), -16 / (9 * Math.PI ** 2))
    close(xab(1, 3), 0)
  })

  it('leftOverlap matches its integral', () => {
    for (const [a, b] of [[1, 2], [1, 3], [2, 3], [1, 1]]) {
      close(leftOverlap(a, b), simpson((x) => psi(a, x) * psi(b, x), 0, 0.5), 8)
    }
    close(leftOverlap(1, 2), 4 / (3 * Math.PI))
  })
})

describe('two particles', () => {
  it('every state is normalised, and the fermion pair in one level does not exist', () => {
    for (const k of KINDS) close(numericNorm(1, 2, k), 1, 6)
    close(numericNorm(1, 1, 'boson'), 1, 6)
    expect(exists(1, 1, 'fermion')).toBe(false)
    expect(twoParticle(1, 1, 'fermion', 0.2, 0.4)).toBeNull()
    expect(separation2(1, 1, 'fermion')).toBeNull()
  })

  it('bosons are symmetric and fermions antisymmetric under exchange', () => {
    for (const k of ['boson', 'fermion']) {
      const f = (x1, x2) => twoParticle(1, 2, k, x1, x2)
      const g = exchange(f)
      const sign = k === 'boson' ? 1 : -1
      for (const [x1, x2] of [[0.1, 0.6], [0.3, 0.8], [0.45, 0.2]]) close(g(x1, x2), sign * f(x1, x2))
    }
    const d = (x1, x2) => twoParticle(1, 2, 'dist', x1, x2)
    expect(Math.abs(exchange(d)(0.1, 0.6) - d(0.1, 0.6))).toBeGreaterThan(0.1)
  })

  it('fermions vanish on the diagonal', () => {
    for (const x of [0.1, 0.37, 0.5, 0.9]) close(twoParticle(1, 2, 'fermion', x, x), 0)
  })

  it('the exchange formula agrees with brute-force integration', () => {
    for (const [a, b] of [[1, 2], [1, 3], [2, 3]]) {
      for (const k of KINDS) close(separation2(a, b, k), numericSeparation2(a, b, k), 6)
    }
    close(exchangeTerm(1, 2), 2 * xab(1, 2) ** 2)
    close(exchangeTerm(1, 3), 0)
    expect(rmsSeparation(1, 2, 'fermion')).toBeGreaterThan(rmsSeparation(1, 2, 'dist'))
    expect(rmsSeparation(1, 2, 'boson')).toBeLessThan(rmsSeparation(1, 2, 'dist'))
  })

  it('same-half probability matches the joint density', () => {
    const sq = (k, lo, hi) => simpson((x1) => simpson((x2) => jointDensity(1, 2, k, x1, x2), lo, hi, 200), lo, hi, 200)
    for (const k of KINDS) close(sameHalf(1, 2, k), sq(k, 0, 0.5) + sq(k, 0.5, 1), 6)
  })
})

describe('determinants and filling', () => {
  it('det and the Slater determinant', () => {
    close(det([[1, 2], [3, 4]]), -2)
    close(det([[2, 0, 1], [1, 3, 2], [1, 1, 2]]), 6)
    close(slater([1, 2], [0.25, 0.75]), twoParticle(1, 2, 'fermion', 0.25, 0.75))
    close(slater([1, 2, 3], [0.3, 0.3, 0.7]), 0)
    expect(Math.abs(slater([1, 2, 3], [0.2, 0.5, 0.7]))).toBeGreaterThan(1)
  })

  it('fill counts levels for each kind', () => {
    expect(fill(5, 'fermion')).toEqual({ occ: [2, 2, 1], total: 19, top: 3, topEnergy: 9 })
    expect(fill(5, 'boson')).toEqual({ occ: [5], total: 5, top: 1, topEnergy: 1 })
    expect(fill(5, 'spinless').total).toBe(55)
    expect(fill(6, 'fermion').total).toBe(28)
  })

  it('E1 for an electron in a 1 nm box is 0.376 eV, four times that at 0.5 nm', () => {
    expect(e1eV(1)).toBeCloseTo(0.376, 3)
    close(e1eV(0.5), 4 * e1eV(1))
  })
})

describe('occupation and Hong-Ou-Mandel', () => {
  it('the three laws, and their agreement at large u', () => {
    expect(occupation(1, 'be')).toBeCloseTo(0.582, 3)
    expect(occupation(1, 'fd')).toBeCloseTo(0.269, 3)
    expect(occupation(1, 'mb')).toBeCloseTo(0.368, 3)
    expect(occupation(0.1, 'be')).toBeCloseTo(9.51, 2)
    expect(occupation(0.1, 'fd')).toBeCloseTo(0.475, 3)
    for (const law of ['be', 'fd']) expect(Math.abs(occupation(6, law) / occupation(6, 'mb') - 1)).toBeLessThan(0.003)
    expect(occupation(0, 'be')).toBe(Infinity)
  })

  it('coincidences: 0 for identical photons, ½ for distinguishable ones, 1 for fermions', () => {
    close(coincidence({ M: 1 }), 0)
    close(coincidence({ M: 0 }), 0.5)
    close(coincidence({ M: 1, kind: 'dist' }), 0.5)
    close(coincidence({ M: 1, kind: 'fermion' }), 1)
    close(overlap({ tau: 1 }), Math.exp(-1))
    expect(coincidence({ M: overlap({ tau: 1 }) })).toBeCloseTo(0.316, 3)
    close(coincidence({ M: overlap({ thetaDeg: 45 }) }), 0.25)
    close(coincidence({ M: overlap({ thetaDeg: 90 }) }), 0.5)
    close(visibility({ M: 0.9 }), 0.9)
    close(coincidence({ R: 0.6, M: 1 }), 0.04)
    expect(visibility({ R: 0.6, M: 1 })).toBeCloseTo(0.923, 3)
  })
})
