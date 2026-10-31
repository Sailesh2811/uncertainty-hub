import { describe, it, expect } from 'vitest'
import {
  TAU, transitionProbability, firstZero, sincArea, goldenRate, combRate, combRateGHz, combDetunings, firstOrderLeft,
  einsteinA, hydrogenLymanAlpha, rateAtFrequency, purcellFactor, purcellLifetime, beta, correlationSize, memoryTime,
  revivalTime, bathSpectrum, excitedFromSpectrum, exactDecay, lindbladDecay, integrateComb, DEFAULT_BATH, bathFromMHz,
  coherentAmplitude, meanNumber, fockDecay, poisson, thermalRates, moments, sci, C_LIGHT,
} from './masterEquation.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('first-order perturbation theory', () => {
  it('is V²t² on resonance, zero at Δ = 2π/t, and has area 2πV²t', () => {
    close(transitionProbability(0.002, 0, 100), 0.04)
    close(transitionProbability(0.002, firstZero(100), 100), 0)
    expect(sincArea(3)).toBeCloseTo(TAU * 3, 4)
    expect(sincArea(10)).toBeCloseTo(TAU * 10, 3)
  })

  it('tends to the resonant value as Δ goes to 0', () => {
    close(transitionProbability(0.3, 1e-7, 2), transitionProbability(0.3, 0, 2), 6)
  })
})

describe('the golden rule', () => {
  it('gives 2πg²/δ for a comb, the same from GHz', () => {
    const b = DEFAULT_BATH
    close(combRate(b.g, b.spacing), goldenRate(b.g, 1 / b.spacing))
    close(combRateGHz(0.01, 0.05), combRate(b.g, b.spacing))
    expect(combRate(b.g, b.spacing)).toBeCloseTo(0.0790, 4)
  })

  it('centres the comb on resonance', () => {
    const d = combDetunings(5, 1)
    expect(d).toEqual([-2, -1, 0, 1, 2])
  })

  it('first order tracks Γt once past the memory time and while Γt is small', () => {
    const b = DEFAULT_BATH
    const G = combRate(b.g, b.spacing)
    for (const t of [2, 3, 5]) expect(Math.abs(firstOrderLeft(t, b) - G * t) / (G * t)).toBeLessThan(0.07)
  })
})

describe('spontaneous emission', () => {
  it('hydrogen 2p to 1s: 10.20 eV, 121.5 nm, 0.745 a0, A = 6.27e8 per s, 1.60 ns', () => {
    const h = hydrogenLymanAlpha()
    expect(h.energyEV).toBeCloseTo(10.204, 3)
    expect(h.wavelength * 1e9).toBeCloseTo(121.50, 2)
    expect(h.zOverA0).toBeCloseTo(0.7449, 4)
    expect(h.A / 1e8).toBeCloseTo(6.27, 2)
    expect(h.lifetime * 1e9).toBeCloseTo(1.60, 2)
  })

  it('scales as ω³', () => {
    const d = hydrogenLymanAlpha().dipole
    close(einsteinA(2, d) / einsteinA(1, d), 8)
    const r5 = rateAtFrequency(5e9, d)
    expect(r5.lifetime / 3.156e7).toBeCloseTo(6.07, 2)
  })
})

describe('the Purcell factor', () => {
  it('is 76.0 for Q = 1,000 and V = (λ/n)³', () => {
    const F = purcellFactor(1000, 1)
    expect(F).toBeCloseTo(75.99, 2)
    expect(purcellLifetime(1, F) * 1000).toBeCloseTo(12.99, 2)
    expect(beta(F)).toBeCloseTo(0.987, 3)
    close(purcellFactor(10000, 10), F)
  })
})

describe('the bath correlation function', () => {
  it('falls in 2π/(Nδ) and returns at 2π/δ', () => {
    const b = DEFAULT_BATH
    close(correlationSize(0, b), 1)
    close(correlationSize(memoryTime(b), b), 0, 6)
    close(correlationSize(revivalTime(b.spacing), b), 1, 6)
    close(revivalTime(b.spacing), 20)
    expect(memoryTime(b)).toBeCloseTo(0.488, 3)
  })

  it('matches the direct sum of the mode phases', () => {
    const b = { N: 7, spacing: 0.4 }
    const d = combDetunings(b.N, b.spacing)
    for (const t of [0.3, 1.7, 5.2]) {
      const re = d.reduce((s, x) => s + Math.cos(x * t), 0)
      const im = d.reduce((s, x) => s + Math.sin(x * t), 0)
      close(correlationSize(t, b), Math.hypot(re, im) / b.N, 9)
    }
  })
})

describe('the exactly solvable bath', () => {
  it('has weights that sum to 1 and N + 1 eigenvalues', () => {
    const spec = bathSpectrum(DEFAULT_BATH)
    expect(spec).toHaveLength(42)
    close(spec.reduce((s, x) => s + x.weight, 0), 1, 9)
    close(excitedFromSpectrum(spec, 0), 1, 9)
  })

  it('agrees with a direct RK4 integration of the amplitudes', () => {
    for (const t of [5, 10, 30]) {
      expect(integrateComb(DEFAULT_BATH, t, 0.01)).toBeCloseTo(exactDecay([t], DEFAULT_BATH)[0], 6)
    }
    const small = bathFromMHz({ N: 5, gMHz: 20, spacingMHz: 30 })
    expect(integrateComb(small, 17, 0.005)).toBeCloseTo(exactDecay([17], small)[0], 6)
  })

  it('one mode gives a vacuum Rabi oscillation cos²(gt)', () => {
    const one = { N: 1, g: DEFAULT_BATH.g, spacing: DEFAULT_BATH.spacing }
    for (const t of [3, 12.5, 25, 40]) close(exactDecay([t], one)[0], Math.cos(one.g * t) ** 2, 9)
  })

  it('decays as e^(−Γt) before the revival and departs after it', () => {
    const b = DEFAULT_BATH
    expect(Math.abs(exactDecay([10], b)[0] - lindbladDecay(10, b))).toBeLessThan(0.005)
    expect(exactDecay([50], b)[0] - lindbladDecay(50, b)).toBeGreaterThan(0.8)
  })

  it('approaches e^(−Γt) as N grows at fixed spacing', () => {
    const base = DEFAULT_BATH
    const err = [3, 11, 41, 81].map((N) => Math.abs(exactDecay([5], { ...base, N })[0] - lindbladDecay(5, base)))
    for (let i = 1; i < err.length; i += 1) expect(err[i]).toBeLessThan(err[i - 1])
  })
})

describe('the damped cavity', () => {
  it('keeps a coherent state coherent, and thins a Fock state binomially', () => {
    close(coherentAmplitude(2, 1, Math.log(2)), Math.SQRT2)
    close(meanNumber(4, 1, Math.log(2)), 2)
    close(meanNumber(0, 1, Math.log(2), 0.5), 0.25)
    const f = fockDecay(4, 1, Math.log(2))
    f.forEach((p, m) => close(p, [1, 4, 6, 4, 1][m] / 16))
    const m = moments(f)
    close(m.mean, 2)
    close(m.variance, 1)
    const c = moments(poisson(2, 60))
    close(c.mean, 2)
    close(c.variance, 2)
  })

  it('obeys detailed balance in a thermal bath', () => {
    const r = thermalRates(1, 5e9, 0.05)
    expect(r.nbar).toBeCloseTo(0.0083, 4)
    close(r.ratio, r.boltzmann)
    expect(r.ratio).toBeCloseTo(121.4, 1)
    close(r.down - r.up, 1)
  })
})

describe('formatting', () => {
  it('writes powers of ten with a real minus and superscripts', () => {
    expect(sci(6.268e8, 2)).toBe('6.27 × 10⁸')
    expect(sci(1.6e-9, 1)).toBe('1.6 × 10⁻⁹')
    expect(C_LIGHT).toBe(299792458)
  })
})
