import { describe, it, expect } from 'vitest'
import {
  fockKet, coherentKet, squeezedKet, catKet, thermalRho, ketToRho, applyLoss, makeState, STATES,
  wigner, husimi, quadratureDensity, quadratureMoments, meanPhotons, squeezingDb, laguerre, grid, gridIntegral,
  negativeVolume, orderedVariance, thermalWignerVariance, catOriginAfterLoss, fringeFactor, fidelity, purity,
  trace, resize, sampleHomodyne, binHomodyne, reconstruct, tomography,
} from './phaseSpace.js'

const close = (a, b, d = 6) => expect(a).toBeCloseTo(b, d)

describe('states', () => {
  it('builds normalised kets whose moments match the shared notation', () => {
    for (const key of Object.keys(STATES)) close(trace(makeState(key)), 1, 6)
    const coh = ketToRho(coherentKet(2, 0, 30))
    close(meanPhotons(coh), 4)
    close(quadratureMoments(coh, 0).mean, 2 * Math.SQRT2)
    close(quadratureMoments(coh, 0).variance, 0.5)
    const sq = ketToRho(squeezedKet(0.5, 30))
    close(quadratureMoments(sq, 0).variance, Math.exp(-1) / 2, 5)
    close(quadratureMoments(sq, Math.PI / 2).variance, Math.exp(1) / 2, 5)
    close(meanPhotons(sq), Math.sinh(0.5) ** 2, 6)
    const fock = ketToRho(fockKet(3, 8))
    close(quadratureMoments(fock, 0.7).variance, 3.5)
    close(meanPhotons(ketToRho(catKet(2, 1, 30))), 4 * Math.tanh(4), 6)
  })

  it('thermal light has Var(x) = n̄ + ½ and purity 1/(2n̄ + 1)', () => {
    const th = thermalRho(1, 40)
    close(quadratureMoments(th, 0).variance, thermalWignerVariance(1), 6)
    close(purity(th), 1 / 3, 6)
  })

  it('loss keeps the trace and takes photons away in proportion', () => {
    const lossy = applyLoss(ketToRho(coherentKet(2, 0, 30)), 0.81)
    close(trace(lossy), 1)
    close(meanPhotons(lossy), 4 * 0.81, 5)
    close(quadratureMoments(lossy, 0).mean, 2 * 0.9 * Math.SQRT2, 5)
    close(purity(lossy), 1, 5)
  })
})

describe('the Wigner function', () => {
  it('uses the Laguerre polynomials it names', () => {
    close(laguerre(0, 0, 1.3), 1)
    close(laguerre(1, 0, 1.3), 1 - 1.3)
    close(laguerre(2, 0, 1.3), (1.3 ** 2 - 4 * 1.3 + 2) / 2)
    close(laguerre(1, 2, 0.4), 3 - 0.4)
  })

  it('gives W(0) = (−1)ⁿ/π for number states, and the vacuum Gaussian', () => {
    for (let n = 0; n < 5; n += 1) close(wigner(ketToRho(fockKet(n, 8)), 0, 0), (-1) ** n / Math.PI)
    const vac = ketToRho(fockKet(0, 4))
    close(wigner(vac, 0.7, -0.4), Math.exp(-(0.49 + 0.16)) / Math.PI)
  })

  it('puts a coherent state at (√2 Re α, √2 Im α): the conjugation is right', () => {
    const coh = ketToRho(coherentKet(1, -0.5, 24))
    const x0 = Math.SQRT2
    const p0 = -0.5 * Math.SQRT2
    close(wigner(coh, x0, p0), 1 / Math.PI, 6)
    close(wigner(coh, x0 + 0.3, p0 - 0.2), Math.exp(-(0.09 + 0.04)) / Math.PI, 6)
    // The mirror point would be the answer under the wrong conjugation.
    expect(wigner(coh, x0, -p0)).toBeLessThan(0.2)
  })

  it('integrates to 1, and its marginal is the quadrature distribution', () => {
    const cat = makeState('cat')
    close(gridIntegral(grid((x, p) => wigner(cat, x, p), 6, 81)), 1, 3)
    // ∫ W dp at fixed x = P(x) for θ = 0, and ∫ W dx at fixed p = P(p) for θ = π/2.
    const ps = Array.from({ length: 241 }, (_, i) => -6 + i * 0.05)
    const integ = (f) => ps.reduce((s, v, i) => s + f(v) * (i === 0 || i === ps.length - 1 ? 0.5 : 1), 0) * 0.05
    close(integ((p) => wigner(cat, 1.2, p)), quadratureDensity(cat, 0, 1.2), 4)
    close(integ((x) => wigner(cat, x, 0.3)), quadratureDensity(cat, Math.PI / 2, 0.3), 4)
  })

  it('makes a coherent state with α = i peak at p = √2', () => {
    const ci = ketToRho(coherentKet(0, 1, 24))
    expect(quadratureDensity(ci, Math.PI / 2, Math.SQRT2)).toBeGreaterThan(quadratureDensity(ci, Math.PI / 2, -Math.SQRT2) * 100)
  })

  it('measures the negative volume of |1⟩ as 0.212', () => {
    const f1 = ketToRho(fockKet(1, 6))
    close(negativeVolume(grid((x, p) => wigner(f1, x, p), 5, 61)), 0.213, 2)
  })

  it('a cat has W(0) = 1/π, and loss shrinks its fringes by e^(−2(1 − η)α²)', () => {
    const cat = makeState('cat')
    close(wigner(cat, 0, 0), 1 / Math.PI)
    for (const eta of [0.95, 0.9, 0.8, 0.5]) close(wigner(applyLoss(cat, eta), 0, 0), catOriginAfterLoss(2, eta), 6)
    close(catOriginAfterLoss(2, 0.9), 0.1432, 4)
    close(fringeFactor(2, 0.9), 0.4493, 4)
    close(fringeFactor(2, 0.95), 0.6703, 4)
    expect(Math.min(...grid((x, p) => wigner(cat, x, p), 4, 81).values.flat())).toBeCloseTo(-0.2357, 3)
  })
})

describe('Q and P', () => {
  it('Q is ⟨α|ρ|α⟩/2π: 1/2π for the vacuum at the origin, 0 for |1⟩ there, a ring at radius √2', () => {
    close(husimi(ketToRho(fockKet(0, 4)), 0, 0), 1 / (2 * Math.PI))
    close(husimi(ketToRho(fockKet(1, 4)), 0, 0), 0)
    close(husimi(ketToRho(fockKet(1, 4)), 0, Math.SQRT2), Math.exp(-1) / (2 * Math.PI))
    close(gridIntegral(grid((x, p) => husimi(makeState('cat'), x, p), 7, 71)), 1, 3)
  })

  it('Q is never negative, even where W is', () => {
    const cat = makeState('cat')
    const q = grid((x, p) => husimi(cat, x, p), 4, 41).values.flat()
    expect(Math.min(...q)).toBeGreaterThanOrEqual(-1e-12)
  })

  it('the ordered variances step by ½: thermal 1.5, 2, 1; squeezed has no ordinary P', () => {
    close(orderedVariance(1.5, 0), 1.5)
    close(orderedVariance(1.5, -1), 2)
    close(orderedVariance(1.5, 1), 1)
    close(orderedVariance(0.5, 1), 0)
    expect(orderedVariance(Math.exp(-1) / 2, 1)).toBeCloseTo(-0.316, 3)
    expect(orderedVariance(Math.exp(-1) / 2, -1)).toBeCloseTo(0.684, 3)
  })

  it('squeezing in decibels: r = 0.5 is 4.34 dB', () => {
    close(squeezingDb(Math.exp(-1) / 2), 4.3429, 4)
  })
})

describe('homodyne tomography', () => {
  it('samples reproducibly and bins every sample', () => {
    const a = sampleHomodyne(makeState('fock1'), { phases: 2, perPhase: 50, seed: 3 })
    const b = sampleHomodyne(makeState('fock1'), { phases: 2, perPhase: 50, seed: 3 })
    expect(a).toEqual(b)
    expect(binHomodyne(a).map((h) => h.counts.reduce((s, x) => s + x, 0))).toEqual([50, 50])
  })

  it('rebuilds a known state with fidelity near 1, and returns a physical matrix', () => {
    const truth = makeState('coherent')
    const { rho, fidelity: f } = tomography(truth, { phases: 6, perPhase: 1000, seed: 1 })
    close(trace(rho), 1)
    expect(f).toBeCloseTo(0.9978, 3)
    expect(fidelity(resize(truth, 12), resize(truth, 12))).toBeCloseTo(1, 6)
  })

  it('pins the fidelities the chapter quotes', () => {
    const run = (key, phases, perPhase) => tomography(makeState(key), { phases, perPhase, seed: 1 }).fidelity
    expect(run('fock1', 6, 100)).toBeCloseTo(0.9676, 3)
    expect(run('fock1', 6, 1000)).toBeCloseTo(0.9876, 3)
    expect(run('fock1', 6, 10000)).toBeCloseTo(0.9958, 3)
    expect(run('cat', 1, 1000)).toBeCloseTo(0.190, 2)
    expect(run('cat', 3, 1000)).toBeCloseTo(0.619, 2)
    expect(run('cat', 6, 1000)).toBeCloseTo(0.9742, 3)
    expect(run('cat', 2, 1000)).toBeCloseTo(0.9867, 3)
  }, 30000)

  it('reconstruct starts from the mixed state and stays Hermitian', () => {
    const data = binHomodyne(sampleHomodyne(makeState('vacuum'), { phases: 3, perPhase: 300, seed: 2 }))
    const rho = reconstruct(data, { N: 6, iterations: 30 })
    for (let i = 0; i < 6; i += 1) for (let j = 0; j < 6; j += 1) {
      close(rho[i][j][0], rho[j][i][0], 9)
      close(rho[i][j][1], -rho[j][i][1], 9)
    }
    expect(rho[0][0][0]).toBeGreaterThan(0.95)
  })
})
