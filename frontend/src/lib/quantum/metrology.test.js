import { describe, it, expect } from 'vitest'
import {
  pPlus, ramseyProbs, ramseyFisher, fisherOf, errorPropagation, crbWidth, mleRamsey, mleNumeric,
  binomialPmf, estimatorStats, simulateMle, histogram, qfiPure, qfiMixed, qfiQubitZ, qfiTilted,
  totalJz, plusProduct, ghzKet, dephasedGhz, jzDistribution, qfiProduct, qfiGhz, deltaProduct,
  deltaGhz, bestGhzN, infoProduct, infoGhz, infoBound, deltaBound, PRODUCT_PEAK, BOUND_PEAK,
  deltaOmegaProduct, deltaOmegaBound, DEPHASING_GAIN, sql, heisenberg,
} from './metrology.js'
import { KETS, PAULI, densityOf, rhoFromBloch, matScale } from './densityMatrix.js'

const P = Math.PI
const HZ = matScale(PAULI.Z, 0.5)

describe('the Ramsey model and its Fisher information', () => {
  it('has the fringe p(+) = (1 + C cos φ)/2', () => {
    expect(pPlus(0, 1)).toBe(1)
    expect(pPlus(P / 2, 0.8)).toBeCloseTo(0.5, 12)
    const [a, b] = ramseyProbs(P / 3, 0.9)
    expect(a + b).toBeCloseTo(1, 12)
  })

  it('closed form agrees with the definition, numerically differentiated', () => {
    for (const C of [0.3, 0.8, 0.99]) {
      for (const phi of [0.3, 1, 2, 2.9]) {
        expect(fisherOf((x) => ramseyProbs(x, C), phi)).toBeCloseTo(ramseyFisher(C, phi), 6)
      }
    }
  })

  it('is 1 for every φ at C = 1, and C² at best otherwise', () => {
    for (const phi of [0.1, 1, 2, 3]) expect(fisherOf((x) => ramseyProbs(x, 1), phi)).toBeCloseTo(1, 6)
    expect(ramseyFisher(0.8, P / 2)).toBeCloseTo(0.64, 12)
    expect(ramseyFisher(0.8, P / 4)).toBeCloseTo(0.4706, 4)
    expect(ramseyFisher(0.8, P / 6)).toBeCloseTo(0.3077, 4)
    expect(ramseyFisher(0.8, 0)).toBe(0)
  })

  it('error propagation is exactly the Cramér-Rao width for this model', () => {
    for (const [C, phi, N] of [[0.8, 1, 100], [0.5, 2, 30], [0.95, P / 2, 1000]]) {
      expect(errorPropagation(C, phi, N)).toBeCloseTo(crbWidth(N, ramseyFisher(C, phi)), 10)
    }
    expect(crbWidth(100, 1)).toBeCloseTo(0.1, 12)
  })
})

describe('estimators', () => {
  it('the closed-form MLE matches a numerical maximum of the likelihood', () => {
    for (const [k, N, C] of [[70, 100, 0.9], [3, 10, 1], [55, 100, 0.5], [12, 40, 0.8]]) {
      expect(mleNumeric(k, N, C)).toBeCloseTo(mleRamsey(k, N, C), 6)
    }
    expect(mleRamsey(0, 10, 0.5)).toBeCloseTo(P, 12)
  })

  it('the binomial sums to 1', () => {
    expect(binomialPmf(30, 0.3).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12)
  })

  it('part 01 worked example: N = 4, C = 1, φ = 60°', () => {
    const s = estimatorStats(4, 1, P / 3)
    expect(s.pmf.map((p) => p * 256)).toEqual([1, 12, 54, 108, 81].map((x) => expect.closeTo(x, 9)))
    expect(s.mean).toBeCloseTo(0.884, 3)
    expect(s.bias).toBeCloseTo(-0.164, 3)
    expect(s.variance).toBeCloseTo(0.447, 3)
    expect(s.mse).toBeCloseTo(0.473, 3)
  })

  it('a biased estimator can sit below the bound: N = 4, φ = 0.2', () => {
    const s = estimatorStats(4, 1, 0.2)
    expect(s.variance).toBeCloseTo(0.042, 3)
    expect(s.variance).toBeLessThan(0.25)
    expect(s.bias).toBeCloseTo(-0.159, 3)
    expect(s.pmf[4]).toBeCloseTo(0.961, 3)
  })

  it('the MLE variance approaches 1/(N F) as N grows', () => {
    const F = ramseyFisher(0.9, P / 3)
    expect(F).toBeCloseTo(0.762, 3)
    const ratio = (N) => estimatorStats(N, 0.9, P / 3).variance * N * F
    expect(ratio(10)).toBeCloseTo(1.231, 3)
    expect(ratio(100)).toBeCloseTo(1.024, 3)
    expect(ratio(1000)).toBeCloseTo(1.002, 3)
    expect(estimatorStats(10, 0.9, P / 3).bias).toBeCloseTo(-0.047, 3)
  })

  it('seeded simulations reproduce and land near the exact numbers', () => {
    const a = simulateMle({ N: 100, C: 0.9, phi: P / 3, seed: 1 })
    const b = simulateMle({ N: 100, C: 0.9, phi: P / 3, seed: 1 })
    expect(a.estimates).toEqual(b.estimates)
    expect(a.variance * 100 * ramseyFisher(0.9, P / 3)).toBeCloseTo(0.995, 3)
    expect(histogram([0, 0.5, 1, 1], 0, 1, 2)).toEqual([1, 3])
  })
})

describe('quantum Fisher information', () => {
  it('4 Var(H): |+⟩ gives 1 and |0⟩ gives 0 for H = Z/2', () => {
    expect(qfiPure(KETS['|+>'], HZ)).toBeCloseTo(1, 12)
    expect(qfiPure(KETS['|0>'], HZ)).toBeCloseTo(0, 12)
  })

  it('the mixed formula agrees with 4 Var(H) on pure states and with the Bloch formula on mixed ones', () => {
    expect(qfiMixed(densityOf(KETS['|+>']), HZ)).toBeCloseTo(1, 8)
    for (const r of [{ x: 0.6, y: 0, z: 0.3 }, { x: 0.2, y: 0.5, z: -0.4 }]) {
      const rho = rhoFromBloch(r)
      expect(qfiMixed(rho, HZ)).toBeCloseTo(qfiQubitZ(rho), 8)
      expect(qfiQubitZ(rho)).toBeCloseTo(r.x ** 2 + r.y ** 2, 12)
    }
    expect(qfiTilted(P / 2, 0.8)).toBeCloseTo(0.64, 12)
    expect(qfiTilted(P / 6, 1)).toBeCloseTo(0.25, 12)
  })

  it('the dephased qubit: F_Q = C², the best Ramsey F', () => {
    const C = Math.exp(-0.5)
    expect(qfiMixed(rhoFromBloch({ x: C, y: 0, z: 0 }), HZ)).toBeCloseTo(ramseyFisher(C, P / 2), 8)
  })
})

describe('N probes', () => {
  it('product gives N, GHZ gives N²', () => {
    for (const N of [1, 2, 3, 4]) {
      expect(qfiPure(plusProduct(N), totalJz(N))).toBeCloseTo(N, 9)
      expect(qfiPure(ghzKet(N), totalJz(N))).toBeCloseTo(N * N, 9)
    }
    expect(qfiMixed(dephasedGhz(3, 0.5), totalJz(3))).toBeCloseTo(2.25, 8)
  })

  it('the J_z distributions have variance N/4 and N²/4', () => {
    for (const N of [5, 10]) {
      for (const [kind, want] of [['product', N / 4], ['ghz', (N * N) / 4]]) {
        const d = jzDistribution(N, kind)
        const mean = d.reduce((s, x) => s + x.p * x.m, 0)
        expect(d.reduce((s, x) => s + x.p, 0)).toBeCloseTo(1, 12)
        expect(d.reduce((s, x) => s + x.p * (x.m - mean) ** 2, 0)).toBeCloseTo(want, 10)
      }
    }
  })

  it('SQL and Heisenberg at N = 100', () => {
    expect(sql(100)).toBeCloseTo(0.1, 12)
    expect(heisenberg(100)).toBeCloseTo(0.01, 12)
    expect(deltaProduct(100, 0)).toBeCloseTo(0.1, 12)
    expect(deltaGhz(100, 0)).toBeCloseTo(0.01, 12)
  })

  it('at fixed γt = 0.01 GHZ is best at N = 100 and loses by N = 1000', () => {
    expect(bestGhzN(0.01)).toBeCloseTo(100, 9)
    expect(deltaGhz(100, 0.01)).toBeCloseTo(0.0272, 4)
    expect(deltaProduct(100, 0.01)).toBeCloseTo(0.1010, 4)
    expect(deltaGhz(1000, 0.01)).toBeCloseTo(22.03, 2)
    expect(deltaProduct(1000, 0.01)).toBeCloseTo(0.0319, 4)
    expect(qfiGhz(100, 0.01)).toBeCloseTo(1e4 * Math.exp(-2), 6)
    expect(qfiProduct(100, 0.01)).toBeCloseTo(98.02, 2)
  })
})

describe('dephasing in a fixed total time', () => {
  it('product and GHZ have the same peak, 1/(2e), and the bound is 1/2', () => {
    expect(PRODUCT_PEAK()).toBeCloseTo(0.184, 3)
    expect(infoProduct(0.5)).toBeCloseTo(PRODUCT_PEAK(), 12)
    for (const N of [2, 5, 20]) expect(infoGhz(1 / (2 * N), N)).toBeCloseTo(PRODUCT_PEAK(), 12)
    // no t does better than the peak
    for (let t = 0.01; t < 3; t += 0.01) {
      expect(infoProduct(t)).toBeLessThanOrEqual(PRODUCT_PEAK() + 1e-12)
      expect(infoGhz(t, 7)).toBeLessThanOrEqual(PRODUCT_PEAK() + 1e-12)
      expect(infoBound(t)).toBeLessThanOrEqual(BOUND_PEAK() + 1e-12)
      expect(infoBound(t)).toBeGreaterThanOrEqual(infoProduct(t))
    }
    expect(BOUND_PEAK() / PRODUCT_PEAK()).toBeCloseTo(Math.E, 12)
    expect(DEPHASING_GAIN).toBeCloseTo(1.649, 3)
  })

  it('per run at γt = 0.5 and N = 100: bound 0.131 against product 0.165', () => {
    expect(deltaBound(100, 0.5)).toBeCloseTo(0.131, 3)
    expect(deltaProduct(100, 0.5)).toBeCloseTo(0.165, 3)
  })

  it('the part 07 worked example: 10⁴ atoms, γ = 100 per second, one second', () => {
    expect(deltaOmegaProduct(1e4, 1, 100)).toBeCloseTo(0.233, 3)
    expect(deltaOmegaBound(1e4, 1, 100)).toBeCloseTo(0.141, 3)
    expect(deltaOmegaProduct(1e4, 1, 100) / deltaOmegaBound(1e4, 1, 100)).toBeCloseTo(DEPHASING_GAIN, 12)
  })
})
