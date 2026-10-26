/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Post-Quantum Cryptography.
 *
 * Every page renders without an em or en dash, figures run 1..7 across the
 * chapter, the cover and the exit panel sit where they belong, the JSON keeps
 * what a research lesson needs (open questions, no quiz), and every number the
 * worked examples quote is recomputed from lib/crypto/lwe.js.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PostQuantumCryptographyChapter from './PostQuantumCryptographyChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  DH_TOY, diffieHellman, discreteLogBrute, multiplicativeOrder, mosca, groverLog2, groverYears,
  LWE_WORKED, publicB, solveMod, dot, encryptWith, decrypt, accumulatedNoise, failureRate,
  worstCaseNoise, handshakeBytes, mod,
} from '../../lib/crypto/lwe.js'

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

const LESSON = 'post_quantum_cryptography'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'research', `${LESSON}.json`,
)

describe('PostQuantumCryptographyChapter', () => {
  it('renders every page without an em or en dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<PostQuantumCryptographyChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<PostQuantumCryptographyChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      // Page 0 (parts 01 and 02) has Fig. 1; the recap page has Fig. 7.
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(7)
  })

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<PostQuantumCryptographyChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<PostQuantumCryptographyChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(8)
  })

  it('leaves the JSON with what a research lesson needs and no quiz', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('research')
    expect(json.simulation.type).toBe('pqc_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.summary.content.length).toBeGreaterThan(200)
    expect(json.open_questions.length).toBeGreaterThanOrEqual(4)
    for (const q of json.open_questions) {
      expect(q.question.length).toBeGreaterThan(20)
      expect(q.importance.length).toBeGreaterThan(80)
    }
    for (const key of ['theory', 'quiz', 'core_principles', 'overview', 'workflow']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: p = 23, g = 5, a = 6, b = 15 gives A = 8, B = 19, secret 2, found in 7 tries', () => {
    expect(diffieHellman(DH_TOY)).toEqual({ A: 8, B: 19, sharedAlice: 2, sharedBob: 2 })
    expect(mod(5 ** 2, 23)).toBe(2)
    expect(discreteLogBrute(5, 8, 23).steps).toBe(7)
    expect(mod(6 * 15, 22)).toBe(2) // 5^90 = 5^2 mod 23, since the period is 22
  })

  it('part 02: the row of Fig. 1 repeats every 22 steps; 20 million to under a million is over a factor of 20', () => {
    expect(multiplicativeOrder(5, 23)).toBe(22)
    expect(20e6 / 1e6).toBeGreaterThanOrEqual(20)
  })

  it('part 03: x = 10, y = 5, z = 12 is late by 3 years', () => {
    expect(mosca({ x: 10, y: 5, z: 12 })).toEqual({ total: 15, margin: -3, late: true })
  })

  it('part 04: 2^63.65 iterations, 2^53.65 per machine of 2^20, 448 years, 459,000 alone', () => {
    expect(groverLog2(128).toFixed(2)).toBe('63.65')
    expect(Math.log2(Math.PI / 4).toFixed(2)).toBe('-0.35')
    expect(groverLog2(128, 2 ** 20).toFixed(2)).toBe('53.65')
    expect(Math.round(groverYears(128, 2 ** 20, 1e-6))).toBe(448)
    expect(Math.round(groverYears(128, 1, 1e-6) / 1000)).toBe(459)
  })

  it('part 05: elimination, the noisy (94, 13), the decryption by hand and the failure counts', () => {
    const { q, s, A, e, rows, bit } = LWE_WORKED
    expect(publicB(A, s, null, q).slice(0, 2)).toEqual([22, 57])
    expect(solveMod(A.slice(0, 2), [22, 57], q)).toEqual([4, 9])
    const b = publicB(A, s, e, q)
    expect(b).toEqual([23, 56, 28, 37])
    expect(solveMod(A.slice(0, 2), b.slice(0, 2), q)).toEqual([94, 13])
    expect(dot(A[2], [94, 13], q)).toBe(36)
    expect(4 * 10 + 9 * 20 + 2).toBe(222)
    expect(mod(222, q)).toBe(28)
    const ct = encryptWith({ A, b, q }, bit, rows)
    expect(ct).toEqual({ rows: [0, 2], u: [11, 22], v: 2 })
    expect(23 + 28 + 48).toBe(99)
    expect(11 * 4 + 22 * 9).toBe(242)
    expect(dot(ct.u, s, q)).toBe(48)
    expect(decrypt(s, ct, q)).toEqual({ d: 51, c: -46, bit: 1 })
    expect(accumulatedNoise(e, rows)).toBe(3)
    expect(97 ** 4).toBeLessThan(89e6)
    expect(worstCaseNoise(8, 2)).toBe(16)
    const f = (w, qq = 97) => failureRate({ n: 4, m: 8, q: qq, w }).failures
    expect([f(6), f(8), f(12), f(24), f(12, 193)]).toEqual([0, 13, 102, 388, 0])
  })

  it('part 06 and 07: 64, 2,272 and 2,336 bytes, a ratio of 35.5', () => {
    expect(handshakeBytes('x25519')).toBe(64)
    expect(handshakeBytes('mlkem768')).toBe(2272)
    expect(handshakeBytes('mlkem768') / 64).toBe(35.5)
    expect(handshakeBytes('hybrid')).toBe(2336)
  })
})
