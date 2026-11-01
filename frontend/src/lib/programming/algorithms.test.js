import { describe, it, expect } from 'vitest'
import {
  cabs, cphase, COUNTS, COUNTS_ORDER, total, probabilities, sortedKeys, byFrequency, countOutcomes, bitLength, worstSteps,
  range, ITEMS, linearSearch, binarySearch, insertionSort, mergeSort, SORT_INPUTS, BELL_STEPS, kron, matVec, H,
  I2, CNOT, bellState,
} from './algorithms.js'

describe('the algorithms module', () => {
  it('mirrors Python on complex numbers and dictionaries', () => {
    expect(cabs(3, 4)).toBe(5)
    expect(Number(cphase(3, 4).toFixed(4))).toBe(0.9273)
    expect(total(COUNTS)).toBe(1024)
    expect(probabilities(COUNTS)['11']).toBe(0.4912109375)
    expect(sortedKeys(COUNTS)).toEqual(['00', '01', '10', '11'])
    expect(byFrequency(COUNTS)).toEqual(['00', '11', '01', '10'])
    expect(byFrequency({ a: 1, b: 2, c: 1 })).toEqual(['b', 'a', 'c'])
    // Python keeps insertion order; a JS object would list '10' and '11' first.
    expect(Object.keys(COUNTS)).not.toEqual(COUNTS_ORDER)
    expect(byFrequency({ '10': 5, '00': 5 }, ['00', '10'])).toEqual(['00', '10'])
    expect(countOutcomes(['00', '11', '01', '00', '11', '10', '00', '11'])).toEqual({ '00': 3, '11': 3, '01': 1, '10': 1 })
  })

  it('counts worst cases the way Python does', () => {
    expect([16, 1024, 1_000_000].map(bitLength)).toEqual([5, 11, 20])
    expect(worstSteps(8).insertion).toBe(28)
    expect(worstSteps(16).merge).toBe(49)
  })

  it('finds an item, and its binary probe count never passes bit_length', () => {
    expect(ITEMS).toHaveLength(34)
    expect(range(8, 0, -1)).toEqual([8, 7, 6, 5, 4, 3, 2, 1])
    for (let t = -1; t <= 100; t += 1) {
      const lin = linearSearch(ITEMS, t)
      const bin = binarySearch(ITEMS, t)
      expect(bin.index).toBe(lin.index)
      expect(bin.probes).toBeLessThanOrEqual(bitLength(ITEMS.length))
    }
  })

  it('sorts every input, and counts never exceed the worst case', () => {
    for (const n of [8, 16]) {
      for (const input of Object.values(SORT_INPUTS[n])) {
        const want = [...input].sort((a, b) => a - b)
        const ins = insertionSort(input)
        const mer = mergeSort(input)
        expect(ins.sorted).toEqual(want)
        expect(mer.sorted).toEqual(want)
        expect(ins.comparisons).toBeLessThanOrEqual(worstSteps(n).insertion)
        expect(mer.comparisons).toBeLessThanOrEqual(worstSteps(n).merge)
      }
    }
  })

  it('builds the Bell state with kron and a matrix product', () => {
    expect(kron([1, 0], [0, 1])).toEqual([0, 1, 0, 0])
    expect(kron(H, I2)).toHaveLength(4)
    const psi = bellState()
    psi.forEach((a, i) => expect(a).toBeCloseTo(BELL_STEPS[2].amps[i], 12))
    const mid = matVec(kron(H, I2), [1, 0, 0, 0])
    mid.forEach((a, i) => expect(a).toBeCloseTo(BELL_STEPS[1].amps[i], 12))
    expect(matVec(CNOT, [0, 0, 1, 0])).toEqual([0, 0, 0, 1])
  })
})
