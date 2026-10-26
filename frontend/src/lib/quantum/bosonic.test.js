import { describe, it, expect } from 'vitest'
import {
  DIM, SQRT_PI, fock, coherent, cat, fourCat, dot, norm2, coherentOverlap, photonDistribution, poisson,
  meanPhotons, parity, annihilate, densityOf, applyLoss, traceOf, parityOf, meanPhotonsOf, storedFidelity,
  fockFidelity, coherentFidelity, transmissivity, catPhaseFlip, bitFlipScale, wrongSideProbability,
  repetitionLogical, catRepetition, psiCoherent, psiCat, psiGkp, deltaFromDb, dbFromDelta, wigner, wignerAt,
  gkpDecode, gkpQuadratureError, gkpLogicalError, effectiveSigma, gkpMonteCarlo, erfc,
} from './bosonic.js'

const close = (a, b, tol = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(tol)

describe('states in a truncated Fock space', () => {
  it('coherent states are normalised and Poisson in photon number', () => {
    expect(DIM).toBe(48)
    close(norm2(coherent(3)), 1, 1e-9)
    const p = photonDistribution(coherent(2))
    for (let n = 0; n < 12; n += 1) close(p[n], poisson(4, n), 1e-12)
    close(meanPhotons(coherent(2)), 4, 1e-9)
    expect(poisson(4, 0).toFixed(4)).toBe('0.0183')
    expect(poisson(4, 4).toFixed(3)).toBe('0.195')
    expect(poisson(4, 3)).toBeCloseTo(poisson(4, 4), 12)
  })

  it('⟨α|−α⟩ = e^{−2|α|²}, numerically and in closed form', () => {
    for (const a of [0.5, 1, 2, 2.5]) {
      close(dot(coherent(a), coherent(-a)), Math.exp(-2 * a * a), 1e-9)
      close(coherentOverlap(a, -a), Math.exp(-2 * a * a), 1e-15)
    }
    expect(bitFlipScale(2).toFixed(4)).toBe('0.0183')
    expect(bitFlipScale(4).toExponential(2)).toBe('3.35e-4')
    expect(bitFlipScale(8).toExponential(2)).toBe('1.13e-7')
  })

  it('cats have definite parity, and a lost photon swaps them', () => {
    expect(parity(cat(2, 1))).toBeCloseTo(1, 12)
    expect(parity(cat(2, -1))).toBeCloseTo(-1, 12)
    const d = photonDistribution(cat(2, 1))
    expect([d[0], d[2], d[4]].map((x) => x.toFixed(3))).toEqual(['0.037', '0.293', '0.391'])
    expect(d[1]).toBe(0)
    expect(meanPhotons(cat(2, 1)).toFixed(3)).toBe((4 * Math.tanh(4)).toFixed(3))
    expect(meanPhotons(cat(2, 1)).toFixed(2)).toBe('4.00')
    const a = annihilate(cat(2, 1))
    close(dot(a, cat(2, -1)) / Math.sqrt(norm2(a)), 1, 1e-9)
    const f = photonDistribution(fourCat(2, 0))
    for (let n = 0; n < 20; n += 1) if (n % 4) expect(f[n]).toBe(0)
  })
})

describe('photon loss', () => {
  it('is trace preserving and matches the closed forms', () => {
    const rho = applyLoss(densityOf(cat(2, 1)), 0.1)
    close(traceOf(rho), 1, 1e-9)
    close(meanPhotonsOf(rho), meanPhotons(cat(2, 1)) * transmissivity(0.1), 1e-9)
    for (const kt of [0.01, 0.05, 0.1]) {
      close(storedFidelity(fock(1), kt), fockFidelity(1, kt), 1e-12)
      close(storedFidelity(fock(4), kt), fockFidelity(4, kt), 1e-12)
      close(storedFidelity(coherent(2), kt), coherentFidelity(4, kt), 1e-9)
    }
  })

  it('pins the part 02 numbers at κt = 0.1', () => {
    expect(transmissivity(0.1).toFixed(3)).toBe('0.905')
    expect(fockFidelity(1, 0.1).toFixed(3)).toBe('0.905')
    expect(fockFidelity(4, 0.1).toFixed(3)).toBe('0.670')
    expect(coherentFidelity(4, 0.1).toFixed(3)).toBe('0.991')
    expect(storedFidelity(cat(2, 1), 0.1).toFixed(3)).toBe('0.727')
    expect(storedFidelity(cat(2, 1), 0.05).toFixed(3)).toBe('0.837')
    expect(coherentFidelity(4, 0.05).toFixed(3)).toBe('0.998')
  })

  it('a single photon decays exactly like amplitude damping with γ = 1 − η', () => {
    const rho = applyLoss(densityOf(fock(1)), 0.3)
    close(rho[1][1], Math.exp(-0.3), 1e-12)
    close(rho[0][0], 1 - Math.exp(-0.3), 1e-12)
  })
})

describe('the cat qubit', () => {
  it('phase flips grow about linearly with |α|²', () => {
    expect(catPhaseFlip(2, 0.01).toFixed(4)).toBe('0.0188')
    expect(catPhaseFlip(4, 0.01).toFixed(4)).toBe('0.0382')
    expect(catPhaseFlip(8, 0.01).toFixed(4)).toBe('0.0736')
    expect(catPhaseFlip(4, 0.05).toFixed(3)).toBe('0.161')
    expect((1 - 2 * catPhaseFlip(4, 0.05)).toFixed(3)).toBe('0.677')
    expect(parityOf(applyLoss(densityOf(cat(2, 1)), 0.05)).toFixed(3)).toBe('0.677')
  })

  it('the wrong-side probability falls like e^{−2|α|²}', () => {
    expect(wrongSideProbability(2).toFixed(4)).toBe('0.0023')
    const r = Math.log(wrongSideProbability(6) / wrongSideProbability(5))
    expect(r).toBeGreaterThan(-2.2)
    expect(r).toBeLessThan(-1.9)
  })

  it('the toy repetition code has an optimum |α|²', () => {
    expect(repetitionLogical(1, 0.1)).toBeCloseTo(0.1, 12)
    expect(repetitionLogical(3, 0.1)).toBeCloseTo(3 * 0.01 * 0.9 + 0.001, 12)
    const t = (nbar, d) => catRepetition({ nbar, kappaT: 0.01, d }).total
    expect(t(6, 1).toFixed(4)).toBe('0.0563')
    expect(t(6, 5).toFixed(5)).toBe('0.00167')
    expect(t(2, 5).toFixed(4)).toBe('0.0916')
    expect(t(4, 5).toFixed(5)).toBe('0.00220')
    expect(t(8, 5).toFixed(5)).toBe('0.00356')
  })
})

describe('Wigner functions', () => {
  it('W(0, 0) is +1/π for the vacuum and the even cat, −1/π for the odd cat', () => {
    close(wignerAt(psiCoherent(0), 0, 0), 1 / Math.PI, 1e-6)
    close(wignerAt(psiCat(2, 1), 0, 0), 1 / Math.PI, 1e-6)
    close(wignerAt(psiCat(2, -1), 0, 0), -1 / Math.PI, 1e-6)
    close(wignerAt(psiCoherent(2), 0, 0), Math.exp(-8) / Math.PI, 1e-7)
  })

  it('the grid version agrees and integrates to one', () => {
    const g = wigner(psiCat(2, -1))
    expect(g.xs).toHaveLength(61)
    close(g.W[30][30], -1 / Math.PI, 1e-4)
    let s = 0
    for (const row of g.W) for (const w of row) s += w * g.dx * g.dx
    close(s, 1, 1e-3)
    const coh = wigner(psiCoherent(2))
    expect(coh.min).toBeGreaterThan(-1e-6)
    const gkp = wigner(psiGkp(0, deltaFromDb(10)))
    expect(gkp.min.toFixed(3)).toBe('-0.203')
  })
})

describe('GKP', () => {
  it('spacing, squeezing and decoding', () => {
    expect((2 * SQRT_PI).toFixed(3)).toBe('3.545')
    expect(SQRT_PI.toFixed(3)).toBe('1.772')
    expect((SQRT_PI / 2).toFixed(3)).toBe('0.886')
    expect(deltaFromDb(10).toFixed(3)).toBe('0.316')
    expect((deltaFromDb(10) / Math.SQRT2).toFixed(3)).toBe('0.224')
    close(dbFromDelta(deltaFromDb(12)), 12, 1e-9)
    expect(gkpDecode(0.8)).toMatchObject({ m: 0, flip: false })
    expect(gkpDecode(0.9)).toMatchObject({ m: 1, flip: true })
    expect(gkpDecode(-2.0)).toMatchObject({ m: -1, flip: true })
    expect(gkpDecode(3.6)).toMatchObject({ m: 2, flip: false })
  })

  it('logical error against shift width', () => {
    expect(gkpQuadratureError(0.3).toFixed(5)).toBe('0.00314')
    expect(gkpLogicalError(0.3).toFixed(5)).toBe('0.00626')
    expect(gkpQuadratureError(0.4).toFixed(4)).toBe('0.0267')
    expect(gkpLogicalError(0.5).toFixed(3)).toBe('0.147')
    expect(effectiveSigma(0, deltaFromDb(10)).toFixed(3)).toBe('0.224')
    expect(gkpLogicalError(effectiveSigma(0, deltaFromDb(10))).toExponential(2)).toBe('1.48e-4')
    expect(effectiveSigma(0.3, deltaFromDb(10)).toFixed(3)).toBe('0.374')
    close(erfc(0), 1, 1e-7)
    close(erfc(1), 0.157299207, 1e-7)
  })

  it('the seeded Monte Carlo counts the lab quotes', () => {
    const n = (sigma, db) => gkpMonteCarlo({ sigma, db }).errors
    expect([n(0.2, 10), n(0.3, 10), n(0.4, 10), n(0.3, 6), n(0.3, 15)]).toEqual([30, 181, 522, 551, 60])
    expect((gkpMonteCarlo({ sigma: 0.3, db: 10 }).exact * 5000).toFixed(0)).toBe('177')
  })
})
