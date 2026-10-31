import { describe, it, expect } from 'vitest'
import {
  lorentz, lorentzFull, rabiFromField, intensityOfField, fieldOfIntensity, rabiP1, rabiMax, generalisedRabi,
  exactTwoLevel, floquetRabi, exactResonance, blochSiegert, saturation, omegaForS, steadyPop, powerWidth,
  satIntensity, steadyFromMasterEquation, blochEvolution, dressedEnergies, dressedWeight, fockExcited, poisson,
  inversion, fieldWeights, collapseEnvelope, collapseTime, revivalTime, revivalPeak, maxAbsInversion, TAU, fmt,
} from './lightMatter.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('the Lorentz atom', () => {
  it('has a Lorentzian absorption of full width γ and a dispersion that peaks at ±½', () => {
    close(lorentz(0, 1).absorption, 1)
    close(lorentz(0, 1).dispersion, 0)
    close(lorentz(0.5, 1).absorption, 0.5)
    close(lorentz(0.5, 1).dispersion, -0.5)
    close(lorentz(-0.5, 1).dispersion, 0.5)
    close(lorentz(1, 1).absorption, 0.2)
    close(lorentz(1.5, 1).absorption, 0.1)
    // The dispersion is largest in size at Δ = γ/2.
    for (const d of [0.3, 0.45, 0.55, 0.8]) expect(Math.abs(lorentz(d, 1).dispersion)).toBeLessThan(0.5)
  })

  it('reduces to the near-resonance form close to ω0', () => {
    const w0 = 1000
    const gamma = 1
    const peak = lorentzFull(w0, w0, gamma)[1]
    for (const d of [-1, -0.5, 0.5, 2]) {
      const [re, im] = lorentzFull(w0 + d, w0, gamma)
      expect(im / peak).toBeCloseTo(lorentz(d, gamma).absorption, 2)
      // Sign convention: D is positive below resonance, where re > 0.
      expect(Math.sign(re)).toBe(Math.sign(lorentz(d, gamma).dispersion))
    }
  })
})

describe('the dipole coupling', () => {
  it('gives Ω/2π = 12.8 MHz for d = e a0 in 1 kV/m, at 132.7 mW/cm²', () => {
    const ea0 = 1.602176634e-19 * 5.29177210903e-11
    expect(rabiFromField(ea0, 1e3) / TAU / 1e6).toBeCloseTo(12.795, 2)
    expect(intensityOfField(1e3) / 10).toBeCloseTo(132.72, 1)
    close(fieldOfIntensity(intensityOfField(1234)), 1234, 6)
    expect((Math.PI / rabiFromField(ea0, 1e3)) * 1e9).toBeCloseTo(39.08, 1)
  })
})

describe('Rabi and the rotating wave approximation', () => {
  it('Rabi’s formula: peaks 1, ½ and ⅕ at Δ = 0, Ω, 2Ω', () => {
    close(rabiMax(1, 0), 1)
    close(rabiMax(1, 1), 0.5)
    close(rabiMax(1, 2), 0.2)
    close(rabiMax(1, 3), 0.1)
    close(generalisedRabi(1, 1), Math.SQRT2)
    close(rabiP1(Math.PI / Math.SQRT2, 1, 1), 0.5)
  })

  it('the exact evolution agrees with the RWA for a weak drive', () => {
    const r = 0.01
    const pts = exactTwoLevel({ w0: 1, w: 1, Omega: r, tEnd: Math.PI / r, steps: 80 })
    let gap = 0
    for (const p of pts) gap = Math.max(gap, Math.abs(p.pe - rabiP1(p.t, r, 0)))
    expect(gap).toBeLessThan(0.004)
    expect(pts[pts.length - 1].pe).toBeGreaterThan(0.999)
  })

  it('the wobble is about Ω/(4ω0): 0.025 at 0.1 and 0.074 at 0.3 over a π pulse', () => {
    for (const [r, want] of [[0.1, '0.025'], [0.3, '0.074']]) {
      const pts = exactTwoLevel({ w0: 1, w: 1, Omega: r, tEnd: Math.PI / r, steps: 120 })
      let gap = 0
      for (const p of pts) gap = Math.max(gap, Math.abs(p.pe - rabiP1(p.t, r, 0)))
      expect(fmt(gap)).toBe(want)
      expect(gap / (r / 4)).toBeGreaterThan(0.95)
      expect(gap / (r / 4)).toBeLessThan(1.05)
    }
  })

  it('the Floquet Rabi frequency is √(Ω² + Δ²) for a weak drive', () => {
    for (const d of [-0.01, 0, 0.005, 0.02]) {
      expect(floquetRabi({ w0: 1, w: 1 + d, Omega: 0.01, steps: 1500 })).toBeCloseTo(generalisedRabi(0.01, d), 4)
    }
  })

  it('the exact resonance moves up by the Bloch-Siegert shift Ω²/(4ω0)', () => {
    const res1 = exactResonance({ w0: 1, Omega: 0.1, span: 0.1 * 0.1 * 0.6 + 0.002, points: 13, steps: 1200 }).w
    expect(fmt(res1, 4)).toBe('1.0025')
    close(blochSiegert(0.1, 1), 0.0025)
    expect(Math.abs((res1 - 1) / blochSiegert(0.1, 1) - 1)).toBeLessThan(0.01)
    const res3 = exactResonance({ w0: 1, Omega: 0.3, span: 0.3 * 0.3 * 0.6 + 0.002, points: 13, steps: 1200 }).w
    expect(fmt(res3, 4)).toBe('1.0216')
    expect(fmt(1 + blochSiegert(0.3, 1), 4)).toBe('1.0225')
  })

  it('the largest transfer from |g⟩ is biased the other way, as the chapter’s trap says', () => {
    const best = (w) => Math.max(...exactTwoLevel({ w0: 1, w, Omega: 0.1, tEnd: 2.2 * Math.PI / 0.1, steps: 100 }).map((p) => p.pe))
    expect(best(0.9975)).toBeGreaterThan(best(1))
    expect(best(1)).toBeGreaterThan(best(1.0025))
  })
})

describe('the optical Bloch equations with radiative damping', () => {
  it('agrees with the qubit master equation of open_quantum_systems', () => {
    for (const [s, d] of [[1, 0], [3, 0.5], [10, -2], [0.2, 1]]) {
      const me = steadyFromMasterEquation(s, d)
      close(me.excited, steadyPop(s, d, 1), 8)
      close(me.formula, steadyPop(s, d, 1), 8)
    }
    close(saturation(omegaForS(3, 1), 1), 3)
  })

  it('saturates below ½: 0.25, 0.375, 0.455, 0.476; 0.1875 at Δ = Γ', () => {
    close(steadyPop(1, 0, 1), 0.25)
    close(steadyPop(3, 0, 1), 0.375)
    expect(fmt(steadyPop(10, 0, 1))).toBe('0.455')
    expect(fmt(steadyPop(20, 0, 1))).toBe('0.476')
    close(steadyPop(3, 1, 1), 0.1875)
    close(steadyPop(4, 0, 1), 0.4)
    for (const s of [1, 10, 100, 1e4]) expect(steadyPop(s, 0, 1)).toBeLessThan(0.5)
  })

  it('power broadens to Γ√(1 + s): 1.05, 2, 3.32; three times at s = 8', () => {
    expect(fmt(powerWidth(0.1, 1), 2)).toBe('1.05')
    close(powerWidth(3, 1), 2)
    expect(fmt(powerWidth(10, 1), 2)).toBe('3.32')
    close(powerWidth(8, 1), 3)
    expect(fmt(steadyPop(0.1, 0, 1))).toBe('0.045')
    // Half maximum really is at half the width.
    for (const s of [0.1, 3, 10]) close(steadyPop(s, powerWidth(s, 1) / 2, 1), steadyPop(s, 0, 1) / 2)
  })

  it('rubidium: Isat 1.67 mW/cm²; at 10 mW/cm², s = 5.99, 0.428, 1.63 × 10⁷ per s, 16.0 MHz', () => {
    const G = TAU * 6.065e6
    const Isat = satIntensity(G, 780.241e-9) / 10
    expect(Isat).toBeCloseTo(1.669, 3)
    const s = 10 / Isat
    expect(s).toBeCloseTo(5.99, 2)
    expect(fmt(steadyPop(s, 0, 1))).toBe('0.428')
    expect(G * steadyPop(s, 0, 1) / 1e7).toBeCloseTo(1.63, 2)
    expect(G / 2 / 1e7).toBeCloseTo(1.91, 2)
    expect(powerWidth(s, 6.065)).toBeCloseTo(16.04, 1)
  })

  it('the time evolution settles at the steady state', () => {
    for (const [s, d] of [[1, 0], [3, 0], [3, 1], [20, 0]]) {
      const pts = blochEvolution({ s, Delta: d, tEnd: 10 })
      expect(pts[0].pe).toBe(0)
      expect(pts[pts.length - 1].pe).toBeCloseTo(steadyPop(s, d, 1), 3)
    }
  })
})

describe('the Jaynes-Cummings model', () => {
  it('splits each block by 2g√(n + 1): 2g in the vacuum, 4g with three photons', () => {
    close(dressedEnergies(0, 1).splitting, 2)
    close(dressedEnergies(1, 1).splitting, 2 * Math.SQRT2)
    close(dressedEnergies(2, 1).splitting, 2 * Math.sqrt(3))
    close(dressedEnergies(3, 1).splitting, 4)
    close(dressedEnergies(8, 1).splitting / dressedEnergies(0, 1).splitting, 3)
  })

  it('off resonance by 2g: splitting 2.83 g, upper state 0.854 excited atom', () => {
    expect(fmt(dressedEnergies(0, 1, 2).splitting, 2)).toBe('2.83')
    expect(fmt(dressedWeight(0, 1, 2))).toBe('0.854')
    close(dressedWeight(0, 1, 0), 0.5)
    // Far detuned, the upper state is almost all excited atom (δ > 0).
    expect(dressedWeight(0, 1, 100)).toBeGreaterThan(0.999)
  })

  it('swaps an excitation at 2g√(n + 1), the dressed splitting', () => {
    close(fockExcited(Math.PI / 2, 1, 0), 0)
    close(fockExcited(Math.PI, 1, 0), 1)
    close(fockExcited(Math.PI / 4, 1, 3), 0)
    close(inversion(0.7, 1, fieldWeights('fock', 3)), 2 * fockExcited(0.7, 1, 3) - 1)
  })

  it('collapse and revival at n̄ = 16: collapse by 1.46/g, revival near 25.1/g, peak 25.98/g', () => {
    const w = poisson(16)
    close(w.reduce((a, b) => a + b, 0), 1, 9)
    close(inversion(0, 1, w), 1, 9)
    expect(fmt(collapseTime(1, 16))).toBe('1.458')
    close(collapseEnvelope(collapseTime(1, 16), 1, 16), Math.exp(-1))
    expect(fmt(revivalTime(1, 16), 2)).toBe('25.13')
    const peak = revivalPeak(1, 16)
    expect(fmt(peak.t, 2)).toBe('25.98')
    expect(peak.w).toBeGreaterThan(0.5)
    expect(maxAbsInversion(1, w, 4, 0.7 * revivalTime(1, 16))).toBeLessThan(0.05)
  })

  it('the collapse time hardly changes with n̄ while the revival moves as √n̄', () => {
    expect(collapseTime(1, 36)).toBeCloseTo(1.434, 3)
    expect(revivalTime(1, 36)).toBeCloseTo(37.70, 2)
    expect(revivalTime(1, 36) / revivalTime(1, 4)).toBeCloseTo(3, 9)
  })
})
