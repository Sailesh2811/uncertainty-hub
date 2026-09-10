/**
 * The Topological Quantum Computing chapter's arithmetic, pinned.
 *
 * Four of this chapter's five computed figures make claims that have an
 * analytic answer, so they are checked against that answer rather than
 * against a recorded number. The Kitaev chain's splitting is exactly zero at
 * the sweet spot and decays by exactly mu / 2t per site away from it; the
 * fusion space dimensions are exactly the Fibonacci numbers and exactly the
 * powers of two; the Ising braid group has exactly 24 elements modulo global
 * phase; and the two approximation curves have to disagree in the specific
 * way that separates a finite gate set from a dense one.
 */
import { describe, it, expect } from 'vitest'
import {
  kitaevSpectrum,
  splittingCurve,
  fusionSpaceDim,
  fusionGrowth,
  QUANTUM_DIMENSION,
  braidClosure,
  braidGate,
  braidGenerators,
  gateDistance,
  gateKey,
  matDagger,
  matMul,
  nameOf,
  closestReach,
  approximationCurve,
  randomTargets,
  protectionCurve,
  crossoverLength,
  IDENTITY,
  ISING_BRAID,
  FIBONACCI_BRAID,
  T_GATE,
  TQC_CLAIMS,
} from './topological.js'

describe('the Kitaev chain', () => {
  it('has exactly zero splitting at the sweet spot, at every length', () => {
    for (const sites of [3, 5, 8, 12, 16]) {
      expect(Math.abs(kitaevSpectrum(sites, 0, 1, 1).splitting)).toBeLessThan(1e-9)
    }
  })

  it('has a bulk gap of 2t at the sweet spot, which is the analytic value', () => {
    expect(kitaevSpectrum(12, 0, 1, 1).bulkGap).toBeCloseTo(2, 6)
  })

  it('decays by exactly mu / 2t per site inside the topological phase', () => {
    for (const mu of [1, 1.5]) {
      const curve = splittingCurve(mu, [9, 11, 13, 15])
      for (let i = 1; i < curve.length; i += 1) {
        const sitesApart = curve[i].sites - curve[i - 1].sites
        const perSite = (curve[i].splitting / curve[i - 1].splitting) ** (1 / sitesApart)
        expect(perSite).toBeCloseTo(mu / 2, 2)
      }
    }
  })

  it('does not decay at all outside it, flattening near |mu| - 2t instead', () => {
    const curve = splittingCurve(3, [9, 13, 17])
    expect(curve[2].splitting).toBeLessThan(curve[0].splitting)
    expect(curve[2].splitting).toBeGreaterThan(1)
    expect(curve[2].splitting).toBeLessThan(1.2)
    expect(kitaevSpectrum(13, 3).topological).toBe(false)
    expect(kitaevSpectrum(13, 1).topological).toBe(true)
  })
})

describe('the fusion space', () => {
  it('counts the Fibonacci numbers for Fibonacci anyons', () => {
    const dims = [2, 3, 4, 5, 6, 7, 8].map((n) => fusionSpaceDim('fibonacci', n).vacuum)
    expect(dims).toEqual([1, 1, 2, 3, 5, 8, 13])
  })

  it('counts 2^(n/2 - 1) for Ising anyons, so four sigma anyons are one qubit', () => {
    expect(fusionSpaceDim('ising', 4).vacuum).toBe(2)
    expect(fusionSpaceDim('ising', 6).vacuum).toBe(4)
    expect(fusionSpaceDim('ising', 8).vacuum).toBe(8)
    // An odd number of sigma anyons cannot fuse to the vacuum at all.
    expect(fusionSpaceDim('ising', 5).vacuum).toBe(0)
    expect(fusionSpaceDim('fibonacci', 4).vacuum).toBe(2)
  })

  it('grows by the quantum dimension per anyon, in the large-n limit', () => {
    const rows = fusionGrowth([10, 12, 14])
    const ratio = (a, b) => (b / a) ** (1 / 2)
    expect(ratio(rows[1].fibonacci, rows[2].fibonacci)).toBeCloseTo(QUANTUM_DIMENSION.fibonacci, 1)
    expect(ratio(rows[1].ising, rows[2].ising)).toBeCloseTo(QUANTUM_DIMENSION.ising, 6)
  })
})

describe('braiding Ising anyons', () => {
  it('generates exactly 24 gates modulo global phase, and stops at length 4', () => {
    const { gates, growth, saturated } = braidClosure('ising', 10)
    expect(gates).toHaveLength(24)
    expect(saturated).toBe(true)
    const settled = growth.find((g) => g.distinct === 24)
    expect(settled.length).toBe(4)
    // Nothing new after that, however much longer the braid runs.
    expect(growth.at(-1).distinct).toBe(24)
  })

  it('reaches the Clifford gates a reader already knows by name', () => {
    const { gates } = braidClosure('ising', 6)
    const names = new Set(gates.map((U) => nameOf(U)).filter(Boolean))
    for (const name of ['I', 'X', 'Y', 'Z', 'H', 'S', 'S dagger']) {
      expect(names).toContain(name)
    }
  })

  it('cannot reach the T gate, or get closer to it than a fixed floor', () => {
    const { gates } = braidClosure('ising', 8)
    expect(gates.map((U) => nameOf(U))).not.toContain('T')
    const floor = closestReach(gates, T_GATE)
    expect(floor).toBeGreaterThan(0.2)
    expect(floor).toBeCloseTo(0.2759, 3)
  })

  it('reads a braid word left to right, and undoes itself', () => {
    const word = ['s1', 's2', 's1']
    const gate = braidGate('ising', word)
    const undo = braidGate('ising', ['s1i', 's2i', 's1i'].reverse())
    // 1e-7, not 1e-9: the distance is a square root, so a residual of 1e-16
    // in the trace comes back out at 1e-8.
    expect(gateDistance(matMul(undo, gate), IDENTITY)).toBeLessThan(1e-7)
  })

  it('pairs every generator with its own inverse, next to it in the list', () => {
    for (const model of ['ising', 'fibonacci']) {
      const gens = braidGenerators(model)
      for (let i = 0; i < gens.length; i += 2) {
        const product = matMul(gens[i].matrix, gens[i + 1].matrix)
        expect(gateDistance(product, IDENTITY)).toBeLessThan(1e-7)
      }
    }
  })
})

describe('braiding Fibonacci anyons', () => {
  it('never saturates: the reachable set keeps growing with braid length', () => {
    const { growth } = braidClosure('fibonacci', 6, 2000)
    for (let i = 1; i < growth.length; i += 1) {
      expect(growth[i].distinct).toBeGreaterThan(growth[i - 1].distinct)
    }
  })

  it('keeps improving with length where Ising freezes, on the same targets', () => {
    const targets = randomTargets(12)
    const fib = approximationCurve('fibonacci', 9, targets)
    const ising = approximationCurve('ising', 9, targets)

    // Ising stops improving once its 24 gates are all reached.
    expect(ising.at(-1).error).toBeCloseTo(ising[4].error, 9)
    expect(ising.at(-1).error).toBeGreaterThan(0.2)

    // Fibonacci is still improving at the end of the same search.
    expect(fib.at(-1).error).toBeLessThan(fib[4].error)
    expect(fib.at(-1).error).toBeLessThan(ising.at(-1).error / 3)
  })

  it('has unitary generators, like any gate', () => {
    for (const b of [ISING_BRAID, FIBONACCI_BRAID]) {
      for (const U of [b.s1, b.s2]) {
        expect(gateKey(matMul(U, matDagger(U)))).toBe(gateKey(IDENTITY))
      }
    }
  })
})

describe('what the protection is worth', () => {
  it('is dominated by the splitting on a short wire and by heat on a long one', () => {
    const curve = protectionCurve(1.4, 0.15)
    expect(curve[0].dominant).toBe('splitting')
    expect(curve.at(-1).dominant).toBe('thermal')
    const crossover = crossoverLength(curve)
    expect(crossover).toBeGreaterThan(curve[0].sites)
    expect(crossover).toBeLessThan(curve.at(-1).sites)
  })

  it('moves the crossover further out as the device gets colder', () => {
    const warm = crossoverLength(protectionCurve(1.4, 0.25))
    const cold = crossoverLength(protectionCurve(1.4, 0.15))
    expect(cold).toBeGreaterThan(warm)
  })

  it('leaves a floor that no extra length gets below', () => {
    const curve = protectionCurve(1.4, 0.15)
    const floor = curve.at(-1).thermal
    expect(curve.at(-1).total).toBeGreaterThan(floor)
    // By the longest wire in the sweep the splitting is a quarter of the
    // thermal floor and falling, so the total is the floor and little else.
    expect(curve.at(-1).total).toBeLessThan(floor * 1.3)
    expect(curve[0].total).toBeGreaterThan(floor * 10)
  })
})

describe('the verdict table', () => {
  it('says the non-local storage claim is the only one that holds', () => {
    const holding = TQC_CLAIMS.filter((c) => c.holds)
    expect(holding).toHaveLength(1)
    expect(holding[0].id).toBe('nonlocal')
    for (const row of TQC_CLAIMS) {
      expect(row.why.length).toBeGreaterThan(80)
      expect(row.why).not.toContain('—')
      expect(row.claim).not.toContain('—')
    }
  })
})
