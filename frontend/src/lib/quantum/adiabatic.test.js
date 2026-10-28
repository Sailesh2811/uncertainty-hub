import { describe, expect, it } from 'vitest'
import {
  symmetricEigen, landauZener, landauZenerSimulated, landauZenerProblem, ising3Problem, partitionProblem, searchProblem,
  spectrum, minimumGap, adiabaticTimeScale, successProbability, run, searchGap, searchLocalIntegral, timeToReach,
  SEARCH_T90, trotterSuccess, thermalGroundProbability, chooseOneQubo, chooseOneValue, quboTable, quboMinimum,
  CHOOSE_WEIGHTS, partitionCosts, PARTITION_SET, groundIndex, bitsOf, isingCosts, transverseField, evolve, scheduleKnots,
} from './adiabatic.js'
import { symmetricEigenvalues } from './eigen.js'

const close = (a, b, tol = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(tol)

describe('linear algebra', () => {
  it('Jacobi eigenvectors agree with eigen.js and satisfy Hv = λv', () => {
    const M = [[2, -1, 0.5], [-1, 3, 0.2], [0.5, 0.2, -1]]
    const { values, vectors } = symmetricEigen(M)
    symmetricEigenvalues(M).forEach((v, i) => close(values[i], v, 1e-10))
    vectors.forEach((v, k) => {
      const Hv = M.map((row) => row.reduce((a, x, j) => a + x * v[j], 0))
      Hv.forEach((x, i) => close(x, values[k] * v[i], 1e-10))
    })
  })

  it('−ΣX on three qubits has ground energy −3', () => {
    close(symmetricEigen(transverseField(3)).values[0], -3)
  })

  it('evolution under a constant H keeps the norm and matches e^(−iHt) on an eigenvector', () => {
    const p = landauZenerProblem()
    const knots = [{ t: 0, s: 0 }, { t: 3, s: 0 }]
    const { re, im } = evolve(p, knots)
    // psi0 is an eigenvector of A, so only a phase e^(−iE t) appears.
    const E = symmetricEigen(p.A).values[0]
    close(re[0], p.psi0[0] * Math.cos(E * 3), 1e-4)
    close(im[0], -p.psi0[0] * Math.sin(E * 3), 1e-4)
    close(re.reduce((a, x, i) => a + x * x + im[i] * im[i], 0), 1, 1e-4)
  })
})

describe('Landau-Zener', () => {
  it('the simulation reproduces exp(−2πa²/v)', () => {
    for (const v of [0.5, 1, 2, 4]) close(landauZenerSimulated(0.5, v), landauZener(0.5, v), 2e-3)
    expect(landauZener(0.5, 1)).toBeCloseTo(0.208, 3)
    expect(landauZener(0.5, 0.5)).toBeCloseTo(0.043, 3)
    expect(landauZener(0.5, 2)).toBeCloseTo(0.456, 3)
  })
  it('the lab sweep has its minimum gap 2a = 1 at s = ½', () => {
    const sp = spectrum(landauZenerProblem())
    close(sp.minGap, 1, 1e-9)
    close(sp.sAtMin, 0.5)
  })
})

describe('the three-qubit Ising instance', () => {
  const p = ising3Problem()
  it('has costs 2, 0, −2, 0, −1, −1, −1, 3 and the unique ground state 010', () => {
    expect(p.costs).toEqual([2, 0, -2, 0, -1, -1, -1, 3])
    expect(bitsOf(groundIndex(p.costs), 3)).toBe('010')
  })
  it('has all eight levels reachable, minimum gap 0.481 at s = 0.664, time scale 5.0', () => {
    const sp = spectrum(p)
    expect(sp.dim).toBe(8)
    const mg = minimumGap(p)
    expect(mg.gap).toBeCloseTo(0.481, 3)
    expect(mg.s).toBeCloseTo(0.664, 3)
    expect(Math.max(...sp.coupling)).toBeCloseTo(1.158, 3)
    expect(adiabaticTimeScale(p)).toBeCloseTo(5.0, 1)
  })
  it('success climbs with T: 0.471, 0.702, 0.946, 0.996; adapted 0.949 at T = 10', () => {
    expect(successProbability(p, 5)).toBeCloseTo(0.471, 3)
    expect(successProbability(p, 10)).toBeCloseTo(0.702, 3)
    expect(successProbability(p, 20)).toBeCloseTo(0.946, 3)
    expect(successProbability(p, 40)).toBeCloseTo(0.996, 3)
    expect(successProbability(p, 10, 'adapted')).toBeCloseTo(0.949, 3)
  })
  it('the overlap starts at 1', () => {
    close(run(p, 10).overlaps[0], 1, 1e-12)
  })
})

describe('adiabatic search', () => {
  it('the 2 × 2 gap matches the formula and has minimum 1/√N', () => {
    for (const N of [4, 16, 64, 256]) {
      const sp = spectrum(searchProblem(N), 401)
      sp.s.forEach((s, k) => { if (k % 40 === 0) close(sp.gap[k], searchGap(N, s), 1e-9) })
      close(sp.minGap, 1 / Math.sqrt(N), 1e-9)
    }
  })
  it('the local integral is (N/√(N − 1)) arctan √(N − 1), tending to (π/2)√N', () => {
    const N = 256
    const K = 20000
    let sum = 0
    for (let k = 0; k < K; k += 1) { const s = (k + 0.5) / K; sum += 1 / (searchGap(N, s) ** 2) / K }
    close(sum, searchLocalIntegral(N), 1e-4)
    expect(searchLocalIntegral(1e6) / ((Math.PI / 2) * 1e3)).toBeCloseTo(1, 2)
  })
  it('SEARCH_T90 is what the simulation finds: linear about 2.9 N, adapted about 3.4 √N', () => {
    for (const row of SEARCH_T90) {
      const lin = timeToReach(() => searchProblem(row.N), 'linear')
      const ad = timeToReach(() => searchProblem(row.N), 'adapted')
      expect(Math.abs(lin - row.linear) / row.linear).toBeLessThan(0.005)
      expect(Math.abs(ad - row.adapted) / row.adapted).toBeLessThan(0.005)
    }
    for (const row of SEARCH_T90.slice(1)) {
      expect(row.linear / row.N).toBeGreaterThan(2.8)
      expect(row.linear / row.N).toBeLessThan(3.0)
      expect(row.adapted / Math.sqrt(row.N)).toBeGreaterThan(3.3)
      expect(row.adapted / Math.sqrt(row.N)).toBeLessThan(3.6)
    }
  }, 60000)
  it('the lab numbers at T = 100: N = 64 gives 0.708 and 1.000, N = 256 gives 0.264 and 0.991', () => {
    expect(successProbability(searchProblem(64), 100, 'linear', 401)).toBeCloseTo(0.708, 3)
    expect(successProbability(searchProblem(64), 100, 'adapted', 401)).toBeGreaterThan(0.9995)
    expect(successProbability(searchProblem(256), 100, 'linear', 401)).toBeCloseTo(0.264, 3)
    expect(successProbability(searchProblem(256), 100, 'adapted', 401)).toBeCloseTo(0.991, 3)
  })
})

describe('schedules', () => {
  it('the adapted schedule spends most of its time where the gap is small', () => {
    const N = 256
    const knots = scheduleKnots(Array.from({ length: 401 }, (_, k) => searchGap(N, k / 400)), 1, 'adapted')
    const tAt = (s) => knots[Math.round(s * 400)].t
    expect(tAt(0.6) - tAt(0.4)).toBeGreaterThan(0.6)
    close(knots[400].t, 1)
  })
})

describe('annealing and QUBO', () => {
  it('thermal ground probability of the instance: 0.947, 0.693, 0.417', () => {
    const E = ising3Problem().costs
    expect(thermalGroundProbability(E, 0.25)).toBeCloseTo(0.947, 3)
    expect(thermalGroundProbability(E, 0.5)).toBeCloseTo(0.693, 3)
    expect(thermalGroundProbability(E, 1)).toBeCloseTo(0.417, 3)
  })
  it('the QUBO expansion of choose-one equals the direct formula', () => {
    for (const P of [0, 1, 2, 3, 4]) {
      const { Q, offset } = chooseOneQubo(CHOOSE_WEIGHTS, P)
      for (const r of quboTable(Q, offset)) close(r.value, chooseOneValue(CHOOSE_WEIGHTS, P, r.bits))
    }
  })
  it('the penalty must exceed 2: P = 2 ties 100 with 110, P = 3 and 4 leave 100 at −3', () => {
    const at = (P) => { const { Q, offset } = chooseOneQubo(CHOOSE_WEIGHTS, P); return quboMinimum(Q, offset) }
    expect(at(0)).toEqual({ value: -6, argmin: ['111'] })
    expect(at(2)).toEqual({ value: -3, argmin: ['100', '110'] })
    expect(at(3)).toEqual({ value: -3, argmin: ['100'] })
    expect(at(4)).toEqual({ value: -3, argmin: ['100'] })
    const { Q, offset } = chooseOneQubo(CHOOSE_WEIGHTS, 4)
    expect(Q[0][0]).toBe(-7)
    expect(Q[0][1]).toBe(8)
    expect(offset).toBe(4)
    close(quboTable(Q, offset).find((r) => r.bits.join('') === '110').value, -1)
  })
  it('partitioning {2, 3, 4, 5, 6}: unique zero-cost split {2, 3, 5} against {4, 6}, next cost 4', () => {
    const c = partitionCosts(PARTITION_SET)
    const g = groundIndex(c)
    expect(c[g]).toBe(0)
    expect(c.filter((x) => x === 0)).toHaveLength(1)
    expect(bitsOf(g, 4)).toBe('0101')
    expect(Math.min(...c.filter((x) => x > 0))).toBe(4)
    const mg = minimumGap(partitionProblem())
    expect(mg.gap).toBeCloseTo(0.055, 3)
    expect(mg.s).toBeCloseTo(0.9, 1)
  })
  it('isingCosts reads z = +1 for bit 0', () => {
    expect(isingCosts(2, [[0, 1, 1]])).toEqual([1, -1, -1, 1])
  })
})

describe('QAOA as a Trotterised schedule', () => {
  it('p = 10 gives 0.138, p = 20 gives 0.913, p = 100 gives 0.944; the continuous run 0.946', () => {
    const p = ising3Problem()
    expect(trotterSuccess(p, 20, 10)).toBeCloseTo(0.138, 3)
    expect(trotterSuccess(p, 20, 20)).toBeCloseTo(0.913, 3)
    expect(trotterSuccess(p, 20, 100)).toBeCloseTo(0.944, 3)
    expect(successProbability(p, 20)).toBeCloseTo(0.946, 3)
  })
})
