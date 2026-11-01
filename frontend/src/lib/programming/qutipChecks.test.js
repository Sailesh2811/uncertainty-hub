import { describe, it, expect } from 'vitest'
import {
  rabiRate, qubitEnergies, groundWeightOn1, rabiP1, rabiContrast, firstPeak,
  plusExcited, plusCoherence, t2Of, cavityMeanN, poissonTail, truncatedCoherentMeanN,
  jcExcited, jcExcitedTruncated, r3,
} from './qutipChecks.js'

// The outputs below are pasted from the QuTiP 5.3 programs as the sandboxed
// worker printed them (see QutipChapter.jsx); each is recomputed here.

describe('the two-level system', () => {
  it('Δ = 3, Ω = 4: energies ∓2.5, gap 5, ground weight 0.8 on |1⟩', () => {
    expect(qubitEnergies(3, 4).map(r3)).toEqual([-2.5, 2.5])
    expect(rabiRate(4, 3)).toBe(5)
    expect(r3(groundWeightOn1(3, 4))).toBe(0.8)
    expect(groundWeightOn1(0, 4)).toBe(0.5)
  })

  it('a resonant drive with Ω = 2π gives 0, 0.5, 1, 0.5, 0 at quarter periods', () => {
    const om = 2 * Math.PI
    expect([0, 0.25, 0.5, 0.75, 1].map((t) => r3(rabiP1(t, om)))).toEqual([0, 0.5, 1, 0.5, 0])
  })

  it('detuning Δ = Ω halves the contrast and moves the first peak to 0.354', () => {
    const om = 2 * Math.PI
    expect(r3(firstPeak(om, om))).toBe(0.354)
    expect(r3(rabiP1(firstPeak(om, om), om, om))).toBe(0.5)
    expect(rabiContrast(om, om)).toBeCloseTo(0.5, 12)
    expect(rabiContrast(om, 2 * om)).toBeCloseTo(0.2, 12)
  })
})

describe('the decaying qubit and the cavity', () => {
  it('T1 = 10, Tφ = 20 from |+⟩: P(1) 0.5, 0.184, 0.068 and ⟨X⟩ 1, 0.368, 0.135', () => {
    expect(t2Of(10, 20)).toBeCloseTo(10, 12)
    expect([0, 10, 20].map((t) => r3(plusExcited(t, 10)))).toEqual([0.5, 0.184, 0.068])
    expect([0, 10, 20].map((t) => r3(plusCoherence(t, 10, 20)))).toEqual([1, 0.368, 0.135])
  })

  it('α = 2, κ = 0.5: ⟨n⟩ 4, 2.426, 1.472, 0.541', () => {
    expect([0, 1, 2, 4].map((t) => r3(cavityMeanN(2, 0.5, t)))).toEqual([4, 2.426, 1.472, 0.541])
  })

  it('qt.coherent(N, 2) gives ⟨n⟩ 1.721, 3.193, 3.989, 4.0 for N = 3, 5, 10, 20', () => {
    expect([3, 5, 10, 20].map((N) => r3(truncatedCoherentMeanN(N, 2)))).toEqual([1.721, 3.193, 3.989, 4])
  })

  it('the Poisson tail of |α = 2⟩ past N = 15 is under 1e-4, past N = 5 about 0.37', () => {
    expect(poissonTail(2, 15)).toBeLessThan(1e-4)
    expect(r3(poissonTail(2, 5))).toBe(0.371)
    expect(r3(poissonTail(2, 10))).toBe(0.008)
    expect(poissonTail(2, 0)).toBeCloseTo(1, 12)
  })
})

describe('Jaynes-Cummings', () => {
  const g = 2 * Math.PI * 0.25

  it('vacuum Rabi from |0, e⟩: 1, 0.5, 0, 0.5, 1', () => {
    expect([0, 0.5, 1, 1.5, 2].map((t) => r3(jcExcited(t, g)))).toEqual([1, 0.5, 0, 0.5, 1])
  })

  it('one photon present: 0.197 at t = 0.5, and a cut at N = 2 freezes it at 1', () => {
    expect(r3(jcExcited(0.5, g, 1))).toBe(0.197)
    expect(jcExcitedTruncated(0.5, g, 1, 2)).toBe(1)
    expect(r3(jcExcitedTruncated(0.5, g, 1, 3))).toBe(0.197)
  })
})
