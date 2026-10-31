import { describe, it, expect } from 'vitest'
import {
  Frac, fr, Lin, simplex, shadowPrices, dualOf, dualSimplex, revisedAt, rhsRange, vertices, bestVertex,
  isFeasible, objectiveAt, inverse, pivotLog, kleeMinty, FACTORY, DIET, INFEASIBLE, UNBOUNDED, TIED, BEALE,
} from './linear.js'

const S = (xs) => xs.map(String)

describe('exact arithmetic', () => {
  it('keeps fractions exact and prints them with a real minus', () => {
    expect(String(fr(1, 3).add(fr(1, 6)))).toBe('1/2')
    expect(String(fr(-6, 4))).toBe('−3/2')
    expect(String(fr(0.75))).toBe('3/4')
    expect(fr(2, 4).eq(fr(1, 2))).toBe(true)
    expect(new Frac(5).valueOf()).toBe(5)
  })

  it('orders a + bM as if M were larger than any number', () => {
    expect(new Lin(1000, -1).sign()).toBe(-1)
    expect(new Lin(-3, 0).cmp(new Lin(0, -1))).toBe(1)
    expect(String(new Lin(2, -3))).toBe('−3M + 2')
    expect(String(new Lin(fr(-4, 5), 1))).toBe('M − 4/5')
  })

  it('inverts a matrix exactly', () => {
    const M = [[1, 0, 0], [0, 2, 0], [0, 2, 3]].map((r) => r.map((v) => fr(v)))
    const I = inverse(M)
    expect(I.map(S)).toEqual([['1', '0', '0'], ['0', '1/2', '0'], ['0', '−1/3', '1/3']])
  })
})

describe('the factory', () => {
  it('has five corners, the best at (2, 6) with Z = 36', () => {
    expect(vertices(FACTORY).map((p) => `${p.x},${p.y}:${p.z}`)).toEqual(['0,0:0', '4,0:12', '4,3:27', '2,6:36', '0,6:30'])
    const best = bestVertex(FACTORY)
    expect([String(best.x), String(best.y), String(best.z)]).toEqual(['2', '6', '36'])
  })

  it('reaches it in two pivots by the largest coefficient and three by Bland', () => {
    const d = simplex(FACTORY)
    expect(d.status).toBe('optimal')
    expect(S(d.x)).toEqual(['2', '6'])
    expect(String(d.z)).toBe('36')
    expect(pivotLog(d).map((p) => `${p.enter}/${p.leave}`)).toEqual(['x2/s2', 'x1/s3'])
    expect(d.steps[0].ratios.map((q) => (q ? String(q) : null))).toEqual([null, '6', '9'])
    expect(d.steps[1].ratios.map((q) => (q ? String(q) : null))).toEqual(['4', null, '2'])
    expect(String(d.steps[1].z)).toBe('30')
    const b = simplex(FACTORY, { rule: 'bland' })
    expect(pivotLog(b).map((p) => `${p.enter}/${p.leave}`)).toEqual(['x1/s1', 'x2/s3', 's1/s2'])
    expect(String(b.z)).toBe('36')
  })

  it('has shadow prices 0, 3/2 and 1, equal to its dual optimum, and the same value 36', () => {
    const p = simplex(FACTORY)
    expect(S(shadowPrices(p))).toEqual(['0', '3/2', '1'])
    const d = dualOf(FACTORY)
    expect(d).toMatchObject({ sense: 'min', c: [4, 12, 18], A: [[1, 0, 3], [0, 2, 2]], b: [3, 5], rel: ['>=', '>='] })
    for (const method of ['bigM', 'twoPhase']) {
      const r = simplex(d, { method })
      expect(S(r.x)).toEqual(['0', '3/2', '1'])
      expect(String(r.z)).toBe('36')
    }
  })

  it('has weak duality: any feasible x and y bracket the optimum', () => {
    const d = dualOf(FACTORY)
    const pairs = [[[1, 1], [1, 2, 1]], [[4, 3], [0, 5, 3]], [[0, 6], [3, 3, 0]]]
    for (const [x, y] of pairs) {
      expect(isFeasible(FACTORY, x) && isFeasible(d, y)).toBe(true)
      expect(objectiveAt(FACTORY, x).valueOf()).toBeLessThanOrEqual(36)
      expect(objectiveAt(d, y).valueOf()).toBeGreaterThanOrEqual(36)
    }
  })

  it('reads the same answer from B⁻¹: x_B = B⁻¹b and y = c_B B⁻¹', () => {
    const r = revisedAt(FACTORY, ['s1', 'x2', 'x1'])
    expect(S(r.xB)).toEqual(['2', '6', '2'])
    expect(S(r.y)).toEqual(['0', '3/2', '1'])
    expect(r.Binv.map(S)).toEqual([['1', '1/3', '−1/3'], ['0', '1/2', '0'], ['0', '−1/3', '1/3']])
  })

  it('keeps its basis while b2 stays in [6, 18] and b3 in [12, 24]', () => {
    expect(rhsRange(FACTORY, 1)).toMatchObject({ low: 6, high: 18 })
    expect(rhsRange(FACTORY, 2)).toMatchObject({ low: 12, high: 24 })
    expect(rhsRange(FACTORY, 0)).toMatchObject({ low: 2, high: Infinity })
    // Inside the range each extra hour of plant 2 is worth 3/2.
    const z = (b2) => simplex({ ...FACTORY, b: [4, b2, 18] }).z.valueOf()
    expect(z(14) - z(12)).toBe(3)
    expect(z(18) - z(12)).toBe(9)
    expect(z(20) - z(18)).toBe(0)
  })
})

describe('the diet', () => {
  it('has its optimum at (6/5, 8/5) with cost 36/5 by Big M, two-phase and the dual simplex', () => {
    for (const method of ['bigM', 'twoPhase']) {
      const r = simplex(DIET, { method })
      expect(r.status).toBe('optimal')
      expect(S(r.x)).toEqual(['6/5', '8/5'])
      expect(String(r.z)).toBe('36/5')
      expect(pivotLog(r).map((p) => `${p.enter}/${p.leave}/${p.phase}`)).toEqual(
        method === 'bigM' ? ['x2/a1/2', 'x1/a2/2'] : ['x2/a1/1', 'x1/a2/1'],
      )
    }
    const ds = dualSimplex(DIET)
    expect(S(ds.x)).toEqual(['6/5', '8/5'])
    expect(String(ds.z)).toBe('36/5')
    expect(ds.pivots).toBe(2)
    expect(ds.steps.map((s) => [s.leave, s.enter])).toEqual([[0, 1], [1, 0], [-1, -1]])
  })

  it('prices the Big M start as −4M + 3 for x2, and phase one ends at zero', () => {
    const m = simplex(DIET, { method: 'bigM' })
    expect(m.steps[0].r.slice(0, 2).map(String)).toEqual(['−3M + 2', '−4M + 3'])
    expect(String(m.steps[0].z)).toBe('−10M')
    const t = simplex(DIET, { method: 'twoPhase' })
    expect(t.steps.filter((s) => s.phase === 1).map((s) => String(s.z))).toEqual(['−10', '−2', '0'])
  })

  it('has shadow prices 4/5 and 3/5, its dual optimum', () => {
    expect(S(shadowPrices(simplex(DIET)))).toEqual(['4/5', '3/5'])
    const d = simplex(dualOf(DIET))
    expect(S(d.x)).toEqual(['4/5', '3/5'])
    expect(String(d.z)).toBe('36/5')
  })
})

describe('special cases', () => {
  it('finds no feasible point when x1 + x2 must be at most 2 and at least 4', () => {
    expect(vertices(INFEASIBLE)).toHaveLength(0)
    expect(simplex(INFEASIBLE).status).toBe('infeasible')
    expect(simplex(INFEASIBLE, { method: 'twoPhase' }).status).toBe('infeasible')
  })

  it('stops with no leaving row when the region runs off to infinity', () => {
    const r = simplex(UNBOUNDED)
    expect(r.status).toBe('unbounded')
    expect(pivotLog(r).map((p) => `${p.enter}/${p.leave}`)).toEqual(['x1/s1'])
    expect(r.cols[r.steps.at(-1).enter].name).toBe('x2')
  })

  it('flags a tie when the objective is parallel to an edge', () => {
    const r = simplex(TIED)
    expect(r.tied).toBe(true)
    expect(String(r.z)).toBe('18')
    expect(vertices(TIED).filter((p) => p.z.eq(18)).map((p) => `${p.x},${p.y}`)).toEqual(['4,3', '2,6'])
  })

  it('cycles on Beale’s example by the largest coefficient, and Bland’s rule ends at 5/4', () => {
    const d = simplex(BEALE)
    expect(d.status).toBe('cycling')
    expect(d.pivots).toBe(6)
    expect(pivotLog(d).map((p) => p.enter)).toEqual(['x1', 'x2', 'x3', 'x4', 's1', 's2'])
    expect(d.steps.at(-1).basis).toEqual(d.steps[0].basis)
    const b = simplex(BEALE, { rule: 'bland' })
    expect(b.status).toBe('optimal')
    expect(S(b.x)).toEqual(['1', '0', '1', '0'])
    expect(String(b.z)).toBe('5/4')
    // The dual agrees, so 5/4 really is the optimum.
    expect(String(simplex(dualOf(BEALE), { method: 'twoPhase', rule: 'bland' }).z)).toBe('5/4')
  })

  it('visits all 2ⁿ corners of the Klee-Minty cube by the largest coefficient', () => {
    expect(simplex(kleeMinty(3)).pivots).toBe(7)
    expect(simplex(kleeMinty(4)).pivots).toBe(15)
    expect(String(simplex(kleeMinty(3)).z)).toBe('125')
    expect(simplex(kleeMinty(3), { rule: 'bland' }).pivots).toBe(5)
  })
})

describe('the solver against brute force', () => {
  it('matches the best corner on random small bounded problems', () => {
    let seed = 7
    const rand = (k) => { seed = (seed * 1103515245 + 12345) % 2147483648; return 1 + (seed % k) }
    for (let t = 0; t < 40; t += 1) {
      const lp = {
        sense: 'max',
        c: [rand(9), rand(9)],
        A: [[rand(6), rand(6)], [rand(6), rand(6)], [rand(6), rand(6)]],
        b: [rand(30), rand(30), rand(30)],
        rel: ['<=', '<=', '<='],
      }
      const r = simplex(lp, { rule: t % 2 ? 'bland' : 'dantzig' })
      expect(r.status).toBe('optimal')
      expect(r.z.eq(bestVertex(lp).z)).toBe(true)
      expect(String(simplex(dualOf(lp), { method: t % 2 ? 'twoPhase' : 'bigM' }).z)).toBe(String(r.z))
    }
  })
})

describe('basic solutions are corners', () => {
  it('gives the factory ten bases, five feasible, and those five are its corners', async () => {
    const { basicSolutions, simplex: run, pointAt } = await import('./linear.js')
    const all = basicSolutions(FACTORY)
    expect(all).toHaveLength(10)
    const feasible = all.filter((s) => s.feasible)
    expect(feasible).toHaveLength(5)
    const corners = feasible.map((s) => `${s.x[0]},${s.x[1]}`).sort()
    expect(corners).toEqual(vertices(FACTORY).map((p) => `${p.x},${p.y}`).sort())
    expect(all.filter((s) => s.singular)).toHaveLength(2)
    expect(all.filter((s) => !s.singular && !s.feasible)).toHaveLength(3)
    const r = run(FACTORY)
    expect(r.steps.map((s) => pointAt(r, s).map(String).join(','))).toEqual(['0,0', '0,6', '2,6'])
  })
})
