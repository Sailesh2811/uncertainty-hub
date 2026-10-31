import { describe, it, expect } from 'vitest'
import {
  solve, CONT, markowitz, frontierConstants, frontierRisk, frontierWeights, portfolioStats,
  FIVE, CARD, cardinalitySolve, basketNames, qaoaRun, approxRatio, hitWithin, shotsFor, randomFeasibleChance,
  quboValue, quboToIsing, isingValue, anneal, cardinalityQubo, annealPortfolio, mulberry32,
  cities, distances, tourLength, tspExact, twoOpt, twoOptRuns, tspQubo, decodeTour, annealTsp,
  SITES, CUSTOMERS, capacityExact, serveCost, energies,
} from './applications.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('linear algebra and the continuous portfolio', () => {
  it('solves a linear system', () => {
    const x = solve([[2, 1], [1, 3]], [3, 5])
    close(x[0], 0.8)
    close(x[1], 1.4)
  })

  it('the KKT solution meets the budget and stationarity', () => {
    for (const q of [1, 2.5, 5, 10]) {
      const m = markowitz(q)
      close(m.w.reduce((a, b) => a + b, 0), 1)
      // 2qΣw − μ must be the same in every row (it equals −ν).
      const g = CONT.cov.map((row, i) => 2 * q * row.reduce((s, v, j) => s + v * m.w[j], 0) - CONT.mu[i])
      for (const v of g) close(v, g[0], 9)
      close(g[0], -m.nu)
    }
  })

  it('every Markowitz portfolio lies on the frontier', () => {
    for (const q of [1, 2.5, 5, 10]) {
      const m = markowitz(q)
      close(m.risk, frontierRisk(m.ret), 9)
    }
  })

  it('no random budget portfolio beats the frontier', () => {
    const rng = mulberry32(3)
    for (let t = 0; t < 300; t += 1) {
      const w = [rng() - 0.3, rng() - 0.3, rng() - 0.3, 0]
      w[3] = 1 - w[0] - w[1] - w[2]
      const s = portfolioStats(w, CONT)
      expect(s.risk).toBeGreaterThanOrEqual(frontierRisk(s.ret) - 1e-12)
    }
  })

  it('frontier weights hit their target return and the least-risk point matches 1/a', () => {
    for (const r of [0.04, 0.08, 0.12]) {
      const w = frontierWeights(r)
      const s = portfolioStats(w, CONT)
      close(s.ret, r)
      close(s.risk, frontierRisk(r))
    }
    const fc = frontierConstants()
    const s = portfolioStats(fc.minVarWeights, CONT)
    close(s.variance, 1 / fc.a)
    close(s.ret, fc.b / fc.a)
  })
})

describe('the hold-two-of-five portfolio', () => {
  it('the threshold is set by TECH + GOLD + BOND against BANK + BOND', () => {
    const E0 = energies(FIVE, { ...CARD, lam: 0 })
    const k3 = 0b11001
    const k2 = 0b10010
    expect(basketNames(k3)).toEqual(['TECH', 'GOLD', 'BOND'])
    expect(basketNames(k2)).toEqual(['BANK', 'BOND'])
    close(cardinalitySolve(0.1).minimalLam, E0[k2] - E0[k3], 6)
    expect(cardinalitySolve(0.01).best).toBe(k3)
    expect(cardinalitySolve(0.03).best).toBe(k2)
  })

  it('the QUBO matrix reproduces the portfolio energies', () => {
    for (const lam of [0.01, 0.1, 1]) {
      const { Q, offset } = cardinalityQubo(lam)
      const E = energies(FIVE, { ...CARD, lam })
      for (let k = 0; k < 32; k += 1) {
        const x = Array.from({ length: 5 }, (_, i) => (k >> i) & 1)
        close(quboValue(Q, x, offset), E[k], 12)
      }
    }
  })

  it('QAOA with the XY mixer never leaves the budget; with X it does', () => {
    close(qaoaRun(0.1, 2, 'xy').feasible, 1, 9)
    expect(qaoaRun(0.1, 2, 'x').feasible).toBeLessThan(0.7)
  })

  it('the ratio and hit-rate helpers', () => {
    close(approxRatio(0, [0, 1]), 1)
    close(approxRatio(1, [0, 1]), 0)
    close(hitWithin(0.1, 44), 1 - 0.9 ** 44)
    expect(hitWithin(0.1, 44)).toBeGreaterThan(0.99)
    expect(hitWithin(0.1, 43)).toBeLessThan(0.99)
    expect(shotsFor(0.1)).toBe(44)
    expect(shotsFor(1)).toBe(1)
    expect(shotsFor(0)).toBe(Infinity)
    close(randomFeasibleChance(5, 2), 0.1)
  })
})

describe('QUBO, Ising and annealing', () => {
  it('Ising form agrees with the QUBO on every input', () => {
    const rng = mulberry32(7)
    const n = 4
    const Q = Array.from({ length: n }, () => Array.from({ length: n }, () => rng() * 2 - 1))
    const iso = quboToIsing(Q, 0.5)
    for (let k = 0; k < 2 ** n; k += 1) {
      const x = Array.from({ length: n }, (_, i) => (k >> i) & 1)
      close(isingValue(iso, x.map((b) => 1 - 2 * b)), quboValue(Q, x, 0.5), 12)
    }
  })

  it('annealing a QUBO with a clear minimum finds it', () => {
    const Q = [[-1, 2, 0], [0, -1, 2], [0, 0, -1]]
    const out = anneal(Q, { sweeps: 200, rng: mulberry32(1) })
    expect(out.energy).toBe(-2)
    expect(out.x).toEqual([1, 0, 1])
  })

  it('annealing is seeded: the same seed gives the same runs', () => {
    expect(annealPortfolio(0.1, 30, 5)).toEqual(annealPortfolio(0.1, 30, 5, {}))
  })
})

describe('the travelling salesman', () => {
  it('enumeration counts (n − 1)!/2 tours and finds the shortest', () => {
    const D = distances(cities(5, 1))
    const ex = tspExact(D)
    expect(ex.distinct).toBe(12)
    expect(tspExact(distances(cities(6, 1))).distinct).toBe(60)
    close(tourLength(ex.tour, D), ex.length)
    expect(ex.worst).toBeGreaterThan(ex.length)
  })

  it('2-opt never lengthens a tour and ends at a local optimum', () => {
    const D = distances(cities(6, 2))
    const start = [0, 3, 1, 5, 2, 4]
    const r = twoOpt(start, D)
    expect(r.length).toBeLessThanOrEqual(tourLength(start, D) + 1e-12)
    expect(twoOpt(r.tour, D).moves).toBe(0)
    for (const L of twoOptRuns(D, 10, 2)) expect(L).toBeGreaterThanOrEqual(tspExact(D).length - 1e-9)
  })

  it('the TSP QUBO is zero penalty on a valid tour and decodes back', () => {
    const D = distances(cities(5, 1))
    const n = 5
    const A = 10
    const { Q, offset, vars } = tspQubo(D, A)
    expect(vars).toBe(25)
    const tour = [0, 3, 1, 2, 4]
    const x = new Array(25).fill(0)
    tour.forEach((city, t) => { x[city * n + t] = 1 })
    close(quboValue(Q, x, offset), tourLength(tour, D), 9)
    expect(decodeTour(x, n)).toEqual(tour)
    const broken = [...x]
    broken[0 * n + 0] = 0
    expect(decodeTour(broken, n)).toBeNull()
    expect(quboValue(Q, broken, offset)).toBeGreaterThan(-1)
  })

  it('annealing the TSP QUBO is seeded and counts within its runs', () => {
    const D = distances(cities(5, 1))
    const r = annealTsp(D, 1, 40, 1)
    expect(r.feasible).toBeLessThanOrEqual(40)
    expect(r.optimal).toBeLessThanOrEqual(r.feasible)
  })
})

describe('capacity planning', () => {
  it('enumerates 1,701 plans and keeps the cheapest valid one', () => {
    const r = capacityExact(1)
    expect(r.candidates).toBe(1701)
    const load = new Array(SITES.length).fill(0)
    CUSTOMERS.forEach((c, i) => { load[r.assign[i]] += c.demand })
    expect(load).toEqual(r.load)
    load.forEach((l, f) => expect(l).toBeLessThanOrEqual(SITES[f].cap))
    let serve = 0
    r.assign.forEach((f, c) => { serve += serveCost(f, c) })
    close(serve, r.serve)
  })

  it('serving cost is 0.1 per unit per unit of distance', () => {
    close(serveCost(1, 0), 0.1 * Math.hypot(4, 4) * 20)
  })
})
