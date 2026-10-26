import { describe, it, expect } from 'vitest'
import {
  ghzCircuitState, ghzClosedForm, parityOfState, decodeProbability, ghzParity, fringePeriod,
  dephasedGhzDensity, parityOfDensity, ghzVisibility, parityFisher, parityDeltaPhi, ghzQfi, productQfi,
  infoRate, optimalRunTime, bestFrequencyError, crossoverTime, ghzDeltaPhi, productDeltaPhi,
  sampleParity, ladderEstimate, seededRng, circDist,
  coherentSpinState, twistedMoments, qubitSpaceMoments, principalVariances, varianceAt, winelandXi2,
  kitagawaUeda, optimalTwist, squeezingXi2, toDb,
} from './entangledProbes.js'

const maxDiff = (a, b) => Math.max(...a.map((z, i) => Math.hypot(z[0] - b[i][0], z[1] - b[i][1])))

describe('GHZ phase accumulation', () => {
  it('the circuit (H, CNOT fan-out, phase on every qubit) equals the closed form', () => {
    for (let N = 1; N <= 6; N += 1) {
      for (const phi of [0, 0.2, 1.1, 2.9]) {
        expect(maxDiff(ghzCircuitState(N, phi), ghzClosedForm(N, phi))).toBeLessThan(1e-12)
      }
    }
  })

  it('parity of X on all qubits is cos Nφ, and the inverse circuit reads (1 + cos Nφ)/2', () => {
    for (let N = 1; N <= 6; N += 1) {
      for (const phi of [0.1, 0.7, 2.3]) {
        expect(parityOfState(ghzCircuitState(N, phi))).toBeCloseTo(Math.cos(N * phi), 12)
        expect(decodeProbability(N, phi)).toBeCloseTo((1 + Math.cos(N * phi)) / 2, 12)
      }
    }
  })

  it('the sin setting (an extra −π/2) reads sin Nφ, and the fringe period is 2π/N', () => {
    expect(ghzParity(3, 0.4, 1, -Math.PI / 2)).toBeCloseTo(Math.sin(1.2), 12)
    expect(ghzParity(5, 0.3 + fringePeriod(5))).toBeCloseTo(ghzParity(5, 0.3), 12)
  })
})

describe('dephasing', () => {
  it('a dephased 2^N density matrix gives parity c^N cos Nφ, as the closed form says', () => {
    for (let N = 1; N <= 4; N += 1) {
      const c = 0.9
      expect(parityOfDensity(dephasedGhzDensity(N, 0.3, c))).toBeCloseTo(c ** N * Math.cos(N * 0.3), 12)
    }
    expect(ghzVisibility(4, 0.5, 1)).toBeCloseTo(Math.exp(-2), 12)
  })

  it('parity Fisher information peaks at N²V² and equals the QFI of the dephased GHZ state', () => {
    const V = ghzVisibility(5, 0.1, 0.4)
    const mid = Math.PI / (2 * 5)
    expect(parityFisher(5, mid, V)).toBeCloseTo(25 * V * V, 9)
    expect(ghzQfi(5, 0.1, 0.4)).toBeCloseTo(25 * V * V, 12)
    expect(parityDeltaPhi(5, mid, V)).toBeCloseTo(ghzDeltaPhi(5, V), 9)
    // away from the midpoint the error is larger
    expect(parityDeltaPhi(5, 0.05, V)).toBeGreaterThan(ghzDeltaPhi(5, V))
    expect(productQfi(5, 0, 0)).toBe(5)
  })

  it('Huelga et al.: the two optima have the same height N/(2eγ)', () => {
    for (const N of [2, 5, 10, 40]) {
      const g = 3
      const peakP = infoRate(N, g, optimalRunTime(N, g, false), false)
      const peakG = infoRate(N, g, optimalRunTime(N, g, true), true)
      expect(peakP).toBeCloseTo(N / (2 * Math.E * g), 12)
      expect(peakG).toBeCloseTo(peakP, 12)
      // and they really are maxima
      for (const f of [0.9, 1.1]) {
        expect(infoRate(N, g, f * optimalRunTime(N, g, true), true)).toBeLessThan(peakG)
      }
      expect(bestFrequencyError(N, g, 2, true)).toBeCloseTo(bestFrequencyError(N, g, 2, false), 12)
    }
  })

  it('the per-shot crossover is where N e^(−Nγt) = √N e^(−γt)', () => {
    const t = crossoverTime(8, 0.1)
    expect(ghzDeltaPhi(8, ghzVisibility(8, 0.1, t))).toBeCloseTo(productDeltaPhi(8, Math.exp(-0.1 * t)), 12)
  })
})

describe('the ladder', () => {
  it('sampled parity lands near its mean', () => {
    const s = sampleParity(0.4, 20000, seededRng(7))
    expect(Math.abs(s.mean - 0.4)).toBeLessThan(0.03)
    expect(s.plus + s.minus).toBe(20000)
  })

  it('recovers φ across the circle for many seeds', () => {
    let worst = 0
    for (let seed = 1; seed <= 40; seed += 1) {
      const phi = (seed * 0.157) % (2 * Math.PI)
      const L = ladderEstimate(phi, { stages: 5, shots: 32, rng: seededRng(seed) })
      worst = Math.max(worst, circDist(L[4].estimate, phi))
    }
    expect(worst).toBeLessThan(0.1)
  })
})

describe('collective spin', () => {
  it('the coherent state is normalised and has ⟨Jx⟩ = N/2, Var = N/4', () => {
    for (const N of [1, 7, 100, 1000]) {
      const a = coherentSpinState(N)
      expect(a.reduce((s, z) => s + z[0] ** 2, 0)).toBeCloseTo(1, 10)
      const m = twistedMoments(N, 0)
      expect(m.jx).toBeCloseTo(N / 2, 6)
      expect(m.Vzz).toBeCloseTo(N / 4, 6)
      expect(m.Vyy).toBeCloseTo(N / 4, 6)
      expect(m.Vxx).toBeCloseTo(0, 5)
    }
  })

  it('the Dicke computation agrees with the full 2^N qubit space', () => {
    for (const N of [2, 3, 5]) {
      for (const mu of [0.2, 0.7]) {
        const d = twistedMoments(N, mu)
        const q = qubitSpaceMoments(N, mu)
        expect(d.jx).toBeCloseTo(q.jx, 10)
        expect(d.Vyy).toBeCloseTo(q.Vyy, 10)
        expect(d.Vzz).toBeCloseTo(q.Vzz, 10)
        expect(Math.abs(d.Cyz)).toBeCloseTo(Math.abs(q.Cyz), 10)
      }
    }
  })

  it('matches the Kitagawa and Ueda closed forms', () => {
    for (const N of [10, 100, 400]) {
      for (const mu of [0.01, 0.05, 0.1, 0.2]) {
        const m = twistedMoments(N, mu)
        const p = principalVariances(m)
        const ku = kitagawaUeda(N, mu)
        expect(p.min).toBeCloseTo(ku.vmin, 6)
        expect(p.max).toBeCloseTo(ku.vmax, 6)
        expect(m.jx).toBeCloseTo(ku.jx, 6)
        expect(squeezingXi2(N, mu)).toBeCloseTo(ku.xi2, 6)
      }
    }
  })

  it('the variance at the principal angle is the minimum', () => {
    const m = twistedMoments(60, 0.12)
    const p = principalVariances(m)
    expect(varianceAt(m, p.theta)).toBeCloseTo(p.min, 10)
    for (let k = -90; k <= 90; k += 3) expect(varianceAt(m, (k * Math.PI) / 180)).toBeGreaterThanOrEqual(p.min - 1e-9)
  })

  it('Jz is untouched by twisting, so the bare Jz readout only gets worse', () => {
    const m = twistedMoments(100, 0.1)
    expect(m.Vzz).toBeCloseTo(25, 9)
    expect(winelandXi2(100, m, m.Vzz)).toBeGreaterThan(1)
  })

  it('the optimum scales roughly as N^(−2/3), and over-twisting loses the gain', () => {
    const a = optimalTwist(50)
    const b = optimalTwist(400)
    const slope = Math.log(b.xi2 / a.xi2) / Math.log(8)
    expect(slope).toBeGreaterThan(-0.8)
    expect(slope).toBeLessThan(-0.6)
    expect(squeezingXi2(100, 0.3)).toBeGreaterThan(1)
    expect(toDb(1)).toBe(0)
  })
})
