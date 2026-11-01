import { describe, it, expect } from 'vitest'
import {
  entropy, h2, kraftSum, averageLength, isPrefixFree, huffman, SOURCES, lnChoose, choose, typicalSet, binomial,
  bscCapacity, becCapacity, bscMutualInfo, becMutualInfo, pForCapacity, repetitionError, checkedBy, hammingEncode,
  hammingSyndrome, hammingDecode, hammingBlockError, hammingBitError, bitsOf, strOf, CODES, simulateCodes,
} from './coding.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('entropy and source codes', () => {
  it('computes entropies in bits', () => {
    close(entropy([0.5, 0.5]), 1)
    close(entropy([0.5, 0.25, 0.125, 0.125]), 1.75)
    close(entropy([1, 0]), 0)
    expect(h2(0.1)).toBeCloseTo(0.4690, 4)
    close(h2(0.3), h2(0.7))
  })

  it('checks the prefix property and the Kraft sum', () => {
    expect(isPrefixFree(['0', '10', '110', '111'])).toBe(true)
    expect(isPrefixFree(['0', '1', '01', '10'])).toBe(false)
    close(kraftSum([1, 2, 3, 3]), 1)
    close(kraftSum([1, 1, 2]), 1.25)
    close(averageLength([0.5, 0.25, 0.125, 0.125], [1, 2, 3, 3]), 1.75)
  })

  it('builds Huffman codes that are prefix free, fill the tree and sit within a bit of H', () => {
    for (const s of Object.values(SOURCES)) {
      const c = huffman(s.p)
      expect(isPrefixFree(c.words)).toBe(true)
      close(kraftSum(c.lengths), 1)
      const L = averageLength(s.p, c.lengths)
      expect(L).toBeGreaterThanOrEqual(entropy(s.p) - 1e-12)
      expect(L).toBeLessThan(entropy(s.p) + 1)
    }
    expect(huffman(SOURCES.skewed.p).words).toEqual(['1', '01', '000', '001'])
    expect(huffman(SOURCES.dyadic.p).words).toEqual(['0', '10', '110', '111'])
  })

  it('beats every other assignment of lengths for the skewed source', () => {
    // Brute force: every length vector up to 4 bits that satisfies Kraft.
    let best = Infinity
    const p = SOURCES.skewed.p
    for (let a = 1; a <= 4; a += 1) for (let b = 1; b <= 4; b += 1) for (let c = 1; c <= 4; c += 1) for (let d = 1; d <= 4; d += 1) {
      if (kraftSum([a, b, c, d]) <= 1) best = Math.min(best, averageLength(p, [a, b, c, d]))
    }
    close(best, averageLength(p, huffman(p).lengths))
  })
})

describe('typical sequences', () => {
  it('counts binomials exactly enough', () => {
    expect(choose(5, 2)).toBe(10)
    expect(choose(10, 5)).toBe(252)
    close(lnChoose(100, 0), 0)
    let s = 0
    for (let k = 0; k <= 50; k += 1) s += binomial(50, k, 0.3)
    close(s, 1)
  })

  it('finds the typical set and its probability growing with n', () => {
    const a = typicalSet(100, 0.1, 0.05)
    const b = typicalSet(1000, 0.1, 0.05)
    expect(b.prob).toBeGreaterThan(a.prob)
    expect(b.log2Count).toBeLessThanOrEqual(1000 * (h2(0.1) + 0.05))
    expect(b.log2Count).toBeGreaterThan(0)
  })
})

describe('channels', () => {
  it('has the capacities of the BSC and the BEC', () => {
    close(bscCapacity(0), 1)
    close(bscCapacity(0.5), 0)
    close(bscCapacity(1), 1)
    close(becCapacity(0.2), 0.8)
  })

  it('peaks the BSC mutual information at a uniform input', () => {
    const p = 0.1
    let best = 0
    for (let q = 0; q <= 1.0001; q += 0.01) best = Math.max(best, bscMutualInfo(q, p).I)
    close(best, bscCapacity(p), 6)
    close(becMutualInfo(0.5, 0.1), 0.9)
  })

  it('inverts the capacity for a rate', () => {
    close(bscCapacity(pForCapacity(4 / 7)), 4 / 7, 9)
  })
})

describe('repetition and Hamming codes', () => {
  it('gives the majority vote error', () => {
    close(repetitionError(1, 0.1), 0.1)
    close(repetitionError(3, 0.1), 3 * 0.01 * 0.9 + 0.001)
  })

  it('places the checks so a syndrome is a position', () => {
    expect(checkedBy(1)).toEqual([1, 3, 5, 7])
    expect(checkedBy(2)).toEqual([2, 3, 6, 7])
    expect(checkedBy(4)).toEqual([4, 5, 6, 7])
    for (let d = 0; d < 16; d += 1) {
      const data = [0, 1, 2, 3].map((i) => (d >> i) & 1)
      const w = hammingEncode(data)
      expect(hammingSyndrome(w)).toBe(0)
      for (let j = 1; j <= 7; j += 1) {
        const r = [...w]
        r[j - 1] ^= 1
        expect(hammingSyndrome(r)).toBe(j)
        expect(hammingDecode(r).data).toEqual(data)
      }
    }
  })

  it('agrees on the block and bit error rates', () => {
    close(hammingBlockError(0), 0)
    close(hammingBitError(0), 0)
    // Every decoded data error needs at least two channel flips.
    expect(hammingBitError(0.01)).toBeLessThan(hammingBlockError(0.01))
    expect(hammingBitError(0.01)).toBeGreaterThan(0)
  })

  it('round-trips bit strings', () => {
    expect(strOf(bitsOf('0110011'))).toBe('0110011')
  })
})

describe('simulation', () => {
  it('is seeded, and approaches the exact errors with many bits', () => {
    expect(simulateCodes(0.1, 1000, 3)).toEqual(simulateCodes(0.1, 1000, 3))
    const s = simulateCodes(0.05, 100000, 2)
    for (const k of Object.keys(CODES)) {
      const exact = CODES[k].ber(0.05)
      expect(Math.abs(s[k].ber - exact)).toBeLessThan(4 * Math.sqrt(exact / s[k].bits) + 1e-3)
    }
    expect(s.hamming.uses).toBe((100000 / 4) * 7)
  })
})
