/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Shor's algorithm.
 *
 * This chapter makes three kinds of claim, and they fail in three different
 * ways, so they are checked separately.
 *
 * The first is quantum, and it is the one a figure can fake most easily. "The
 * transform turns a spacing into peaks" renders identically whether the peaks
 * are computed or typed in. So the assertions here run the real two register
 * state and check the two properties the chapter's whole argument rests on:
 * before the transform the counting register is exactly uniform, and after it
 * the probability sits on the multiples of 2^n over r. If the simulation were
 * quietly replaced by a formula, the flatness check would still pass and the
 * peak check would be the one that noticed.
 *
 * The second is classical, and it is the half most accounts drop. The
 * reduction from factoring to order finding is checked on every base of every
 * number the chapter offers, including the two ways it fails, and the claim
 * that at least half of all bases work is checked rather than repeated.
 *
 * The third is the honest accounting. The per shot success rate has to be
 * strictly below one, because a chapter that quietly made the algorithm
 * deterministic would look better and teach something false. It also has to
 * match a sampled batch, since the figure shows both and their agreement is
 * the reason to show both.
 *
 * After that, the ordinary chapter invariants: every page renders, figures are
 * numbered across the whole chapter rather than per page, and the plain-voice
 * rule holds in the DOM and in the lesson JSON.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ShorsChapter from './ShorsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  CLAIMS, KEY_SIZES, TARGETS, atLeastOnce, baseCensus, claimById, convergents,
  coprimes, costRow, distribution, expectedPeaks, factorsFromOrder, gcd, modpow,
  multiplicativeOrder, orbit, periodFromOutcome, preTransform, reductionChain,
  shorCost, sieveOperations, successProbability, textbookCounting, trialTally,
  workBits,
} from './figures/shor.js'

// The chapter names other lessons with <LessonLink>, which needs a router.
const render = (ui) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>)

window.matchMedia = window.matchMedia || ((q) => ({
  matches: false,
  media: q,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
}))

globalThis.IntersectionObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return [] }
}

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'shors_algorithm.json',
)

/* A seeded generator, so a sampled batch is reproducible. */
function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}

describe('ShorsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('shors_algorithm')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<ShorsChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor('shors_algorithm')
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<ShorsChapter page={i} />)
      const nums = screen.queryAllByText(/Fig\. \d+/).map((el) => Number(el.textContent.match(/\d+/)[0]))
      // The practice page holds the lab and the check, not figures.
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(10)
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain('shors_algorithm')
    const declared = chapterPagesFor('shors_algorithm').flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(10)
  })

  it('keeps em dashes out of the lesson content too', () => {
    expect(readFileSync(contentPath(), 'utf8')).not.toContain('—')
  })

  it('drops the JSON theory the chapter replaces, and keeps what it does not', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    expect(json.theory).toBeUndefined()
    expect(json.algorithm_structure).toBeUndefined()
    expect(json.circuit_examples).toBeUndefined()
    expect(json.complexity).toBeUndefined()
    expect(json.simulation).toBeTruthy()
    expect(json.simulation.type).toBe('shor_lab')
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThan(0)
  })

  it('does not let a quiz explanation say the quantum computer factors the number', () => {
    // "It factors the number" and "it tries every exponent at once" are the two
    // summaries that make the algorithm impossible to understand, and a quiz
    // explanation is the worst place to leave either standing. The quiz has to
    // carry the corrections the chapter is built on: the period, the
    // interference, and the classical finish.
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    const text = json.quiz.map((q) => `${q.question} ${q.explanation}`).join(' ')
    expect(text).toMatch(/period/i)
    expect(text).toMatch(/uniform|equally likely|cancel/i)
    expect(text).toMatch(/continued fraction/i)
    expect(text).toMatch(/gcd|greatest common divisor/i)
    expect(text).toMatch(/Toffoli|modular exponentiation/i)
  })
})

describe('the quantum half does what the chapter says it does', () => {
  it('leaves the counting register exactly uniform before the transform', () => {
    // The chapter's part 04 turns on this being exact rather than nearly
    // exact. If it were only nearly flat, "measuring here is a coin flip"
    // would be an approximation and the argument would be weaker than stated.
    for (const N of TARGETS) {
      for (const a of coprimes(N).slice(0, 3)) {
        const probs = preTransform(N, a, 6)
        for (const p of probs) expect(p).toBeCloseTo(1 / 64, 12)
      }
    }
  })

  it('puts the probability on multiples of 2^n over r after the transform', () => {
    for (const [N, a, n] of [[15, 7, 8], [15, 2, 7], [21, 2, 9], [35, 3, 9]]) {
      const r = multiplicativeOrder(a, N)
      const probs = distribution(N, a, n)
      const peaks = expectedPeaks(n, r)
      const onPeaks = peaks.reduce((sum, k) => sum + probs[k], 0)
      // The peaks carry nearly everything. They carry it exactly when r
      // divides the register size, and almost all of it otherwise.
      expect(onPeaks).toBeGreaterThan(2 ** n % r === 0 ? 0.999 : 0.7)
      expect(probs.reduce((sum, p) => sum + p, 0)).toBeCloseTo(1, 9)
    }
  })

  it('is exact when the period divides the register, and spread when it does not', () => {
    // N = 15 with a = 7 has order 4, which divides 256. Every peak is a spike
    // of exactly one quarter and everything else is zero.
    const probs = distribution(15, 7, 8)
    for (const k of [0, 64, 128, 192]) expect(probs[k]).toBeCloseTo(0.25, 9)
    expect(probs[1]).toBeCloseTo(0, 9)

    // N = 21 with a = 2 has order 6, which does not divide 512, so the peaks
    // leak into their neighbours.
    const messy = distribution(21, 2, 9)
    expect(messy[85]).toBeGreaterThan(0.1)
    expect(messy[84]).toBeGreaterThan(0)
    expect(messy[84]).toBeLessThan(messy[85])
  })

  it('does not depend on which residue the work register returned', () => {
    // Part 05's central claim. Two bases with the same order give the same
    // peak positions, because the offset of the comb only moves phases.
    const first = distribution(21, 2, 9)
    const second = distribution(21, 11, 9)
    expect(multiplicativeOrder(2, 21)).toBe(multiplicativeOrder(11, 21))
    const peaks = expectedPeaks(9, 6)
    for (const k of peaks) expect(first[k]).toBeCloseTo(second[k], 9)
  })

  it('keeps the register normalised for every number the chapter offers', () => {
    for (const N of TARGETS) {
      const probs = distribution(N, coprimes(N)[0], 7)
      expect(probs.reduce((sum, p) => sum + p, 0)).toBeCloseTo(1, 9)
    }
  })
})

describe('the classical half is arithmetic, and it fails in two ways', () => {
  it('runs the reduction correctly for every base of every target', () => {
    for (const N of TARGETS) {
      for (const a of coprimes(N)) {
        const { factors } = reductionChain(N, a)
        if (factors) {
          expect(factors[0] * factors[1]).toBe(N)
          expect(factors[0]).toBeGreaterThan(1)
          expect(factors[1]).toBeLessThan(N)
        }
      }
    }
  })

  it('names the two failures rather than returning nothing', () => {
    // Odd order: 4 has order 3 modulo 21.
    expect(multiplicativeOrder(4, 21)).toBe(3)
    expect(factorsFromOrder(21, 4, 3).reason).toBe('odd-order')

    // a^(r/2) is minus one: 14 has order 2 modulo 15, and 14 is 15 minus 1.
    expect(multiplicativeOrder(14, 15)).toBe(2)
    expect(factorsFromOrder(15, 14, 2).reason).toBe('minus-one')
    expect(factorsFromOrder(15, 14, 2).factors).toBeNull()
  })

  it('finds a factor by luck when the base is not coprime, and says so', () => {
    const chain = reductionChain(15, 6)
    expect(chain.reason).toBe('lucky-gcd')
    expect(chain.factors).toEqual([3, 5])
    expect(chain.rows).toHaveLength(1)
  })

  it('gives at least half the bases a working reduction', () => {
    // The theorem the chapter quotes, checked rather than repeated.
    for (const N of TARGETS) {
      expect(baseCensus(N).share).toBeGreaterThanOrEqual(0.5)
    }
  })

  it('agrees with the sequence about what the period is', () => {
    // Two separate routes to r: walking the orbit, and the order function. A
    // figure uses the first and the reduction uses the second.
    for (const N of TARGETS) {
      for (const a of coprimes(N)) {
        const r = multiplicativeOrder(a, N)
        const values = orbit(a, N, r + 1)
        expect(values[0]).toBe(1)
        expect(values[r]).toBe(1)
        expect(values.slice(1, r)).not.toContain(1)
      }
    }
  })

  it('keeps gcd and modular exponentiation honest', () => {
    expect(gcd(48, 18)).toBe(6)
    expect(gcd(17, 5)).toBe(1)
    expect(modpow(7, 4, 15)).toBe(1)
    expect(modpow(2, 10, 21)).toBe(1024 % 21)
    expect(modpow(5, 0, 21)).toBe(1)
  })
})

describe('the read out is continued fractions, and it is checked exactly', () => {
  it('expands a fraction into convergents that improve', () => {
    const rows = convergents(85, 512)
    expect(rows.map((row) => row.q)).toContain(6)
    const last = rows[rows.length - 1]
    expect(last.p / last.q).toBeCloseTo(85 / 512, 12)
  })

  it('recovers the period from an outcome on a peak', () => {
    expect(periodFromOutcome(85, 9, 2, 21).r).toBe(6)
    expect(periodFromOutcome(64, 8, 7, 15).r).toBe(4)
  })

  it('returns nothing for the outcome that carries nothing', () => {
    // k = 0 is a legal measurement with real probability, and the chapter
    // makes a point of it. A recovery routine that "found" a period here would
    // really be brute forcing the order.
    expect(periodFromOutcome(0, 9, 2, 21).r).toBeNull()
    expect(distribution(21, 2, 9)[0]).toBeGreaterThan(0.1)
  })

  it('asks for a register about twice the length of the number', () => {
    expect(textbookCounting(15)).toBeGreaterThanOrEqual(8)
    expect(2 ** textbookCounting(21)).toBeGreaterThanOrEqual(21 ** 2)
    expect(2 ** textbookCounting(35)).toBeGreaterThanOrEqual(35 ** 2)
    expect(workBits(15)).toBe(4)
    expect(workBits(35)).toBe(6)
  })
})

describe('the honest accounting of how often a run works', () => {
  it('keeps the per shot success rate strictly below one', () => {
    // The most damaging possible edit to this chapter would be one that made
    // the algorithm look deterministic. Part 08 exists because it is not.
    for (const [N, a, n] of [[15, 7, 8], [21, 2, 9], [35, 3, 9]]) {
      const rate = successProbability(N, a, n)
      expect(rate.period).toBeGreaterThan(0.1)
      expect(rate.period).toBeLessThan(1)
    }
  })

  it('reports zero success for a base whose order cannot factor N', () => {
    // 5 modulo 21 has order 6, and 5 cubed is 20, which is minus one. No
    // number of shots factors 21 with this base.
    const rate = successProbability(21, 5, 9)
    expect(rate.order).toBe(6)
    expect(rate.usable).toBe(false)
    expect(rate.factor).toBe(0)
    expect(rate.period).toBeGreaterThan(0)
  })

  it('matches a sampled batch to the exact rate', () => {
    const exact = successProbability(21, 2, 9)
    const batch = trialTally(21, 2, 9, 400, seeded(12345))
    expect(batch.tally.ok / 400).toBeCloseTo(exact.factor, 1)
    const total = Object.values(batch.tally).reduce((sum, v) => sum + v, 0)
    expect(total).toBe(400)
  })

  it('makes repetition cheap', () => {
    expect(atLeastOnce(0.33, 1)).toBeCloseTo(0.33, 6)
    expect(atLeastOnce(0.33, 10)).toBeGreaterThan(0.98)
    expect(atLeastOnce(0, 100)).toBe(0)
  })
})

describe('the cost table, and the claims it supports', () => {
  it('grows as the cube on the quantum side and faster than any power classically', () => {
    const small = costRow(1024)
    const big = costRow(2048)
    expect(big.toffoli / small.toffoli).toBeGreaterThan(7)
    expect(big.toffoli / small.toffoli).toBeLessThan(9)
    // The sieve gains far more than a constant factor from the same doubling.
    expect(big.classicalOps / small.classicalOps).toBeGreaterThan(1e6)
  })

  it('lands on the widely quoted estimate for 2048 bit RSA', () => {
    const row = costRow(2048)
    expect(row.logicalQubits).toBeGreaterThan(5000)
    expect(row.logicalQubits).toBeLessThan(8000)
    expect(row.toffoli).toBeGreaterThan(1e9)
    expect(row.physicalQubits).toBeGreaterThan(1e7)
    expect(row.hours).toBeGreaterThan(1)
    expect(row.hours).toBeLessThan(24)
  })

  it('moves when the assumptions move, which is the point of the sliders', () => {
    const cheap = costRow(2048, { physicalPerLogical: 300, toffoliPerSecond: 1e6 })
    const dear = costRow(2048, { physicalPerLogical: 10000, toffoliPerSecond: 1e4 })
    expect(dear.physicalQubits / cheap.physicalQubits).toBeCloseTo(10000 / 300, 6)
    expect(dear.hours / cheap.hours).toBeCloseTo(100, 6)
  })

  it('keeps every key size monotone in both costs', () => {
    for (let i = 1; i < KEY_SIZES.length; i += 1) {
      expect(sieveOperations(KEY_SIZES[i])).toBeGreaterThan(sieveOperations(KEY_SIZES[i - 1]))
      expect(shorCost(KEY_SIZES[i]).toffoli).toBeGreaterThan(shorCost(KEY_SIZES[i - 1]).toffoli)
    }
  })

  it('marks the factoring and parallelism claims as false', () => {
    expect(claimById('factors').holds).toBe(false)
    expect(claimById('parallel').holds).toBe(false)
    expect(claimById('once').holds).toBe(false)
    expect(claimById('today').holds).toBe(false)
    expect(claimById('rsa').holds).toBe(true)
    for (const claim of CLAIMS) expect(claim.why.length).toBeGreaterThan(60)
  })
})
