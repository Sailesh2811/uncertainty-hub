import { describe, it, expect } from 'vitest'
import {
  log2, normalise, surprise, entropy, binaryEntropy, SOURCES, huffmanTree, huffmanCodes, huffmanLengths,
  averageQuestions, marginals, jointEntropy, conditionalEntropy, conditionalEntropyYX, mutualInformation,
  infoSummary, noisyCopy, productTable, JOINTS, relativeEntropy, crossEntropy, mutualAsRelative,
  qubitOutcomeEntropy, compose, processingChain, letterCounts, textEntropy, TEXTS,
} from './shannon.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

// A small seeded generator, so the random checks are the same every run.
function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

describe('surprise and entropy', () => {
  it('surprise is −log₂ p and adds for independent outcomes', () => {
    close(surprise(0.5), 1)
    close(surprise(1 / 8), 3)
    close(surprise(1), 0)
    expect(surprise(0)).toBe(Infinity)
    close(surprise(0.3 * 0.6), surprise(0.3) + surprise(0.6))
  })

  it('entropy is 0 for a certain outcome and log₂ n for a uniform one', () => {
    close(entropy([1, 0, 0]), 0)
    for (const n of [2, 3, 4, 6, 8]) close(entropy(Array(n).fill(1 / n)), log2(n))
    close(entropy(SOURCES.dyadic.p), 1.75)
  })

  it('never exceeds log₂ n for random distributions', () => {
    const r = rng(7)
    for (let k = 0; k < 200; k += 1) {
      const p = normalise([r(), r(), r(), r(), r()])
      const h = entropy(p)
      expect(h).toBeGreaterThanOrEqual(0)
      expect(h).toBeLessThanOrEqual(log2(5) + 1e-12)
    }
  })

  it('h(p) is symmetric and peaks at ½', () => {
    close(binaryEntropy(0.5), 1)
    close(binaryEntropy(0.1), binaryEntropy(0.9))
    expect(binaryEntropy(0.1)).toBeCloseTo(0.469, 3)
    close(binaryEntropy(0), 0)
  })
})

describe('the question tree', () => {
  it('codes are prefix free, and their lengths meet H ≤ L < H + 1', () => {
    const r = rng(11)
    const sources = [...Object.values(SOURCES).map((s) => s.p)]
    for (let k = 0; k < 100; k += 1) sources.push(normalise(Array.from({ length: 2 + (k % 6) }, () => r())))
    for (const p of sources) {
      const codes = huffmanCodes(p).filter((c) => c != null)
      for (const a of codes) for (const b of codes) if (a !== b) expect(b.startsWith(a)).toBe(false)
      const h = entropy(p)
      const L = averageQuestions(p)
      expect(L).toBeGreaterThanOrEqual(h - 1e-12)
      expect(L).toBeLessThan(h + 1)
    }
  })

  it('matches H exactly for powers of ½', () => {
    expect(huffmanCodes(SOURCES.dyadic.p)).toEqual(['1', '01', '001', '000'])
    close(averageQuestions(SOURCES.dyadic.p), 1.75)
    expect(huffmanLengths(SOURCES.skewed.p)).toEqual([1, 3, 3, 2])
    close(averageQuestions(SOURCES.skewed.p), 1.5)
    close(averageQuestions(Array(6).fill(1 / 6)), 16 / 6)
  })

  it('a certain source needs no questions', () => {
    expect(huffmanTree(SOURCES.certain.p).symbol).toBe(0)
    expect(huffmanLengths(SOURCES.certain.p)).toEqual([0, 0, 0, 0])
  })
})

describe('two variables', () => {
  it('the chain rule and the identities for I', () => {
    const r = rng(3)
    for (let k = 0; k < 100; k += 1) {
      const f = normalise([r(), r(), r(), r(), r(), r()])
      const t = [f.slice(0, 3), f.slice(3)]
      const { x, y } = marginals(t)
      close(jointEntropy(t), entropy(y) + conditionalEntropy(t))
      close(jointEntropy(t), entropy(x) + conditionalEntropyYX(t))
      const I = mutualInformation(t)
      expect(I).toBeGreaterThanOrEqual(-1e-12)
      expect(I).toBeLessThanOrEqual(Math.min(entropy(x), entropy(y)) + 1e-12)
      close(I, mutualAsRelative(t))
    }
  })

  it('independent tables share nothing; a noisy copy keeps 1 − h(ε)', () => {
    close(mutualInformation(productTable([0.3, 0.7], [0.6, 0.4])), 0)
    for (const e of [0, 0.05, 0.1, 0.25, 0.5]) close(mutualInformation(noisyCopy(e)), 1 - binaryEntropy(e))
    const w = infoSummary(JOINTS.weather.table)
    expect(w.hxy).toBeCloseTo(1.722, 3)
    expect(w.hxGivenY).toBeCloseTo(binaryEntropy(0.2), 9)
    expect(w.mutual).toBeCloseTo(0.278, 3)
  })
})

describe('relative entropy', () => {
  it('is never negative, is 0 for equal distributions, and can be infinite', () => {
    const r = rng(5)
    for (let k = 0; k < 100; k += 1) {
      const p = normalise([r(), r(), r()])
      const q = normalise([r(), r(), r()])
      expect(relativeEntropy(p, q)).toBeGreaterThanOrEqual(-1e-12)
      close(relativeEntropy(p, p), 0)
    }
    expect(relativeEntropy([0.5, 0.5], [1, 0])).toBe(Infinity)
  })

  it('is not symmetric, and is the wrong tree’s extra cost', () => {
    expect(relativeEntropy([0.5, 0.5], [0.9, 0.1])).toBeCloseTo(0.737, 3)
    expect(relativeEntropy([0.9, 0.1], [0.5, 0.5])).toBeCloseTo(0.531, 3)
    close(relativeEntropy(SOURCES.dyadic.p, SOURCES.fair.p), 0.25)
    close(crossEntropy(SOURCES.dyadic.p, SOURCES.fair.p), 2)
  })
})

describe('qubit outcomes, data processing and text', () => {
  it('a measured qubit has a binary entropy', () => {
    close(qubitOutcomeEntropy(0), 0)
    close(qubitOutcomeEntropy(Math.PI / 2), 1)
    expect(qubitOutcomeEntropy(Math.PI / 3)).toBeCloseTo(0.811, 3)
  })

  it('processing never adds information', () => {
    close(compose(0.1, 0.1), 0.18)
    for (const e1 of [0, 0.1, 0.3, 0.5]) {
      for (const e2 of [0, 0.1, 0.3, 0.5]) {
        const { ixy, ixz } = processingChain(e1, e2)
        expect(ixz).toBeLessThanOrEqual(ixy + 1e-12)
      }
    }
    const c = processingChain(0.1, 0.1)
    expect(c.ixy).toBeCloseTo(0.531, 3)
    expect(c.ixz).toBeCloseTo(0.320, 3)
  })

  it('counts letters and their entropy', () => {
    expect(letterCounts('Ab, a!')).toEqual({ a: 2, b: 1 })
    const e = textEntropy(TEXTS.english.text)
    expect(e.letters).toBe(207)
    expect(e.distinct).toBe(21)
    expect(e.entropy).toBeCloseTo(4.01, 2)
    close(textEntropy(TEXTS.alternating.text).entropy, 1)
    close(textEntropy(TEXTS.vowels.text).entropy, log2(5))
    expect(textEntropy('').letters).toBe(0)
    close(textEntropy('aaaa').entropy, 0)
  })
})
