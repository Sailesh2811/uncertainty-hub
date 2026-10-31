import { describe, it, expect } from 'vitest'
import {
  fr, add, mul, div, show, fracPart, toNum, solveLP, EXAMPLE, KNAPSACK, knapsackProblem, FIXED_COST,
  fixedCostProblem, BIG_M, assignmentProblem, roundings, integerPoints, feasible, objective,
  branchAndBound, treeLayout, gomoryCut, cuttingPlanes, branchAndCut, knapsackDP, knapsackGreedy,
  polygon2D, boundRows, num,
} from './integer.js'

/** Brute force over a box of integer points, the check every solver answer must pass. */
function bruteForce(problem, box) {
  const n = problem.c.length
  let best = null
  const x = new Array(n).fill(0)
  const walk = (j) => {
    if (j === n) {
      if (feasible(problem, x)) {
        const z = objective(problem, x)
        if (!best || z > best.z) best = { z, x: [...x] }
      }
      return
    }
    for (let v = 0; v <= box; v += 1) { x[j] = v; walk(j + 1) }
  }
  walk(0)
  return best
}

describe('rationals', () => {
  it('reduce, add, multiply, divide and split off the fractional part', () => {
    expect(fr(6, -8)).toEqual({ n: -3, d: 4 })
    expect(show(add(fr(1, 4), fr(3, 4)))).toBe('1')
    expect(show(mul(fr(2, 3), fr(9, 4)))).toBe('3/2')
    expect(show(div(fr(1, 2), fr(1, 4)))).toBe('2')
    expect(show(fracPart(fr(-1, 4)))).toBe('3/4')
    expect(show(fracPart(fr(9, 4)))).toBe('1/4')
  })
})

describe('the LP solver', () => {
  it('solves the running example exactly: (9/4, 15/4), z = 165/4', () => {
    const lp = solveLP(EXAMPLE)
    expect(lp.status).toBe('optimal')
    expect(lp.x.map(show)).toEqual(['9/4', '15/4'])
    expect(show(lp.z)).toBe('165/4')
  })

  it('handles ≥ and = rows by two phases, and reports infeasible and unbounded problems', () => {
    expect(solveLP({ c: [1, 1], rows: [{ a: [1, 1], op: '<=', b: 2 }, { a: [1, 0], op: '>=', b: 3 }] }).status).toBe('infeasible')
    expect(solveLP({ c: [1, 0], rows: [{ a: [0, 1], op: '<=', b: 2 }] }).status).toBe('unbounded')
    const lp = solveLP({ c: [-1, -1], rows: [{ a: [1, 2], op: '>=', b: 4 }, { a: [3, 1], op: '>=', b: 6 }] })
    expect(lp.x.map(show)).toEqual(['8/5', '6/5'])
    const eq = solveLP({ c: [1, 2], rows: [{ a: [1, 1], op: '=', b: 3 }, { a: [1, 0], op: '<=', b: 2 }] })
    expect(eq.x.map(show)).toEqual(['0', '3'])
  })

  it('agrees with checking every vertex on random 2D problems', () => {
    let s = 3
    const r = () => { s = (s * 16807) % 2147483647; return s }
    for (let t = 0; t < 40; t += 1) {
      const p = { c: [1 + (r() % 9), 1 + (r() % 9)], rows: [0, 1, 2].map(() => ({ a: [1 + (r() % 7), 1 + (r() % 7)], op: '<=', b: 10 + (r() % 30) })) }
      const lp = solveLP(p)
      const best = Math.max(...polygon2D(p).map((v) => objective(p, v)))
      expect(toNum(lp.z)).toBeCloseTo(best, 9)
    }
  })
})

describe('rounding and the bound', () => {
  it('the nearest rounding (2, 4) breaks 5x + 9y ≤ 45, and the integer optimum is (0, 5) with 40', () => {
    const r = roundings()
    expect(r.lp).toEqual([2.25, 3.75])
    expect(r.z).toBe(41.25)
    expect(r.nearest).toEqual([2, 4])
    expect(r.nearestFeasible).toBe(false)
    expect(5 * 2 + 9 * 4).toBe(46)
    expect(r.out).toEqual([
      { p: [2, 3], feasible: true, z: 34 },
      { p: [2, 4], feasible: false, z: 42 },
      { p: [3, 3], feasible: true, z: 39 },
      { p: [3, 4], feasible: false, z: 47 },
    ])
    const ip = integerPoints()
    expect(ip.best).toEqual({ p: [0, 5], z: 40 })
    expect(ip.pts).toHaveLength(25)
  })

  it('the relaxation bounds every model from above', () => {
    for (const p of [EXAMPLE, knapsackProblem(), FIXED_COST]) {
      expect(toNum(solveLP(p).z)).toBeGreaterThanOrEqual(branchAndBound(p).best.z)
    }
  })
})

describe('branch and bound', () => {
  it('solves the running example in 9 nodes, either order, and agrees with brute force', () => {
    for (const order of ['depth', 'best']) {
      const bb = branchAndBound(EXAMPLE, { order })
      expect(bb.count).toBe(9)
      expect(bb.best).toEqual({ x: [0, 5], z: 40 })
    }
    expect(bruteForce(EXAMPLE, 9).z).toBe(40)
  })

  it('depth-first finds 34, then 37, then 40; best-first finds 39 third', () => {
    const d = branchAndBound(EXAMPLE, { order: 'depth' }).nodes
    expect(d.filter((n) => n.status === 'integer').map((n) => n.z)).toEqual([34, 37, 40])
    expect(d.map((n) => n.status)).toEqual(['branched', 'branched', 'integer', 'branched', 'branched', 'integer', 'integer', 'infeasible', 'pruned'])
    expect(d[1].z).toBeCloseTo(41.111, 3)
    expect(d[1].x[1]).toBeCloseTo(35 / 9, 9)
    expect(d[3].x).toEqual([1.8, 4])
    expect(d[3].z).toBe(41)
    expect(d[8]).toMatchObject({ branch: 'x1 ≥ 3', status: 'pruned', z: 39 })
    const b = branchAndBound(EXAMPLE, { order: 'best' }).nodes
    expect(b[2]).toMatchObject({ status: 'integer', z: 39, x: [3, 3] })
  })

  it('on the knapsack, depth-first solves 23 nodes and best-first 5, both reaching 27', () => {
    const d = branchAndBound(knapsackProblem(), { order: 'depth' })
    const b = branchAndBound(knapsackProblem(), { order: 'best' })
    expect(d.count).toBe(23)
    expect(b.count).toBe(5)
    expect(d.best.z).toBe(27)
    expect(b.best.z).toBe(27)
    expect(d.best.x).toEqual([1, 1, 0, 0, 1, 0])
    // Depth-first meets the optimum only at its last node, the root's up branch.
    expect(d.nodes[22]).toMatchObject({ branch: 'x5 ≥ 1', status: 'integer', z: 27 })
    expect(d.nodes.filter((n) => n.status === 'integer').map((n) => n.z)).toEqual([19, 25, 27])
    // A node with LP value 20.83 against an incumbent of 20: whole-number values cannot reach 21.
    const k5 = branchAndBound({ c: [10, 13, 7, 8, 3], rows: knapsackProblem({ values: [10, 13, 7, 8, 3], weights: [5, 6, 4, 5, 2], capacity: 10 }).rows })
    expect(k5.nodes.find((n) => n.status === 'pruned').z).toBeCloseTo(20.833, 3)
    expect(k5.best.z).toBe(20)
  })

  it('every node agrees with brute force on random small integer programs', () => {
    let s = 11
    const r = () => { s = (s * 48271) % 2147483647; return s }
    for (let t = 0; t < 25; t += 1) {
      const p = { c: [1 + (r() % 9), 1 + (r() % 9), 1 + (r() % 9)], rows: [0, 1].map(() => ({ a: [1 + (r() % 6), 1 + (r() % 6), 1 + (r() % 6)], op: '<=', b: 8 + (r() % 20) })) }
      const truth = bruteForce(p, 28)
      for (const order of ['depth', 'best']) expect(branchAndBound(p, { order }).best.z).toBe(truth.z)
    }
  })

  it('lays the tree out with the down branch on the left', () => {
    const { nodes, leaves } = treeLayout(branchAndBound(EXAMPLE).nodes)
    expect(leaves).toBe(5)
    const root = nodes.find((n) => n.id === 0)
    expect(root.kids.map((k) => k.branch)).toEqual(['x1 ≤ 2', 'x1 ≥ 3'])
  })
})

describe('the big-M fixed-cost model', () => {
  it('the relaxation pays a fraction of a setup: bound 22 at M = 10, 36 at 20, 47 at 40; the answer is 20', () => {
    const lp10 = solveLP(fixedCostProblem(10))
    expect(lp10.x.map(show)).toEqual(['10', '2', '1', '1/5'])
    expect(show(lp10.z)).toBe('22')
    expect(BIG_M.map((m) => toNum(solveLP(fixedCostProblem(m)).z))).toEqual([22, 36, 47])
    expect(BIG_M.map((m) => branchAndBound(fixedCostProblem(m)).count)).toEqual([3, 7, 7])
    for (const m of BIG_M) expect(branchAndBound(fixedCostProblem(m)).best).toEqual({ x: [10, 0, 1, 0], z: 20 })
    expect(bruteForce(FIXED_COST, 10).z).toBe(20)
  })
})

describe('the assignment problem', () => {
  it('its LP relaxation is already a whole assignment, total time 9, in one node', () => {
    const lp = solveLP(assignmentProblem())
    expect(lp.x.map(show)).toEqual(['0', '1', '0', '1', '0', '0', '0', '0', '1'])
    expect(-toNum(lp.z)).toBe(9)
    expect(branchAndBound(assignmentProblem()).count).toBe(1)
    // Every one of the 6 assignments, by hand.
    const C = [[9, 2, 7], [6, 4, 3], [5, 8, 1]]
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]
    expect(Math.min(...perms.map((p) => p.reduce((s, j, i) => s + C[i][j], 0)))).toBe(9)
  })
})

describe('Gomory cuts', () => {
  it('the first cut is 4x + 7y ≤ 35, from the tableau row x + (9/4)s1 − (1/4)s2 = 9/4', () => {
    const lp = solveLP(EXAMPLE)
    const { T, basis, N } = lp.tableau
    const row = T[basis.indexOf(0)]
    expect([row[2], row[3], row[N]].map(show)).toEqual(['9/4', '-1/4', '9/4'])
    expect(gomoryCut(lp)).toEqual({ a: [-4, -7], b: -35 })
    expect(4 * 2.25 + 7 * 3.75).toBe(35.25)
  })

  it('three cuts reach the integer optimum: 41.25, 41, 40.5, then 40 at (0, 5)', () => {
    const cp = cuttingPlanes(EXAMPLE)
    expect(cp.cuts).toBe(3)
    expect(cp.rounds.map((r) => r.z)).toEqual([41.25, 41, 40.5, 40])
    expect(cp.rounds.slice(0, 3).map((r) => r.cut)).toEqual([{ a: [-4, -7], b: -35 }, { a: [-3, -5], b: -25 }, { a: [-2, -3], b: -15 }])
    expect(cp.rounds[1].x[0]).toBeCloseTo(7 / 3, 9)
    expect(cp.rounds[2].x).toEqual([2.5, 3.5])
    expect(cp.rounds[3].x).toEqual([0, 5])
  })

  it('no cut removes an integer point, and each removes the LP point it was cut from', () => {
    const cp = cuttingPlanes(EXAMPLE)
    for (const r of cp.rounds.slice(0, 3)) {
      const lhs = (p) => r.cut.a[0] * p[0] + r.cut.a[1] * p[1]
      expect(lhs(r.x)).toBeLessThan(r.cut.b)
      for (const { p } of integerPoints().pts) expect(lhs(p)).toBeGreaterThanOrEqual(r.cut.b)
    }
    for (const r of cuttingPlanes(knapsackProblem()).rounds.slice(0, -1)) {
      const truth = knapsackProblem()
      expect(r.z).toBeGreaterThanOrEqual(branchAndBound(truth).best.z)
    }
  })
})

describe('branch and cut', () => {
  it('root cuts on the knapsack: bounds 27.57, 27.33, 27, 27 and nodes 23, 5, 3, 1', () => {
    const runs = [0, 1, 2, 3].map((k) => branchAndCut(knapsackProblem(), k))
    expect(runs.map((r) => r.count)).toEqual([23, 5, 3, 1])
    expect(runs.map((r) => Number(r.rootZ.toFixed(2)))).toEqual([27.57, 27.33, 27, 27])
    for (const r of runs) expect(r.best.z).toBe(27)
    expect(branchAndCut(knapsackProblem(), 1, { order: 'best' }).count).toBe(7)
  })
})

describe('the knapsack by dynamic programming', () => {
  it('fills 6 × 15 = 90 cells and picks items 1, 2 and 5 for 27', () => {
    const dp = knapsackDP()
    expect(dp.value).toBe(27)
    expect(dp.chosen).toEqual([0, 1, 4])
    expect(dp.cells).toBe(90)
    expect(dp.chosen.reduce((s, i) => s + KNAPSACK.weights[i], 0)).toBe(14)
    expect(bruteForce(knapsackProblem(), 1).z).toBe(27)
  })

  it('the LP relaxation is the greedy fill: items 1, 2, 3 and 5/7 of item 5, worth 27.57', () => {
    const g = knapsackGreedy()
    expect(g.order).toEqual([0, 1, 2, 4, 3, 5])
    expect(g.x[4]).toBeCloseTo(5 / 7, 12)
    expect(g.z).toBeCloseTo(27.571, 3)
    expect(g.z).toBeCloseTo(toNum(solveLP(knapsackProblem()).z), 12)
  })
})

describe('geometry', () => {
  it('the example polygon has corners (0, 0), (6, 0), (2.25, 3.75), (0, 5)', () => {
    expect(polygon2D(EXAMPLE)).toEqual([[0, 0], [6, 0], [2.25, 3.75], [0, 5]])
    const left = polygon2D(EXAMPLE, boundRows([{ j: 0, op: '<=', k: 2 }]))
    expect(left.length).toBe(4)
    expect(num(-1.5)).toBe('−1.5')
    expect(num(2)).toBe('2')
  })
})
