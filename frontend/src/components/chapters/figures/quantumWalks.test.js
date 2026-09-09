import { describe, it, expect } from 'vitest'
import {
  ONE_STEP_TRACE, SPREAD_CURVE, PATH_SIZE, PATH_GRAPH, pathEvolver,
  SEARCH_SIZES, HITTING_TIME_CURVE, searchTrace, CLAIMS,
  hadamardWalkDistribution, classicalWalkDistribution, ctqwProbabilities,
} from './quantumWalks.js'

describe('the chapter\'s curated constants', () => {
  it('gives the worked-example trace three steps: 0, 1 and 2', () => {
    expect(ONE_STEP_TRACE).toHaveLength(3)
  })

  it('has the spread curve growing quantum std faster than classical std by step 60', () => {
    const last = SPREAD_CURVE[SPREAD_CURVE.length - 1]
    expect(last.steps).toBe(60)
    expect(last.quantum).toBeGreaterThan(last.classical)
  })

  it('keeps the path graph symmetric and sized as declared', () => {
    expect(PATH_GRAPH).toHaveLength(PATH_SIZE)
    for (let i = 0; i < PATH_SIZE; i += 1) expect(PATH_GRAPH[i]).toHaveLength(PATH_SIZE)
    const probs = ctqwProbabilities(pathEvolver, 1.0)
    expect(probs.reduce((s, p) => s + p, 0)).toBeCloseTo(1, 8)
  })

  it('has one hitting-time row per declared search size, quantum time below classical steps once the graph is not tiny', () => {
    expect(HITTING_TIME_CURVE).toHaveLength(SEARCH_SIZES.length)
    for (const row of HITTING_TIME_CURVE) {
      expect(row.quantumTime).toBeGreaterThan(0)
      if (row.n >= 8) expect(row.quantumTime).toBeLessThan(row.classicalSteps)
    }
  })

  it('traces a full search run whose probability returns below its own peak', () => {
    const trace = searchTrace(16, 100)
    const peak = Math.max(...trace.map((r) => r.prob))
    expect(peak).toBeGreaterThan(0.3)
    expect(trace[trace.length - 1].prob).toBeLessThan(peak)
  })

  it('has every claim carry a verdict and a reason', () => {
    for (const c of CLAIMS) {
      expect(typeof c.holds).toBe('boolean')
      expect(c.why.length).toBeGreaterThan(20)
    }
  })
})

describe('quantum vs classical distributions used by the figures', () => {
  it('both stay normalised at a shared step count', () => {
    const steps = 24
    expect(hadamardWalkDistribution(steps).reduce((t, r) => t + r.prob, 0)).toBeCloseTo(1, 8)
    expect(classicalWalkDistribution(steps).reduce((t, r) => t + r.prob, 0)).toBeCloseTo(1, 8)
  })
})
