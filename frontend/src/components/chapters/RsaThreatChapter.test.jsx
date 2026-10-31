/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at RSA and the Quantum Threat.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins the numbers the prose, the
 * worked examples, the recap and the quiz quote, on the same lib/pqc/rsa.js
 * the figures and the lab draw from (lib/pqc/rsa.test.js pins the rest).
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import RsaThreatChapter from './RsaThreatChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  keygen, encrypt, decrypt, sign, verify, malleate, modInverse, modPow, trialDivision, pollardRho, log2Work, yearsFor,
  shorClassical, successFraction, squareMultiplyCount, totient, multiplicativeOrder, fermatPasses, millerRabinPasses,
  groverBits, gcd, ESTIMATES, TEXTBOOK,
} from '../../lib/pqc/rsa.js'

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

const LESSON = 'rsa_and_the_quantum_threat'
const KEY = keygen(TEXTBOOK.p, TEXTBOOK.q, TEXTBOOK.e)

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<RsaThreatChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('RsaThreatChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<RsaThreatChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  }, 60000)

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<RsaThreatChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice && i < pages.length - 2) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  }, 60000)

  it('puts the cover on the first page, and the exit panel on the practice page, pointing on to the overview', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<RsaThreatChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<RsaThreatChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/post_quantum_cryptography"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Every key in it is a toy and not secure')
    expect(last.container.textContent).toContain('Rivest, A. Shamir and L. Adleman')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(9)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/RsaThreatChapter\.jsx/)
    expect(json.simulation.type).toBe('rsa_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('quotes the numbers the module computes', () => {
    const text = allText()
    // Part 01.
    expect(trialDivision(3233)).toEqual({ factor: 53, divisions: 27 })
    expect(trialDivision(10403).divisions).toBe(51)
    expect(trialDivision(1000036000099).divisions).toBe(500002)
    expect(pollardRho(1000036000099).steps).toBe(478)
    expect(text).toContain('Total: 27 divisions')
    // Part 02.
    expect(modInverse(17, 3120)).toBe(2753n)
    expect(text).toContain('d = 2753. Check: 17 × 2753 = 46,801 = 15 × 3120 + 1')
    expect([multiplicativeOrder(7, 15), totient(15), totient(21), multiplicativeOrder(2, 21)]).toEqual([4, 8, 12, 6])
    // Part 03.
    expect([KEY.N, KEY.phi, KEY.d]).toEqual([3233n, 3120n, 2753n])
    expect(encrypt(65, KEY)).toBe(2790n)
    expect(decrypt(2790n, KEY)).toBe(65n)
    expect(squareMultiplyCount(17)).toMatchObject({ squarings: 4, multiplies: 1 })
    expect(squareMultiplyCount(2753)).toMatchObject({ squarings: 11, multiplies: 4 })
    expect(squareMultiplyCount(65537)).toMatchObject({ squarings: 16, multiplies: 1 })
    expect(keygen(61, 53, 3).ok).toBe(false)
    expect(text).toContain('c = 65¹⁷ mod 3233 = 2790')
    // Part 04.
    expect(sign(65, KEY)).toBe(588n)
    expect(verify(588, 65, KEY)).toBe(true)
    expect(malleate(2790n, 2, KEY)).toBe(3017n)
    expect(decrypt(3017n, KEY)).toBe(130n)
    expect([encrypt(0, KEY), encrypt(1, KEY)]).toEqual([0n, 1n])
    expect(text).toContain('s = 588, and it verifies')
    // Part 05.
    expect([fermatPasses(341, 2), millerRabinPasses(341, 2), fermatPasses(561, 2), millerRabinPasses(561, 2)]).toEqual([true, false, true, false])
    expect(modPow(2, 85, 341)).toBe(32n)
    expect(text).toContain('one odd number in 355 is prime')
    // Part 06.
    const w = (b) => log2Work(b)
    expect(w(2048).gnfs.toFixed(1)).toBe('116.9')
    expect(yearsFor(w(2048).gnfs).toExponential(1)).toBe('4.9e+15')
    expect(w(2048).shor.toFixed(1)).toBe('31.3')
    expect([w(512).gnfs.toFixed(1), w(1024).gnfs.toFixed(1), w(512).shor.toFixed(1), w(1024).shor.toFixed(1)]).toEqual(['63.9', '86.8', '25.3', '28.3'])
    expect(text).toContain('2 to the 22.8, about 7.5 million')
    expect(text).toContain('about 2 to the 116.9 operations, 4.9 × 10¹⁵ years')
    // Part 07.
    expect(shorClassical(21, 2)).toMatchObject({ r: 6, factors: [3, 7] })
    expect(shorClassical(21, 4).reason).toBe('odd-order')
    expect(shorClassical(21, 5)).toMatchObject({ half: 20, reason: 'minus-one' })
    expect(successFraction(21)).toMatchObject({ good: 6, total: 11 })
    expect(shorClassical(3233, 2)).toMatchObject({ r: 780, half: 3232, reason: 'minus-one' })
    expect(shorClassical(3233, 3)).toMatchObject({ r: 260, half: 794, factors: [53, 61] })
    expect([gcd(793, 3233), gcd(795, 3233)]).toEqual([61, 53])
    expect(successFraction(3233)).toMatchObject({ good: 1950, total: 3119 })
    expect(text).toContain('1950 give the factors this way')
    // Part 08 and the recap.
    expect(ESTIMATES[0]).toMatchObject({ qubits: 20e6, time: 'about 8 hours' })
    expect(ESTIMATES[1]).toMatchObject({ qubits: 1e6, time: 'under a week' })
    expect(text).toContain('about 20 million noisy qubits running for about 8 hours')
    expect(text).toContain('under a million noisy qubits running for under a week')
    expect(groverBits(256)).toBe(128)
    expect(shorClassical(21, 8)).toMatchObject({ r: 2, factors: [3, 7] })
  }, 60000)

  it('keys the quiz to the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[0].answer).toBe(String(KEY.d))
    expect(quiz[3].answer).toBe(shorClassical(21, 2).factors.join(' and '))
    expect(millerRabinPasses(341, 2)).toBe(false)
    expect(Math.round(2 ** (log2Work(2048).shor - log2Work(1024).shor))).toBe(8)
    expect(quiz[5].answer).toBe('About 8 times')
  })
})
