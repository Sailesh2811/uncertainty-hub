import { describe, it, expect } from 'vitest'
import {
  circuitCounts, circuitFidelity, fidelityApprox, expectedFaults, maxDepth, verdict, mitigationOverhead,
  samplesForSigma, SYCAMORE, LAB_DEVICE, modelLambda, pForLambda, BELOW_2024, projectEps, distanceFromAnchor,
  patchErrorRate, patchQubits, rsaModel, rsaRows, RSA_PUBLISHED, CLAIMS, ROADMAPS,
} from './roadmap.js'

const fix = (v, d) => v.toFixed(d)

describe('the error budget', () => {
  it('counts a brickwork circuit', () => {
    expect(circuitCounts(20, 20)).toEqual({ one: 400, two: 200, meas: 20 })
    expect(circuitCounts(5, 4)).toEqual({ one: 20, two: 8, meas: 5 })
  })

  it('multiplies survival probabilities, close to e to the minus the faults', () => {
    const c = circuitCounts(20, 20)
    expect(fix(expectedFaults(c, LAB_DEVICE), 2)).toBe('1.40')
    expect(fix(circuitFidelity(c, LAB_DEVICE), 3)).toBe('0.246')
    expect(fix(fidelityApprox(c, LAB_DEVICE), 3)).toBe('0.247')
    expect(circuitFidelity({ one: 0, two: 0, meas: 0 }, LAB_DEVICE)).toBe(1)
  })

  it('finds the largest depth above a floor, consistent with the fidelity', () => {
    for (const w of [10, 20, 50]) {
      for (const floor of [0.5, 0.01]) {
        const d = maxDepth(w, LAB_DEVICE, floor)
        expect(circuitFidelity(circuitCounts(w, d), LAB_DEVICE)).toBeGreaterThanOrEqual(floor)
        expect(circuitFidelity(circuitCounts(w, d + 1), LAB_DEVICE)).toBeLessThan(floor)
      }
    }
    expect(maxDepth(1000, LAB_DEVICE, 0.01)).toBe(0)
  })

  it('gives a verdict and the mitigation cost', () => {
    expect([verdict(0.67), verdict(0.25), verdict(0.0009)]).toEqual(['Runs directly', 'Needs mitigation', 'Lost in noise'])
    expect(mitigationOverhead(0.1)).toBeCloseTo(100)
    expect(samplesForSigma(0.002)).toBeCloseTo(6.25e6)
  })

  it('predicts Sycamore\'s fidelity within a factor of two of the measurement', () => {
    const F = circuitFidelity(SYCAMORE.counts, SYCAMORE.errs)
    expect(fix(F * 100, 3)).toBe('0.149')
    expect(SYCAMORE.measured / F).toBeGreaterThan(1)
    expect(SYCAMORE.measured / F).toBeLessThan(2)
  })
})

describe('below threshold', () => {
  it('reads Λ off the surface code heuristic', () => {
    for (const p of [1e-3, 3e-3]) {
      expect(patchErrorRate(p, 5) / patchErrorRate(p, 7)).toBeCloseTo(modelLambda(p))
    }
    expect(modelLambda(1e-3)).toBeCloseTo(10)
    expect(fix(pForLambda(2.14) * 100, 3)).toBe('0.467')
  })

  it('projects from the 2024 anchor', () => {
    expect(projectEps(7)).toBeCloseTo(BELOW_2024.eps)
    expect(fix(projectEps(3) * 100, 3)).toBe('0.655')
    expect(distanceFromAnchor(1e-6)).toBe(27)
    expect(distanceFromAnchor(1e-6, { ...BELOW_2024, lambda: 4 })).toBe(19)
    expect(distanceFromAnchor(1e-6, { ...BELOW_2024, lambda: 1 })).toBeNull()
    expect(patchQubits(27)).toBe(1458)
  })
})

describe('resources', () => {
  it('prices RSA-2048 with the fault tolerance model and quotes the papers', () => {
    const a = rsaModel(1e-3)
    expect([a.distance, a.qubits, a.seconds]).toEqual([27, 9025020, 72900])
    const b = rsaModel(pForLambda(2.14))
    expect([b.distance, Math.round(b.qubits / 1e5) / 10]).toEqual([87, 93.7])
    expect(RSA_PUBLISHED.map((r) => r.qubits)).toEqual([2e7, 1e6])
    expect(rsaRows().map((r) => r.published)).toEqual([false, false, true, true])
  })

  it('dates every claim and every roadmap row, with no dash', () => {
    for (const c of CLAIMS) expect(c.year).toBeGreaterThanOrEqual(2019)
    for (const r of ROADMAPS) expect(r.when).toMatch(/\d{4}/)
    expect(JSON.stringify([CLAIMS, ROADMAPS])).not.toMatch(/[—–]/)
  })
})
