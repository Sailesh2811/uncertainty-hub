import { describe, expect, it } from 'vitest'
import { combTeeth, expectedPeaks, periodicProbabilities, periodicQft } from './qftPeriodic.js'

describe('the QFT lab periodic input', () => {
  it('builds the comb the chapter writes down', () => {
    expect(combTeeth(8, 2, 0)).toEqual([0, 2, 4, 6])
    expect(combTeeth(8, 2, 1)).toEqual([1, 3, 5, 7])
    expect(combTeeth(16, 3, 2)).toEqual([2, 5, 8, 11, 14])
  })

  it('puts all the probability on multiples of N / r when r divides N', () => {
    for (const [n, r] of [[3, 2], [3, 4], [4, 4], [4, 8]]) {
      const probs = periodicProbabilities(n, r, 0)
      const peaks = expectedPeaks(2 ** n, r)
      const onPeaks = peaks.reduce((sum, k) => sum + probs[k], 0)
      expect(onPeaks).toBeCloseTo(1, 9)
      for (const k of peaks) expect(probs[k]).toBeCloseTo(1 / r, 9)
    }
  })

  it('matches the worked example in part 08, sign and all', () => {
    // (|0> + |2> + |4> + |6>)/2 goes to (|0> + |4>)/root 2, and the shifted
    // comb to (|0> - |4>)/root 2.
    const plain = periodicQft(3, 2, 0)
    const shifted = periodicQft(3, 2, 1)
    expect(plain[0].re).toBeCloseTo(Math.SQRT1_2, 9)
    expect(plain[4].re).toBeCloseTo(Math.SQRT1_2, 9)
    expect(shifted[0].re).toBeCloseTo(Math.SQRT1_2, 9)
    expect(shifted[4].re).toBeCloseTo(-Math.SQRT1_2, 9)
  })

  it('moves no peak when the offset moves', () => {
    const a = periodicProbabilities(4, 4, 0)
    for (let offset = 1; offset < 4; offset += 1) {
      const b = periodicProbabilities(4, 4, offset)
      b.forEach((p, k) => expect(p).toBeCloseTo(a[k], 9))
    }
  })

  it('smears the peaks when r does not divide N, and still sums to one', () => {
    const probs = periodicProbabilities(4, 3, 0)
    expect(expectedPeaks(16, 3)).toBeNull()
    expect(probs.reduce((s, p) => s + p, 0)).toBeCloseTo(1, 9)
    // The tallest outcome after 0 sits near 16 / 3.
    const best = probs.slice(1, 8).indexOf(Math.max(...probs.slice(1, 8))) + 1
    expect(best).toBe(5)
  })
})
