import { describe, it, expect } from 'vitest'
import {
  energy, raiseFactor, lowerFactor, lowering, raising, numberOperator, commutator, matMul, psi, density,
  turningPoint, classicalDensity, simpson, forbiddenProbability, countNodes, x2, x2Numeric, uncertaintyProduct,
  poisson, photonNumbers, numberStats, coherentCentre, coherentDensity, coherentAmplitudes, quantumJ, quantumMicroeV,
  quantumKelvin, thermalOccupation, oscillatorLength, groundSpread, AMU, cosPotential, parabola, parabolaError,
  anharmonicLevel, transition,
} from './harmonicOscillator.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('the ladder', () => {
  it('has levels n + ½ and factors √(n + 1), √n', () => {
    expect([0, 1, 2, 3].map(energy)).toEqual([0.5, 1.5, 2.5, 3.5])
    close(raiseFactor(2), Math.sqrt(3))
    close(lowerFactor(0), 0)
    close(raiseFactor(1) * raiseFactor(2), Math.sqrt(6))
  })

  it('builds a, a† and N, and the truncated commutator', () => {
    const a = lowering(4)
    close(a[0][1], 1)
    close(a[2][3], Math.sqrt(3))
    expect(raising(4)[1][0]).toBeCloseTo(1, 12)
    const N = numberOperator(5)
    expect(N.map((r, i) => Math.round(r[i]))).toEqual([0, 1, 2, 3, 4])
    for (const n of [3, 4, 6]) {
      const c = commutator(n)
      const diag = c.map((r, i) => Math.round(r[i] * 1e9) / 1e9)
      expect(diag).toEqual([...Array(n - 1).fill(1), -(n - 1)])
      // A commutator has trace 0.
      close(diag.reduce((s, x) => s + x, 0), 0)
    }
    // a†a in the full product agrees with matMul.
    expect(matMul(raising(3), lowering(3))[2][2]).toBeCloseTo(2, 12)
  })
})

describe('wavefunctions', () => {
  it('are normalised and orthogonal, with n nodes', () => {
    for (const n of [0, 1, 2, 5, 12]) {
      close(simpson((x) => density(n, x), -15, 15, 6000), 1, 6)
      expect(countNodes(n)).toBe(n)
    }
    close(simpson((x) => psi(1, x) * psi(3, x), -15, 15, 6000), 0, 8)
    close(psi(0, 0), Math.PI ** -0.25)
    close(psi(1, 0.7), Math.SQRT2 * 0.7 * psi(0, 0.7))
  })

  it('reach past the turning points: erfc(1) for the ground state', () => {
    close(turningPoint(3), Math.sqrt(7))
    close(forbiddenProbability(0), 0.157299207, 6)
    expect(forbiddenProbability(1)).toBeCloseTo(0.1116, 4)
    expect(forbiddenProbability(10)).toBeCloseTo(0.0601, 4)
  })

  it('compares with the classical density', () => {
    // Time spent in |ξ| < A/2 is (2/π) arcsin(½) = 1/3.
    close(simpson((x) => classicalDensity(2, x), -1, 1, 2000), 1 / 3, 8)
    expect(density(20, 0)).toBeCloseTo(0.0994, 4)
    expect(classicalDensity(turningPoint(20), 0)).toBeCloseTo(0.0497, 4)
  })
})

describe('uncertainty', () => {
  it('⟨ξ²⟩ = n + ½ from the wavefunction', () => {
    for (const n of [0, 1, 2, 7]) close(x2Numeric(n), x2(n), 6)
    close(uncertaintyProduct(0), 0.5)
    close(uncertaintyProduct(2), 2.5)
  })
})

describe('coherent states', () => {
  it('are Poisson with mean and variance |α|²', () => {
    const s = numberStats(photonNumbers(2, 80))
    close(s.mean, 4, 9)
    close(s.variance, 4, 8)
    close(poisson(4, 0), Math.exp(-4))
    close(poisson(4, 3), poisson(4, 4))
    expect(poisson(4, 4)).toBeCloseTo(0.1954, 4)
    expect(poisson(9, 0)).toBeCloseTo(1.234e-4, 7)
  })

  it('are eigenstates of a, and move on the classical circle', () => {
    const c = coherentAmplitudes(1.5, 60)
    const a = lowering(61)
    const ac = a.map((row) => row.reduce((s, x, k) => s + x * c[k], 0))
    for (let n = 0; n < 40; n += 1) close(ac[n], 1.5 * c[n], 9)
    close(coherentCentre(2, 0, 0).x, 2 * Math.SQRT2)
    close(coherentCentre(4, 0, Math.PI / 2).p, -4 * Math.SQRT2)
    close(simpson((x) => coherentDensity(2, 0, 1, x), -15, 15, 4000), 1, 8)
  })
})

describe('physical oscillators', () => {
  it('a 5 GHz resonator: 20.7 µeV, 0.24 K, occupations', () => {
    expect(quantumJ(5e9)).toBeCloseTo(3.313e-24, 27)
    expect(quantumMicroeV(5e9)).toBeCloseTo(20.68, 2)
    expect(quantumKelvin(5e9)).toBeCloseTo(0.240, 3)
    expect(thermalOccupation(5e9, 0.02)).toBeCloseTo(6.16e-6, 8)
    expect(thermalOccupation(5e9, 0.1)).toBeCloseTo(0.0998, 4)
    expect(thermalOccupation(5e9, 4)).toBeCloseTo(16.17, 2)
  })

  it('a calcium ion in a 1 MHz trap: x0 15.9 nm, Δx 11.2 nm', () => {
    expect(oscillatorLength(40 * AMU, 1e6) * 1e9).toBeCloseTo(15.9, 1)
    expect(groundSpread(40 * AMU, 1e6) * 1e9).toBeCloseTo(11.2, 1)
  })

  it('the cosine potential and its parabola', () => {
    close(cosPotential(0.5), 0.122417, 6)
    close(parabola(0.5), 0.125)
    expect(parabolaError(0.5)).toBeCloseTo(0.021, 3)
    expect(parabolaError(1)).toBeCloseTo(0.088, 3)
  })

  it('transmon gaps fall by α each rung', () => {
    expect(transition(1, 5, -0.25)).toBeCloseTo(4.75, 12)
    expect(transition(2, 5, -0.25)).toBeCloseTo(4.5, 12)
    close(anharmonicLevel(2, 5, -0.25) - anharmonicLevel(1, 5, -0.25), transition(1, 5, -0.25))
    close(transition(2, 5, 0), 5)
  })
})
