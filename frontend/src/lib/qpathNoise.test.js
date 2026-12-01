import { describe, expect, it } from 'vitest'
import { FRONT, NORTH, probAlong } from './qpathBloch'
import { basisN, probsN, uniformN } from './qpathMany'
import {
  copyFromLights,
  fidelityB,
  flipWire,
  lengthOf,
  majorityErrorRate,
  oddOneOut,
  parityLights,
  sampleWithReadout,
  shrink,
  smear,
  smearOne,
  unsmearOne,
} from './qpathNoise'

describe('Q-Path noise maths', () => {
  it('shrinks the sideways part with T2 and relaxes the height with T1', () => {
    const p = shrink(FRONT, 2, 10, 2)
    expect(p[0]).toBeCloseTo(Math.exp(-1))
    expect(p[2]).toBeCloseTo(1 - Math.exp(-0.2))
    expect(lengthOf(p)).toBeLessThan(1)
    expect(shrink(FRONT, 0, 10, 2)).toEqual([1, 0, 0])
    const late = shrink([0, 0, -1], 100, 1, 1)
    expect(late[2]).toBeCloseTo(1)
    expect(probAlong(shrink(FRONT, 2, 10, 2), FRONT)).toBeCloseTo((1 + Math.exp(-1)) / 2)
    expect(fidelityB(FRONT, FRONT)).toBe(1)
    expect(fidelityB(shrink(FRONT, 2, 1e9, 2), FRONT)).toBeCloseTo((1 + Math.exp(-1)) / 2)
    expect(probAlong(shrink(FRONT, 1, 1e9, 1e9), NORTH)).toBeCloseTo(0.5)
  })

  it('smears and unsmears readout', () => {
    expect(smearOne(0.5, 0.05, 0.1)).toBeCloseTo(0.475)
    expect(unsmearOne(smearOne(0.3, 0.05, 0.1), 0.05, 0.1)).toBeCloseTo(0.3)
    const bell = [Math.SQRT1_2, 0, 0, Math.SQRT1_2]
    const read = smear(probsN(bell), 0.05, 0.05)
    expect(read.reduce((a, b) => a + b, 0)).toBeCloseTo(1)
    expect(read[1]).toBeCloseTo(0.05 * 0.95)
    expect(read[2]).toBeCloseTo(0.05 * 0.95)
    expect(smear(probsN(basisN(1, '0')), 0.05, 0.1)).toEqual([0.95, 0.05])
    const counts = sampleWithReadout(basisN(1, '0'), 2000, 0.05, 0.1)
    expect(counts['1']).toBeGreaterThan(50)
    expect(counts['1']).toBeLessThan(160)
    expect(sampleWithReadout(uniformN(2), 10, 0, 0)['00'] + 0).toBeGreaterThanOrEqual(0)
  })

  it('counts the three-copy vote and its lights', () => {
    expect(majorityErrorRate(0.1)).toBeCloseTo(0.028)
    expect(flipWire([0, 0, 0], 1)).toEqual([1, 1, 1])
    expect(flipWire([0, 1, 0], 0)).toEqual([0, 1, 0])
    expect(oddOneOut([0, 1, 0])).toBe(1)
    expect(oddOneOut([1, 1, 0])).toBe(2)
    expect(oddOneOut([1, 1, 1])).toBeNull()
    expect(parityLights([1, 0, 0])).toEqual([1, 0])
    expect(parityLights([0, 1, 0])).toEqual([1, 1])
    expect(parityLights([0, 0, 1])).toEqual([0, 1])
    expect(parityLights([1, 1, 1])).toEqual([0, 0])
    expect(copyFromLights([1, 0])).toBe(0)
    expect(copyFromLights([1, 1])).toBe(1)
    expect(copyFromLights([0, 1])).toBe(2)
    expect(copyFromLights([0, 0])).toBeNull()
  })
})
