/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at the fourth intermediate chapter.
 *
 * The assertion that earns its keep here is the one tying the two ways this
 * chapter computes things together. Most figures run the real circuit on
 * lib/quantum/simulator.js; two of them cannot, because part 08 needs a
 * function that is neither constant nor balanced and no small gate sequence
 * expresses one. Those compute the same distribution from the truth table
 * instead, as a Walsh-Hadamard transform.
 *
 * If those two routes ever disagree, one of them is wrong and the chapter is
 * teaching a false result on half its pages while looking consistent. So they
 * are checked against each other on every oracle that has both, at every input
 * size the figures offer.
 *
 * Everything else pinned here is a number the chapter quotes at the reader:
 * the classical worst case and its plus one, the exactness of the two verdicts
 * (not "close to 1" but 1), the register naming the bits f depends on, the
 * randomized query count that makes part 09 honest, and the fact that a broken
 * promise lands strictly between the two.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as renderBare, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DeutschJozsaChapter from './DeutschJozsaChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { circuitOf, run, bitOf } from './figures/registerMath.js'
import {
  ORACLES, oraclesFor, oracleById, stepsFor, outcome, allZeroProb, classify,
  onesCount, signPattern, classicalWorst, randomizedError, randomizedQueries,
} from './figures/deutsch.js'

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
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'deutsch_jozsa.json',
)

const SIZES = [1, 2, 3, 4]

/** The input register marginal from a real run of the full circuit. */
function engineMarginal(oracle, n) {
  const size = 2 ** n
  const result = run(circuitOf(n + 1, stepsFor(oracle, n)))
  return Array.from({ length: size }, (_, y) => {
    let total = 0
    for (const bit of [0, 1]) {
      const amp = result.statevector[y + bit * size]
      total += amp.re * amp.re + amp.im * amp.im
    }
    return total
  })
}

// Chapters name other lessons with <LessonLink>, which is a router Link.
const render = (ui, options) => renderBare(ui, { wrapper: MemoryRouter, ...options })

describe('DeutschJozsaChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('deutsch_jozsa')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<DeutschJozsaChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('puts figures on every page, numbered from the declared order', () => {
    // Figure numbers run across the whole chapter, so page 5 must still show
    // high numbers rather than restarting at 1.
    const seen = []
    const pages = chapterPagesFor('deutsch_jozsa')
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<DeutschJozsaChapter page={i} />)
      const nums = screen.queryAllByText(/Fig\. \d+/).map((el) => Number(el.textContent.match(/\d+/)[0]))
      // The practice page holds the lab and the check, not figures.
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(11)
  })

  it('numbers its figures', () => {
    render(<DeutschJozsaChapter page={0} />)
    expect(screen.getAllByText(/Fig\. \d/).length).toBeGreaterThan(0)
  })

  it('keeps em dashes out of the lesson content too', () => {
    expect(readFileSync(contentPath(), 'utf8')).not.toContain('—')
  })

  it('drops the JSON theory the chapter replaces, and keeps what it does not', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    expect(json.theory).toBeUndefined()
    expect(json.simulation).toBeTruthy()
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThan(0)
  })

  it('has a page for every part the chapter renders', () => {
    const declared = chapterPagesFor('deutsch_jozsa').flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(10)
  })
})

describe('the truth table route agrees with the engine', () => {
  // The assertion this file exists for. Two independent implementations of the
  // same algorithm, checked against each other everywhere both are defined.
  it('gives the same register distribution for every oracle that has a circuit', () => {
    for (const n of SIZES) {
      for (const oracle of oraclesFor(n)) {
        if (!oracle.steps) continue
        const fromEngine = engineMarginal(oracle, n)
        const fromTable = outcome(oracle, n).map((d) => d.prob)
        expect(fromEngine).toHaveLength(fromTable.length)
        fromEngine.forEach((p, i) => expect(p).toBeCloseTo(fromTable[i], 9))
      }
    }
  })

  it('writes the signs the truth table asks for, mid circuit', () => {
    // Part 05's figure reads signs off the engine. This is that read, checked
    // against signPattern, which is what the prose describes.
    for (const n of SIZES) {
      for (const oracle of oraclesFor(n)) {
        if (!oracle.steps) continue
        const inputs = Array.from({ length: n }, (_, q) => q)
        const mid = run(circuitOf(n + 1, [
          ['X', n], ...inputs.map((q) => ['H', q]), ['H', n], ...oracle.steps(n),
        ]))
        const want = signPattern(oracle, n)
        for (let x = 0; x < 2 ** n; x += 1) {
          const sign = mid.statevector[x].re < 0 ? -1 : 1
          expect(sign).toBe(want[x])
        }
      }
    }
  })
})

describe('the verdict is exact, which is part 06', () => {
  it('gives all zeros with probability exactly 1 for a constant oracle', () => {
    for (const n of SIZES) {
      for (const oracle of oraclesFor(n)) {
        if (classify(oracle, n) !== 'constant') continue
        expect(allZeroProb(oracle, n)).toBeCloseTo(1, 12)
      }
    }
  })

  it('gives all zeros with probability exactly 0 for a balanced oracle', () => {
    for (const n of SIZES) {
      for (const oracle of oraclesFor(n)) {
        if (classify(oracle, n) !== 'balanced') continue
        expect(allZeroProb(oracle, n)).toBeCloseTo(0, 12)
      }
    }
  })

  it('cannot tell constant 0 from constant 1, because the difference is a global phase', () => {
    for (const n of SIZES) {
      const a = outcome(oracleById('constant_0'), n).map((d) => d.prob)
      const b = outcome(oracleById('constant_1'), n).map((d) => d.prob)
      expect(a).toEqual(b)
      // The amplitudes do differ, by a sign. That is the whole point.
      expect(outcome(oracleById('constant_0'), n)[0].amp)
        .toBeCloseTo(-outcome(oracleById('constant_1'), n)[0].amp, 12)
    }
  })
})

describe('the register names the bits f depends on, which is part 07', () => {
  const CASES = [
    { id: 'balanced_first', bits: [0] },
    { id: 'balanced_second', bits: [1] },
  ]

  it.each(CASES)('reads back the mask for $id', ({ id, bits }) => {
    for (const n of SIZES) {
      const oracle = oracleById(id)
      if ((oracle.minInputs ?? 1) > n) continue
      const probs = engineMarginal(oracle, n)
      const best = probs.indexOf(Math.max(...probs))
      expect(probs[best]).toBeCloseTo(1, 9)
      for (let q = 0; q < n; q += 1) {
        expect(bitOf(best, q)).toBe(bits.includes(q) ? 1 : 0)
      }
    }
  })

  it('reads back every bit for the parity oracle', () => {
    for (const n of SIZES) {
      const probs = engineMarginal(oracleById('balanced_parity'), n)
      const best = probs.indexOf(Math.max(...probs))
      expect(probs[best]).toBeCloseTo(1, 9)
      expect(best).toBe(2 ** n - 1)
    }
  })
})

describe('breaking the promise, which is part 08', () => {
  it('lands the all zeros probability strictly between 0 and 1', () => {
    // Neither certain nor impossible, which is exactly why the verdict stops
    // meaning anything: two runs of the same circuit can disagree.
    for (const n of [2, 3, 4]) {
      for (const oracle of oraclesFor(n)) {
        if (!oracle.illegal) continue
        const p = allZeroProb(oracle, n)
        expect(p).toBeGreaterThan(1e-9)
        expect(p).toBeLessThan(1 - 1e-9)
      }
    }
  })

  it('matches the number the chapter quotes for 3 ones out of 8', () => {
    // The self check in part 08. Five plus signs and three minus gives 2/8.
    const oracle = { f: (x) => (x < 3 ? 1 : 0) }
    expect(onesCount(oracle, 3)).toBe(3)
    expect(outcome(oracle, 3)[0].amp).toBeCloseTo(0.25, 12)
    expect(allZeroProb(oracle, 3)).toBeCloseTo(0.0625, 12)
  })

  it('classifies every declared oracle the way its kind field claims', () => {
    for (const oracle of ORACLES) {
      const n = Math.max(oracle.minInputs ?? 1, 3)
      expect(classify(oracle, n)).toBe(oracle.kind)
    }
  })
})

describe('the classical costs, which are parts 02 and 09', () => {
  it('is one more than half the table in the worst case', () => {
    expect(classicalWorst(1)).toBe(2)
    expect(classicalWorst(3)).toBe(5)
    expect(classicalWorst(4)).toBe(9)
    expect(classicalWorst(10)).toBe(513)
    for (const n of [1, 2, 5, 12]) {
      expect(classicalWorst(n)).toBe(2 ** n / 2 + 1)
    }
  })

  it('needs about thirty randomized queries for one in a billion, at any n', () => {
    // Part 09's argument is that this number does not grow with n, and the
    // honest form of that is a ceiling rather than a constant: it settles at
    // 31 from n = 10 up, and is lower below that only because a small table
    // runs out of inputs to be fooled by. Either way it never climbs, while
    // the exact classical cost over the same range multiplies by 65536.
    const counts = [8, 12, 16, 24, 30].map((n) => randomizedQueries(1e-9, n))
    expect(Math.max(...counts)).toBe(31)
    expect(counts.slice(1)).toEqual([31, 31, 31, 31])
    expect(classicalWorst(24) / classicalWorst(8)).toBeGreaterThan(60000)
  })

  it('matches the two other error rates part 09 quotes', () => {
    // "ten queries is about one in five hundred" and "twenty is about one in
    // five hundred thousand". Both appear in the prose as round numbers, so
    // both are checked against the exact hypergeometric expression.
    expect(randomizedError(10, 24)).toBeLessThan(1 / 500)
    expect(randomizedError(10, 24)).toBeGreaterThan(1 / 520)
    expect(randomizedError(20, 24)).toBeLessThan(1 / 500000)
  })

  it('halves the randomized error with each extra query', () => {
    for (const k of [4, 8, 12]) {
      const here = randomizedError(k, 20)
      const next = randomizedError(k + 1, 20)
      expect(next / here).toBeCloseTo(0.5, 2)
    }
  })

  it('is certain after checking one more than half, which is where the +1 comes from', () => {
    // Checking exactly half can still be wrong; one more cannot.
    for (const n of [2, 3, 4]) {
      expect(randomizedError(2 ** (n - 1), n)).toBeGreaterThan(0)
      expect(randomizedError(2 ** (n - 1) + 1, n)).toBe(0)
    }
  })
})
