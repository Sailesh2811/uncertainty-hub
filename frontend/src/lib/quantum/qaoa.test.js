import { describe, expect, it } from 'vitest'
import {
  cutTable, maxCut, expectedCut, p1Formula, landscape, optimiseDepths, interpolateAngles,
  routingCost, singleQubitCount, circuitFidelity, noisyExpectedCut, sampleShots, qaoaProbs,
} from './qaoa.js'

// A small seeded generator so the sampled tests are reproducible.
function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

const RING5 = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4]]
const TRIANGLE = [[0, 1], [1, 2], [0, 2]]
const K4 = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]
const BOWTIE = [[0, 1], [0, 2], [1, 2], [2, 3], [2, 4], [3, 4]]
const PRISM = [[0, 1], [1, 2], [0, 2], [3, 4], [4, 5], [3, 5], [0, 3], [1, 4], [2, 5]]

describe('Max-Cut by brute force', () => {
  it('finds 4 on the 5-ring, reached by 10 assignments', () => {
    expect(maxCut(5, RING5)).toMatchObject({ best: 4, count: 10 })
  })
  it('knows a few other graphs', () => {
    expect(maxCut(3, TRIANGLE)).toMatchObject({ best: 2, count: 6 })
    expect(maxCut(4, K4)).toMatchObject({ best: 4, count: 6 })
    expect(maxCut(6, PRISM).best).toBe(7)
  })
  it('reads bit k as node k', () => {
    // x = 0b01010: nodes 1 and 3 in group 1. Edge (0,4) is 0 vs 0, not cut.
    expect(cutTable(5, RING5)[0b01010]).toBe(4)
  })
})

describe('QAOA simulation', () => {
  it('matches Qiskit (rzz(2γ), rx(2β)) on the 5-ring', () => {
    // Values printed by Qiskit's Statevector for the same circuits.
    expect(expectedCut(5, RING5, [0.8], [0.5])).toBeCloseTo(2.5663493230148133, 10)
    expect(expectedCut(5, RING5, [0.79], [0.39])).toBeCloseTo(2.5230065427721446, 10)
    expect(expectedCut(5, RING5, [3 * Math.PI / 8], [Math.PI / 8])).toBeCloseTo(3.75, 10)
  })

  it('gives random guessing, |E|/2, at zero angles', () => {
    expect(expectedCut(5, RING5, [0], [0])).toBeCloseTo(2.5, 12)
  })
})

describe('the p = 1 formula', () => {
  it('agrees with the simulation on graphs with and without triangles', () => {
    const graphs = [[5, RING5], [3, TRIANGLE], [4, K4], [5, BOWTIE], [6, PRISM]]
    for (const [n, edges] of graphs) {
      for (const [g, b] of [[0.3, 1.1], [0.8, 0.5], [2.2, 0.25], [1.4, 1.3]]) {
        expect(p1Formula(n, edges, g, b)).toBeCloseTo(expectedCut(n, edges, [g], [b]), 10)
      }
    }
  })

  it('is 1/2 - 1/4 sin4β sin4γ per edge on a ring, so at most 3/4', () => {
    const g = 0.37; const b = 0.91
    expect(p1Formula(5, RING5, g, b)).toBeCloseTo(5 * (0.5 - 0.25 * Math.sin(4 * b) * Math.sin(4 * g)), 12)
    // The grid peak is polished on the formula, so it lands on the proven optimum.
    const { best } = landscape(5, RING5)
    expect(best.value).toBeCloseTo(3.75, 6)
    expect(best.value).toBeLessThanOrEqual(3.75 + 1e-12)
    expect(Math.sin(4 * best.beta) * Math.sin(4 * best.gamma)).toBeCloseTo(-1, 5)
  })

  it('has the symmetry (γ, β) -> (π - γ, π/2 - β) and period π in γ', () => {
    for (const [n, edges] of [[5, BOWTIE], [6, PRISM]]) {
      const v = p1Formula(n, edges, 0.6, 0.35)
      expect(p1Formula(n, edges, Math.PI - 0.6, Math.PI / 2 - 0.35)).toBeCloseTo(v, 12)
      expect(p1Formula(n, edges, 0.6 + Math.PI, 0.35)).toBeCloseTo(v, 12)
    }
  })
})

describe('optimising depth', () => {
  it('reaches the p = 1 optimum and never gets worse with depth', () => {
    const res = optimiseDepths(5, RING5, 3, { rng: mulberry32(1) })
    expect(res[0].value).toBeCloseTo(3.75, 4)
    expect(res[1].value).toBeGreaterThanOrEqual(res[0].value - 1e-6)
    expect(res[2].value).toBeGreaterThanOrEqual(res[1].value - 1e-6)
    expect(res[2].value).toBeGreaterThan(3.9)
  })

  it('interpolates p angles into p + 1', () => {
    expect(interpolateAngles([1])).toEqual([1, 1])
    const out = interpolateAngles([0.2, 0.6])
    expect(out).toHaveLength(3)
    expect(out[0]).toBeCloseTo(0.2, 12)
    expect(out[1]).toBeCloseTo(0.4, 12)
    expect(out[2]).toBeCloseTo(0.6, 12)
  })
})

describe('hardware model', () => {
  it('counts two CNOTs per rzz, and SWAPs on a line', () => {
    expect(routingCost(5, RING5, 1, 'all')).toMatchObject({ rzz: 5, swaps: 0, cx: 10 })
    expect(routingCost(5, RING5, 1, 'ring')).toMatchObject({ swaps: 0, cx: 10 })
    // (0,4) on a line 0-1-2-3-4: three SWAPs bring them together.
    expect(routingCost(5, RING5, 1, 'line')).toMatchObject({ swaps: 3, cx: 19 })
    expect(routingCost(5, RING5, 3, 'all').cx).toBe(30)
    // The gates of a layer commute, so the order the edges are listed in must not matter.
    const sorted = [[0, 1], [0, 4], [1, 2], [2, 3], [3, 4]]
    expect(routingCost(5, sorted, 1, 'line').cx).toBe(19)
    expect(singleQubitCount(5, RING5, 2)).toBe(5 + 2 * 10)
  })

  it('shrinks the advantage over random guessing by F (1 - 2r)^2', () => {
    const F = circuitFidelity(10, 0, 0.01)
    expect(F).toBeCloseTo(0.99 ** 10, 12)
    expect(noisyExpectedCut(3.75, 5, F, 0)).toBeCloseTo(2.5 + F * 1.25, 12)
    expect(noisyExpectedCut(3.75, 5, F, 0.02)).toBeCloseTo(2.5 + F * 0.96 ** 2 * 1.25, 12)
    expect(noisyExpectedCut(3.75, 5, 0, 0)).toBe(2.5)
  })

  it('samples the ideal distribution, and random guessing when F = 0', () => {
    const cuts = cutTable(5, RING5)
    const probs = qaoaProbs(5, RING5, [3 * Math.PI / 8], [Math.PI / 8], cuts)
    const base = { n: 5, cuts, shots: 20000, maxCutValue: 4, nEdges: 5 }
    const ideal = sampleShots({ ...base, probs }, mulberry32(2))
    expect(Math.abs(ideal.mean - 3.75)).toBeLessThan(4 * ideal.stderr)
    const random = sampleShots({ ...base, probs, fidelity: 0 }, mulberry32(3))
    expect(Math.abs(random.mean - 2.5)).toBeLessThan(4 * random.stderr)
    expect(Math.abs(random.hitRate - 10 / 32)).toBeLessThan(0.015)
  })
})
