import { describe, expect, it } from 'vitest'
import {
  buildSurfaceCode, buildGraph, syndromeOf, decode, isLogicalFailure, residualOf,
  minimalLogical, codeDistance, logicalErrorRate, thresholdSweep, lambdaOf,
  effectiveRate, DISTANCES, DEVICES, MAX_EXACT_DEFECTS,
} from './surfaceCode.js'

// A seeded generator, so every sampled number below is reproducible.
function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

const overlap = (a, b) => a.filter((q) => b.includes(q)).length
const built = DISTANCES.map((d) => {
  const code = buildSurfaceCode(d)
  return { d, code, graph: buildGraph(code) }
})

describe('the rotated surface code is a real code', () => {
  it('spends d*d data and d*d - 1 ancilla qubits on one logical qubit', () => {
    for (const { d, code } of built) {
      expect(code.nData).toBe(d * d)
      expect(code.stabs.length + code.xStabs.length).toBe(d * d - 1)
      expect(code.nAncilla).toBe(d * d - 1)
      expect(code.stabs.length).toBe(code.xStabs.length)
    }
    expect(built[0].code.stabs.length).toBe(4)
    expect(built[1].code.stabs.length).toBe(12)
    expect(built[2].code.stabs.length).toBe(24)
  })

  it('has commuting stabilizers: every X face meets every Z face evenly', () => {
    for (const { code } of built) {
      for (const z of code.stabs) {
        for (const x of code.xStabs) expect(overlap(z.qubits, x.qubits) % 2).toBe(0)
      }
    }
  })

  it('has logical operators that are logical: X_L is silent and anticommutes with Z_L', () => {
    for (const { code } of built) {
      // X_L lights nothing, so no measurement can tell it happened.
      expect(syndromeOf(code, new Set(code.X_L)).some(Boolean)).toBe(false)
      // Z_L meets every X-stabilizer evenly, which is what makes the parity of
      // (residual ∩ Z_L) a property of the logical qubit rather than of which
      // stabilizers happened to be multiplied in.
      for (const x of code.xStabs) expect(overlap(code.Z_L, x.qubits) % 2).toBe(0)
      // and it meets X_L exactly once, so the two anticommute.
      expect(overlap(code.Z_L, code.X_L) % 2).toBe(1)
    }
  })

  it('opens exactly two Z boundaries, the left and right columns', () => {
    for (const { d, code, graph } of built) {
      const single = []
      for (let q = 0; q < code.nData; q++) {
        expect(graph.stabOf[q].length).toBeLessThanOrEqual(2)
        if (graph.stabOf[q].length === 1) single.push(q)
      }
      expect(single.length).toBe(2 * d)
      for (const q of single) expect([0, d - 1]).toContain(q % d)
      for (const q of single) expect(code.sideOf(q)).toBe(q % d === 0 ? 'L' : 'R')
    }
  })
})

describe('distance is found, not assumed', () => {
  it('is d for every distance we offer', () => {
    for (const d of DISTANCES) expect(codeDistance(d)).toBe(d)
  })

  it('returns a chain that is silent and still flips the logical qubit', () => {
    for (const { d, code, graph } of built) {
      const { distance, qubits } = minimalLogical(code, graph)
      expect(distance).toBe(d)
      expect(qubits.length).toBe(d)
      expect(syndromeOf(code, new Set(qubits)).some(Boolean)).toBe(false)
      expect(isLogicalFailure(code, new Set(qubits), new Set())).toBe(true)
    }
  })

  it('leaves a single error lighting one or two checks, never none', () => {
    for (const { code, graph } of built) {
      for (let q = 0; q < code.nData; q++) {
        const lit = syndromeOf(code, new Set([q])).reduce((a, v) => a + v, 0)
        expect(graph.stabOf[q].length).toBe(lit)
        expect(lit).toBeGreaterThan(0)
      }
    }
  })
})

describe('the decoder', () => {
  it('always leaves a residual with no syndrome', () => {
    const rng = mulberry32(3)
    for (const { code, graph } of built) {
      for (let t = 0; t < 200; t++) {
        const err = new Set()
        for (let q = 0; q < code.nData; q++) if (rng() < 0.1) err.add(q)
        const { correction } = decode(code, graph, syndromeOf(code, err))
        const left = residualOf(err, correction)
        expect(syndromeOf(code, left).some(Boolean)).toBe(false)
      }
    }
  })

  it('corrects every set of (d-1)/2 errors, by exhaustion at d = 3 and d = 5', () => {
    for (const { d, code, graph } of built.slice(0, 2)) {
      const k = (d - 1) / 2
      let tested = 0
      const walk = (start, acc) => {
        if (acc.length === k) {
          tested++
          const err = new Set(acc)
          const { correction } = decode(code, graph, syndromeOf(code, err))
          expect(isLogicalFailure(code, err, correction)).toBe(false)
          return
        }
        for (let q = start; q < code.nData; q++) walk(q + 1, [...acc, q])
      }
      walk(0, [])
      expect(tested).toBe(d === 3 ? 9 : 300)
    }
  })

  it('fails on the smallest possible set: half of a shortest logical chain', () => {
    // (d+1)/2 errors covering half the chain. The decoder completes it the
    // short way, and the short way is the other half.
    for (const { d, code, graph } of built) {
      const half = minimalLogical(code, graph).qubits.slice(0, (d + 1) / 2)
      const err = new Set(half)
      const { correction } = decode(code, graph, syndromeOf(code, err))
      expect(correction.size).toBe(d - (d + 1) / 2)
      expect(residualOf(err, correction).size).toBe(d)
      expect(isLogicalFailure(code, err, correction)).toBe(true)
    }
  })

  it('says nothing at all when the whole logical operator is applied', () => {
    // Nothing lights, so the decoder does nothing, and the qubit is flipped.
    for (const { code, graph } of built) {
      const err = new Set(minimalLogical(code, graph).qubits)
      const res = decode(code, graph, syndromeOf(code, err))
      expect(res.defects.length).toBe(0)
      expect(res.correction.size).toBe(0)
      expect(isLogicalFailure(code, err, res.correction)).toBe(true)
    }
  })

  it('sends a boundary match out of the side it really leaves by', () => {
    // A single error on the top left corner (qubit 0) lights one check, and
    // the correction is that qubit, reached across the left boundary.
    const { code, graph } = built[0]
    const res = decode(code, graph, syndromeOf(code, new Set([0])))
    expect(res.matches.length).toBe(1)
    expect(res.matches[0].b).toBe(null)
    expect(res.matches[0].side).toBe('L')
    expect([...res.correction]).toEqual([0])
    // and the mirror qubit on the right column leaves by the right.
    const right = decode(code, graph, syndromeOf(code, new Set([code.d - 1])))
    expect(right.matches[0].side).toBe('R')
  })

  it('is exact while the defects are few and says so when it is not', () => {
    const { code, graph } = built[0]
    expect(decode(code, graph, syndromeOf(code, new Set([0]))).exact).toBe(true)
    // Forced onto the greedy path, it must still return a legal correction:
    // the residual has no syndrome, it is just not guaranteed lightest.
    const many = new Set([0, 4, 5, 8])
    const res = decode(code, graph, syndromeOf(code, many), { maxExact: 0 })
    expect(res.exact).toBe(false)
    expect(syndromeOf(code, residualOf(many, res.correction)).some(Boolean)).toBe(false)
  })
})

describe('the threshold', () => {
  it('suppresses errors harder with distance below threshold', () => {
    const rates = DISTANCES.map((d) => logicalErrorRate(d, 0.03, 4000, mulberry32(11)).rate)
    expect(rates[0]).toBeGreaterThan(rates[1])
    expect(rates[1]).toBeGreaterThan(rates[2])
    expect(lambdaOf(rates[0], rates[1])).toBeGreaterThan(1.5)
  })

  it('turns distance into a liability above threshold', () => {
    const rates = DISTANCES.map((d) => logicalErrorRate(d, 0.18, 3000, mulberry32(5)).rate)
    expect(rates[2]).toBeGreaterThan(rates[0])
  })

  it('crosses between 7% and 13%, near the known 10% for this noise model', () => {
    const sweep = thresholdSweep(DISTANCES, [0.04, 0.06, 0.08, 0.1, 0.12, 0.14], 2500, mulberry32(7))
    expect(sweep.crossing).toBeGreaterThan(0.07)
    expect(sweep.crossing).toBeLessThan(0.13)
  })

  it('never needs the greedy fallback in the range the lab sweeps', () => {
    for (const d of DISTANCES) {
      expect(logicalErrorRate(d, 0.1, 1500, mulberry32(d)).approx).toBe(0)
    }
    expect(MAX_EXACT_DEFECTS).toBeGreaterThan(10)
  })
})

describe('mapping a device onto one rate', () => {
  it('turns four two-qubit gates and a readout into the rate the decoder sees', () => {
    // 1 - (1 - 2/3 * 0.003)^4 = 0.0079761, then 0.008 of the rest on top.
    expect(effectiveRate({ eps2: 0.003, readout: 0.008 })).toBeCloseTo(0.0159122, 6)
    expect(effectiveRate({ eps2: 0, readout: 0 })).toBe(0)
  })

  it('puts the modern devices below threshold and the noisy one above', () => {
    const by = Object.fromEntries(DEVICES.map((d) => [d.id, effectiveRate(d)]))
    expect(by.ideal).toBeLessThan(0.01)
    expect(by.willow).toBeLessThan(0.05)
    expect(by.sycamore).toBeLessThan(0.05)
    expect(by.noisy).toBeGreaterThan(0.1)
  })
})
