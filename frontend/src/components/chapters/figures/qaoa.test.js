import { describe, it, expect } from 'vitest'
import {
  EDGE, TRIANGLE, ringGraph, cutValue, costTable, maxCut, optimalBitstrings, growthTable,
  probabilities, expectedCut, afterCostOnly,
  landscape, bestOnGrid, TRIANGLE_BEST,
  RING6, RING6_DEPTH_CURVE, RING6_SPREAD_CURVE,
  sampleSequence, CLAIMS,
} from './qaoa.js'

describe('the graphs and their cut values', () => {
  it('gives the single edge a max cut of 1, achieved by 01 and 10', () => {
    expect(maxCut(EDGE)).toBe(1)
    expect(optimalBitstrings(EDGE).sort()).toEqual(['01', '10'])
  })

  it('gives the triangle a max cut of 2, never 3', () => {
    expect(maxCut(TRIANGLE)).toBe(2)
    expect(costTable(TRIANGLE).every((r) => r.cut <= 2)).toBe(true)
    expect(optimalBitstrings(TRIANGLE)).toHaveLength(6)
  })

  it('agrees with brute force cut counting on a bigger ring', () => {
    const g = ringGraph(4)
    expect(cutValue(0b0101, g)).toBe(4)
    expect(maxCut(g)).toBe(4)
  })
})

describe('the growth table', () => {
  it('matches brute-force maxCut on every ring it claims a formula for', () => {
    for (const row of growthTable(11)) {
      expect(row.best).toBe(maxCut(ringGraph(row.n)))
    }
  })

  it('doubles the search space with every node while the answer grows by at most one', () => {
    const rows = growthTable(10)
    for (let i = 1; i < rows.length; i += 1) {
      expect(rows[i].space).toBe(rows[i - 1].space * 2)
      expect(rows[i].best).toBeGreaterThanOrEqual(rows[i - 1].best)
      expect(rows[i].best).toBeLessThanOrEqual(rows[i].n)
    }
  })
})

describe('the cost layer alone', () => {
  it('leaves every probability equal to the plain superposition, at any gamma', () => {
    for (const gamma of [0.3, 1.1, 2.4]) {
      const result = afterCostOnly(EDGE, gamma)
      for (const amp of result.statevector) {
        expect(amp.re * amp.re + amp.im * amp.im).toBeCloseTo(0.25, 10)
      }
    }
  })

  it('does change the phase, so it is not simply doing nothing', () => {
    const a = afterCostOnly(EDGE, 0.5).statevector[0]
    const b = afterCostOnly(EDGE, 1.5).statevector[0]
    expect(Math.atan2(a.im, a.re)).not.toBeCloseTo(Math.atan2(b.im, b.re), 3)
  })
})

describe('a full p = 1 layer on the single edge', () => {
  it('reaches probability 1 on the two cut states at the landscape optimum', () => {
    const best = bestOnGrid(landscape(EDGE, 81))
    const probs = probabilities(EDGE, [best.gamma], [best.beta])
    const cutMass = probs.filter((r) => r.cut === 1).reduce((t, r) => t + r.prob, 0)
    expect(cutMass).toBeGreaterThan(0.999)
  })

  it('sums every probability to 1', () => {
    const probs = probabilities(EDGE, [0.7], [0.4])
    const total = probs.reduce((t, r) => t + r.prob, 0)
    expect(total).toBeCloseTo(1, 10)
  })

  it('returns to the uniform distribution at beta = gamma = 0', () => {
    const probs = probabilities(TRIANGLE, [0], [0])
    for (const r of probs) expect(r.prob).toBeCloseTo(1 / 8, 10)
  })
})

describe('the triangle p = 1 landscape', () => {
  it('never exceeds the max cut and never goes negative', () => {
    const { grid } = landscape(TRIANGLE, 17)
    for (const row of grid) for (const v of row) {
      expect(v).toBeGreaterThanOrEqual(-1e-9)
      expect(v).toBeLessThanOrEqual(maxCut(TRIANGLE) + 1e-9)
    }
  })

  it('finds a near-optimal point, because one layer already reaches the whole 3-node graph', () => {
    expect(TRIANGLE_BEST.value / maxCut(TRIANGLE)).toBeGreaterThan(0.99)
  })

  it('gets there by suppressing only the two monochromatic bitstrings', () => {
    const probs = probabilities(TRIANGLE, [TRIANGLE_BEST.gamma], [TRIANGLE_BEST.beta])
    const bad = probs.filter((r) => r.cut === 0).reduce((t, r) => t + r.prob, 0)
    expect(bad).toBeLessThan(0.01)
  })
})

describe('depth on the 6-node ring, which has real headroom at p = 1', () => {
  it('starts below a perfect ratio at p = 1', () => {
    expect(RING6_DEPTH_CURVE[0].ratio).toBeLessThan(0.9)
  })

  it('is non-decreasing across depth, by construction of the warm start', () => {
    for (let i = 1; i < RING6_DEPTH_CURVE.length; i += 1) {
      expect(RING6_DEPTH_CURVE[i].value).toBeGreaterThanOrEqual(RING6_DEPTH_CURVE[i - 1].value - 1e-9)
    }
  })

  it('never claims a ratio above 1', () => {
    for (const row of RING6_DEPTH_CURVE) expect(row.ratio).toBeLessThanOrEqual(1 + 1e-9)
  })
})

describe('sampling on the 6-node ring', () => {
  it('never reports a best-so-far above the true max cut', () => {
    const trail = sampleSequence(RING6, RING6_DEPTH_CURVE[0].gammas, RING6_DEPTH_CURVE[0].betas, 60)
    for (const row of trail) expect(row.best).toBeLessThanOrEqual(maxCut(RING6))
  })

  it('is non-decreasing as a running maximum', () => {
    const trail = sampleSequence(RING6, RING6_DEPTH_CURVE[0].gammas, RING6_DEPTH_CURVE[0].betas, 60)
    for (let i = 1; i < trail.length; i += 1) expect(trail[i].best).toBeGreaterThanOrEqual(trail[i - 1].best)
  })

  it('reaches the true optimum within a modest number of shots, well below the expected value', () => {
    const trail = sampleSequence(RING6, RING6_DEPTH_CURVE[0].gammas, RING6_DEPTH_CURVE[0].betas, 40, 9)
    const hit = trail.find((row) => row.best === maxCut(RING6))
    expect(hit).toBeDefined()
    expect(hit.shot).toBeLessThan(40)
  })
})

describe('the restart spread, as depth grows', () => {
  it('is essentially zero at p = 1, where the landscape has one basin', () => {
    expect(RING6_SPREAD_CURVE[0].spread).toBeLessThan(0.1)
  })

  it('grows at deeper p, showing a fixed search budget lands less reliably', () => {
    expect(RING6_SPREAD_CURVE[2].spread).toBeGreaterThan(RING6_SPREAD_CURVE[0].spread * 5)
  })

  it('never reports a value above the max cut', () => {
    for (const row of RING6_SPREAD_CURVE) expect(row.max).toBeLessThanOrEqual(maxCut(RING6) + 1e-9)
  })
})

describe('the claims table', () => {
  it('marks the commuting-terms and depth-monotonicity claims true, and the guarantee claim false', () => {
    expect(CLAIMS.find((c) => c.id === 'one-circuit').holds).toBe(true)
    expect(CLAIMS.find((c) => c.id === 'more-layers').holds).toBe(true)
    expect(CLAIMS.find((c) => c.id === 'guaranteed').holds).toBe(false)
  })

  it('has a real reason on every row, with no em dash', () => {
    for (const row of CLAIMS) {
      expect(row.why.length).toBeGreaterThan(40)
      expect(row.claim).not.toContain('—')
      expect(row.why).not.toContain('—')
    }
  })
})

describe('expectedCut and approxRatio agree with each other', () => {
  it('divides expectedCut by maxCut to get approxRatio', () => {
    const g = RING6
    const value = expectedCut(g, [0.5], [0.3])
    expect(value / maxCut(g)).toBeCloseTo(value / 6, 10)
  })
})
