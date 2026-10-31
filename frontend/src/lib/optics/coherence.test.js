import { describe, it, expect } from 'vitest'
import {
  g1Mag, visibility, linewidth, coherenceTime, dNuFromDLambda, spectrum, spectrumFromG1, coherenceTimeFromG1,
  g2Thermal, g2Coherent, g2WithBackground, g2Emitter, g2EmitterWeak, excitedSteady, excitedAfter, gkZero, g2TwoLevelIntensity,
  besselJ1, discCoherence, discZero, masToRad, homCoincidence, homOverlap, homDipWidth, homCounts,
  photonStream, correlate, g2TheoryBin, C_LIGHT,
} from './coherence.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('first-order coherence', () => {
  it('defines τc as the area under |g1|² for both line shapes', () => {
    close(coherenceTimeFromG1('lorentzian', 1), 1, 4)
    close(coherenceTimeFromG1('gaussian', 1), 1, 4)
    close(coherenceTimeFromG1('lorentzian', 2.5), 2.5, 4)
  })

  it('gives the visibilities the chapter quotes', () => {
    close(visibility('lorentzian', 1, 1), Math.exp(-1))
    close(visibility('gaussian', 1, 1), Math.exp(-Math.PI / 2))
    expect(visibility('gaussian', 1, 1)).toBeCloseTo(0.208, 3)
    close(g1Mag('lorentzian', 0, 1), 1)
    close(g1Mag('lorentzian', -1, 1), g1Mag('lorentzian', 1, 1))
  })

  it('finds the half-visibility delays 0.693 and 0.664 τc', () => {
    close(g1Mag('lorentzian', Math.LN2, 1), 0.5)
    close(g1Mag('gaussian', Math.sqrt((2 * Math.LN2) / Math.PI), 1), 0.5)
  })

  it('ties linewidth to coherence time, and the spectrum is the Fourier transform of g1', () => {
    close(linewidth('lorentzian', 1), 1 / Math.PI)
    close(linewidth('gaussian', 1), Math.sqrt((2 * Math.LN2) / Math.PI))
    close(coherenceTime('lorentzian', linewidth('lorentzian', 3e-12)), 3e-12, 20)
    for (const shape of ['lorentzian', 'gaussian']) {
      const w = linewidth(shape, 1)
      const s0 = spectrumFromG1(shape, 0, 1)
      close(spectrumFromG1(shape, w / 2, 1) / s0, 0.5, 3)
      close(spectrumFromG1(shape, w, 1) / s0, spectrum(shape, w, 1), 3)
      close(spectrum(shape, w / 2, 1), 0.5)
    }
  })

  it('converts wavelength widths: the LED and the laser of part 02', () => {
    const dnu = dNuFromDLambda(850e-9, 40e-9)
    expect(dnu).toBeCloseTo(1.6598e13, -9)
    expect(coherenceTime('lorentzian', dnu) * 1e15).toBeCloseTo(19.18, 2)
    expect(coherenceTime('lorentzian', dnu) * C_LIGHT * 1e6).toBeCloseTo(5.749, 3)
    expect(coherenceTime('lorentzian', 1e6) * 1e9).toBeCloseTo(318.3, 1)
  })
})

describe('second-order coherence', () => {
  it('Siegert: thermal light is 2 at zero delay and 1 far away', () => {
    close(g2Thermal('lorentzian', 0, 1), 2)
    close(g2Thermal('lorentzian', 1, 1), 1 + Math.exp(-2))
    close(g2Thermal('gaussian', 1, 1), 1 + Math.exp(-Math.PI))
    close(g2Thermal('lorentzian', 20, 1), 1)
    close(g2Coherent(), 1)
  })

  it('background light fills the dip: 1 − ρ², checked by mixing streams', () => {
    close(g2WithBackground(1), 0)
    close(g2WithBackground(0), 1)
    close(g2WithBackground(Math.sqrt(0.6)), 0.4)
    // Mix a single-atom stream with independent laser photons at the same rate:
    // ρ = ½, so the first bins should sit near 1 − ¼ = 0.75 times the atom's own.
    const T = 40000
    const atom = photonStream('emitter', { duration: T, omega: 1, gamma: 1, seed: 7 })
    const bg = photonStream('laser', { duration: T, rate: atom.length / T, seed: 8 })
    const both = [...atom, ...bg].sort((x, y) => x - y)
    const c = correlate(both, T, { tauMax: 0.5, bin: 0.25 })
    expect(Math.abs(c.g2[0] - 0.75)).toBeLessThan(0.08)
  })

  it('the classical bound: a flickering intensity has g2(0) ≥ 1', () => {
    close(g2TwoLevelIntensity(0.5), 1.25)
    close(g2TwoLevelIntensity(0), 1)
  })

  it('higher orders: k! for thermal light, the Fock values', () => {
    expect(gkZero('thermal', 2)).toBe(2)
    expect(gkZero('thermal', 3)).toBe(6)
    expect(gkZero('coherent', 3)).toBe(1)
    close(gkZero('fock', 2, 2), 0.5)
    close(gkZero('fock', 2, 1), 0)
  })

  it('one atom: g2(0) = 0 at every drive, and the weak-drive limit', () => {
    for (const om of [0.1, 0.25, 1, 3, 10]) close(g2Emitter(0, om), 0)
    for (const t of [0.5, 1, 2, 4]) close(g2Emitter(t, 1e-4), g2EmitterWeak(t), 6)
    close(g2EmitterWeak(1), (1 - Math.exp(-0.5)) ** 2)
    expect(g2EmitterWeak(1)).toBeCloseTo(0.155, 3)
    close(g2EmitterWeak(2 * Math.LN2), 0.25)
    close(g2Emitter(60, 3), 1, 6)
  })

  it('the closed form agrees with the optical Bloch equations started from the ground state', () => {
    for (const om of [0.25, 1, 3]) {
      for (const t of [0.3, 1, 2.5]) close(excitedAfter(t, om) / excitedSteady(om), g2Emitter(t, om), 6)
    }
    // At Ω = Γ/4 the root μ is zero; the limit branch must join smoothly.
    close(g2Emitter(1, 0.25), (g2Emitter(1, 0.25 + 1e-6) + g2Emitter(1, 0.25 - 1e-6)) / 2, 6)
  })

  it('strong drive rings: Ω = 3Γ peaks at 1.45 near Γτ = 1.05', () => {
    let best = 0
    let at = 0
    for (let t = 0; t < 4; t += 0.001) {
      const g = g2Emitter(t, 3)
      if (g > best) { best = g; at = t }
    }
    expect(best).toBeCloseTo(1.455, 2)
    expect(at).toBeCloseTo(1.051, 2)
    expect(excitedSteady(0.25)).toBeCloseTo(0.0556, 4)
    close(excitedSteady(1), 1 / 3)
    expect(excitedSteady(3)).toBeCloseTo(0.4737, 4)
  })
})

describe('spatial coherence and the stellar interferometer', () => {
  it('J1 and the first zero 1.22 λ/θ', () => {
    expect(besselJ1(1)).toBeCloseTo(0.4400505857, 9)
    close(besselJ1(3.831705970207512), 0, 8)
    const th = masToRad(5)
    expect(discZero(th, 440e-9)).toBeCloseTo(22.14, 2)
    close(discCoherence(discZero(th, 440e-9), th, 440e-9), 0, 6)
    close(discCoherence(0, th, 440e-9), 1)
  })
})

describe('Hong-Ou-Mandel', () => {
  it('the dip: zero for identical photons, ½(1 − D) floor, width 3.33σ', () => {
    close(homCoincidence(0, 0.5, 1), 0)
    close(homCoincidence(0, 0.5, 0.9), 0.05)
    close(homCoincidence(0.5, 0.5, 1), 0.5 * (1 - Math.exp(-0.25)))
    expect(homCoincidence(0.5, 0.5, 1)).toBeCloseTo(0.111, 3)
    close(homCoincidence(30, 0.5, 1), 0.5)
    close(homDipWidth(1), 4 * Math.sqrt(Math.LN2))
    expect(homDipWidth(0.5)).toBeCloseTo(1.665, 3)
    close(homCoincidence(homDipWidth(0.5) / 2, 0.5, 1), 0.25)
    close(homOverlap(0.5, 0.5) ** 2, Math.exp(-0.25))
  })

  it('seeded counts repeat and follow the probability', () => {
    expect(homCounts(0, 0.5, 1, 10000, 1)).toBe(0)
    expect(homCounts(0, 0.5, 0.9, 10000, 1)).toBe(homCounts(0, 0.5, 0.9, 10000, 1))
    expect(Math.abs(homCounts(3, 0.5, 1, 10000, 2) - 5000)).toBeLessThan(200)
  })
})

describe('simulated photon streams and the correlator', () => {
  it('is seeded, time-ordered, and at the asked rate', () => {
    const a = photonStream('laser', { duration: 2000, rate: 0.4, seed: 3 })
    expect(a).toEqual(photonStream('laser', { duration: 2000, rate: 0.4, seed: 3 }))
    for (let i = 1; i < a.length; i += 1) expect(a[i]).toBeGreaterThanOrEqual(a[i - 1])
    expect(Math.abs(a.length / 2000 - 0.4)).toBeLessThan(0.04)
    const e = photonStream('emitter', { duration: 20000, omega: 1, gamma: 1, seed: 2 })
    expect(Math.abs(e.length / 20000 - excitedSteady(1))).toBeLessThan(0.02)
  })

  it('reproduces the theory on average over seeds, with no bias in the first bin', () => {
    for (const src of ['laser', 'thermal']) {
      const runs = [1, 2, 3, 4].map((s) => correlate(photonStream(src, { duration: 20000, rate: 0.4, tauC: 1, seed: s }), 20000, { tauMax: 2, bin: 0.25 }).g2)
      for (const k of [0, 1, 4]) {
        const mean = runs.reduce((acc, r) => acc + r[k], 0) / runs.length
        expect(Math.abs(mean - g2TheoryBin(src, k * 0.25, (k + 1) * 0.25, { tauC: 1 }))).toBeLessThan(0.08)
      }
    }
    const h = correlate(photonStream('emitter', { duration: 20000, omega: 1, gamma: 1, seed: 1 }), 20000, { tauMax: 2, bin: 0.25 })
    expect(h.g2[0]).toBeLessThan(0.05)
  })

  it('normalises by N R̄ b', () => {
    const t = photonStream('laser', { duration: 1000, rate: 0.4, seed: 5 })
    const c = correlate(t, 1000, { tauMax: 1, bin: 0.25 })
    close(c.expected, (t.length * t.length / 1000) * 0.25)
    close(c.g2[0], c.counts[0] / c.expected)
  })
})
