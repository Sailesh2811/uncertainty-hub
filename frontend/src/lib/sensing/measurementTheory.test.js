import { describe, it, expect } from 'vitest'
import {
  deg, stateAt, overlapOf, helstromSuccess, zGuessSuccess, unambiguous, unambiguousPovm, eig2, trinePovm,
  trineProjectiveBest, weakUpdate, coherenceFactor, signCorrect, stepSigma, effectiveSigma, learnTime,
  ensembleCoherence, trajectories, freeMassNoise, sqlFreeMass, optimalImprecision, repeatProbability, HBAR,
} from './measurementTheory.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('telling two states apart', () => {
  it('overlap cos(θ/2): |0⟩ and |+⟩ are 90° apart with overlap 1/√2', () => {
    close(overlapOf(deg(90)), Math.SQRT1_2)
    const [a, b] = [stateAt(0), stateAt(deg(90))]
    close(a[0] * b[0] + a[1] * b[1], Math.SQRT1_2)
    close(overlapOf(deg(180)), 0)
  })

  it('Helstrom beats a Z guess, and is never beaten by it', () => {
    for (let d = 0; d <= 180; d += 5) {
      const t = deg(d)
      expect(helstromSuccess(overlapOf(t))).toBeGreaterThanOrEqual(zGuessSuccess(t) - 1e-12)
    }
    close(helstromSuccess(Math.SQRT1_2), 0.5 * (1 + Math.SQRT1_2))
    close(zGuessSuccess(deg(90)), 0.75)
  })

  it('the unambiguous POVM is a valid measurement that is never wrong', () => {
    for (let d = 10; d <= 170; d += 10) {
      const P = unambiguousPovm(deg(d))
      for (const E of [P.E1, P.E2, P.E0]) expect(eig2(E)[0]).toBeGreaterThan(-1e-12)
      const sum = [0, 1].map((i) => [0, 1].map((j) => P.E1[i][j] + P.E2[i][j] + P.E0[i][j]))
      close(sum[0][0], 1); close(sum[1][1], 1); close(sum[0][1], 0)
      close(P.given1.two, 0); close(P.given2.one, 0)
      close(P.given1.one, unambiguous(P.s).success)
      close(P.given2.two, unambiguous(P.s).success)
      close(P.given1.unsure, P.s)
      // At the best weight, E? is on the edge of positivity.
      close(P.minEig, 0, 7)
    }
  })

  it('the trine POVM adds to the identity and guesses right 2/3 of the time; no projective guess reaches it', () => {
    const T = trinePovm()
    close(T.sum[0][0], 1); close(T.sum[1][1], 1); close(T.sum[0][1], 0)
    close(T.success, 2 / 3)
    const P = trineProjectiveBest()
    close(P.success, (1 + Math.cos(deg(15)) ** 2 * 2 - 1) / 3, 6)
    expect(P.success).toBeLessThan(T.success)
    expect(Number(P.success.toFixed(3))).toBe(0.622)
  })
})

describe('the Gaussian meter', () => {
  it('Bayes on a reading: x = 1 at σ = 2 from |+⟩', () => {
    const r = weakUpdate(0.5, 1, 2)
    close(r.p0, Math.exp(0.5) / (1 + Math.exp(0.5)))
    close(r.coherence, Math.sqrt(r.p0 * (1 - r.p0)))
    // A reading of 0 says nothing.
    close(weakUpdate(0.5, 0, 2).p0, 0.5)
  })

  it('the coherence factor is the overlap of the two pointer amplitudes', () => {
    // ∫ g(x − 1) g(x + 1) dx for g the square root of a Gaussian of spread σ.
    for (const sigma of [0.5, 1, 2]) {
      let s = 0
      const h = 0.001
      for (let x = -40; x <= 40; x += h) {
        const g = (y) => (2 * Math.PI * sigma * sigma) ** -0.25 * Math.exp(-(y * y) / (4 * sigma * sigma))
        s += g(x - 1) * g(x + 1) * h
      }
      close(s, coherenceFactor(sigma), 5)
    }
    expect(signCorrect(2)).toBeCloseTo(0.6915, 4)
    expect(signCorrect(0.5)).toBeCloseTo(0.9772, 4)
  })

  it('averaged over readings, the conditional coherence equals the ensemble coherence', () => {
    // E[√(p(1 − p))] over x drawn from the Born mixture, by quadrature.
    const sigma = 2
    let avg = 0
    const h = 0.002
    for (let x = -30; x <= 30; x += h) {
      const px = 0.5 * (Math.exp(-((x - 1) ** 2) / (2 * sigma * sigma)) + Math.exp(-((x + 1) ** 2) / (2 * sigma * sigma))) / (sigma * Math.sqrt(2 * Math.PI))
      avg += px * weakUpdate(0.5, x, sigma).coherence * h
    }
    close(avg, 0.5 * coherenceFactor(sigma), 5)
  })
})

describe('continuous measurement', () => {
  it('steps, effective spread and the time to learn', () => {
    close(stepSigma(1, 0.01), Math.sqrt(50))
    close(effectiveSigma(1, 0.5), 1)
    close(learnTime(1), 0.5)
    close(ensembleCoherence(deg(90), 1, 1), 0.5 * Math.exp(-1))
    // n steps of spread σ make one reading of spread σ/√n.
    close(stepSigma(1, 0.01) / Math.sqrt(50), effectiveSigma(1, 0.5))
  })

  it('seeded trajectories end near ±1 with the Born frequencies, and the ensemble decoheres at Γ', () => {
    const r = trajectories({ theta0: deg(90), seed: 1 })
    expect(r.fractionUp).toBe(0.495)
    const i1 = r.times.findIndex((t) => Math.abs(t - 1) < 1e-9)
    expect(Number(r.coherence[i1].toFixed(3))).toBe(0.194)
    expect(Math.abs(r.coherence[i1] - ensembleCoherence(deg(90), 1, 1))).toBeLessThan(0.03)
    const last = r.z[r.z.length - 1]
    expect(last.filter((z) => Math.abs(z) > 0.9).length / last.length).toBeGreaterThan(0.9)
    const r60 = trajectories({ theta0: deg(60), seed: 1 })
    expect(r60.bornUp).toBeCloseTo(0.75, 9)
    expect(r60.fractionUp).toBe(0.785)
  })
})

describe('the standard quantum limit', () => {
  it('imprecision and back-action balance at √(ħτ/2m), giving √(ħτ/m)', () => {
    const m = 40
    const tau = 0.01
    const a = optimalImprecision(m, tau)
    const at = freeMassNoise({ m, tau, dx: a })
    close(at.imprecision / at.backAction, 1)
    close(at.total / sqlFreeMass(m, tau), 1)
    for (const k of [0.3, 0.9, 1.1, 3]) expect(freeMassNoise({ m, tau, dx: a * k }).total).toBeGreaterThan(at.total)
    expect(Number((sqlFreeMass(40, 0.01) * 1e19).toFixed(2))).toBe(1.62)
    expect(Number((sqlFreeMass(1e-12, 1e-3) * 1e13).toFixed(2))).toBe(3.25)
    close(freeMassNoise({ m, tau, dx: 10 * a }).total / sqlFreeMass(m, tau), Math.sqrt(100.01 / 2), 6)
    expect(HBAR).toBe(1.054571817e-34)
  })
})

describe('QND', () => {
  it('a commuting observable repeats; a precessing one does not', () => {
    expect(repeatProbability('qnd', 2 * Math.PI, 0.1)).toBe(1)
    expect(Number(repeatProbability('non', 2 * Math.PI, 0.1).toFixed(3))).toBe(0.905)
    close(repeatProbability('non', 2 * Math.PI, 0.25), 0.5)
    close(repeatProbability('non', 2 * Math.PI, 0.5), 0)
  })
})
