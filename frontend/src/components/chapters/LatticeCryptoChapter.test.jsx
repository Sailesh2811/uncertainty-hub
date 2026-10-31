/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Lattice-Based Cryptography.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, captions, the recap and the quiz quote, on the same
 * lib/pqc/lattice.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import LatticeCryptoChapter from './LatticeCryptoChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  GOOD_BASIS, BAD_BASIS, UNIMODULAR, det2, norm, orthogonality, coordinates, gaussReduce, shortestByEnum,
  babai, closestByEnum, TARGET, TARGET_MISS, lambda1, decodeSweep, DECODE_POINT, lll, LLL_EXAMPLE,
  lllGuarantee, lllTypical, sieveLog2, polyMul, matVec, ringMatrix, RING_WORKED, kemFlow, KEM_TOY,
  kemTrials, kemNoiseVariance, kemFailureEstimate, toyHash, leakExperiment, LEAK_SECRET, acceptance,
  SIG_TOY, MLKEM, MLDSA,
} from '../../lib/pqc/lattice.js'
import { LWE_TOY } from '../../lib/crypto/lwe.js'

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

const LESSON = 'lattice_cryptography'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const f2 = (v) => v.toFixed(2)
const deg = (B) => (Math.asin(orthogonality(B)) * 180) / Math.PI

describe('LatticeCryptoChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<LatticeCryptoChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  }, 30000)

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<LatticeCryptoChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  }, 30000)

  it('puts the cover first and the exit, pointing on to code and hash cryptography, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<LatticeCryptoChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<LatticeCryptoChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/code_and_hash_cryptography"]')).not.toBeNull()
    expect(last.container.querySelector('a[href="/lesson/post_quantum_cryptography"]')).not.toBeNull()
    expect(last.container.textContent).toContain('not secure')
    expect(last.container.textContent).toContain('Further reading')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(8)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('advance')
    expect(json.chapter).toMatch(/LatticeCryptoChapter\.jsx/)
    expect(json.simulation.type).toBe('lattice_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the module', () => {
    const q = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(det2(UNIMODULAR)).toBe(1)
    expect(q[1].question).toContain(`${f2(babai(BAD_BASIS, TARGET).distance)} away`)
    expect(q[2].answer).toContain(f2(Math.sqrt(26)))
    close(norm(gaussReduce(BAD_BASIS).basis[0]), Math.sqrt(26))
    expect(polyMul([0, 0, 0, 1], [0, 1, 0, 0])).toEqual([-1, 0, 0, 0])
    expect(q[4].answer).toBe('−1')
    expect(q[5].answer).toBe(String(kemNoiseVariance(KEM_TOY)))
    expect(q[5].options).toContain(String(kemNoiseVariance(KEM_TOY) - 16))
    expect(q[6].explanation).toContain(f2(1 / acceptance(SIG_TOY)))
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: two bases, cell area 29, angles 69.2° and 2.1°, (3, 3) is not a lattice point', () => {
    expect(BAD_BASIS).toEqual([[20, 13], [27, 19]])
    expect(det2(GOOD_BASIS)).toBe(29)
    expect(det2(BAD_BASIS)).toBe(29)
    expect(deg(GOOD_BASIS).toFixed(1)).toBe('69.2')
    expect(deg(BAD_BASIS).toFixed(1)).toBe('2.1')
    expect(norm(BAD_BASIS[0]) / norm(GOOD_BASIS[0])).toBeGreaterThan(3.9)
    expect(norm(BAD_BASIS[1]) / norm(GOOD_BASIS[1])).toBeLessThan(6.5)
    const c = coordinates(GOOD_BASIS, [3, 3])
    close(c[0], 12 / 29)
    close(c[1], 15 / 29)
    const d = coordinates(GOOD_BASIS, [7, 6])
    close(d[0], 1)
    close(d[1], 1)
  })

  it('part 02: λ1 = √26, Babai 0.914, 2.117 to (8, 11) at 0.64, bad basis (−5.728, 4.524) to (15, 17) at 9.22, a miss at (15.2, 9.6)', () => {
    close(shortestByEnum(GOOD_BASIS).length, Math.sqrt(26))
    const g = babai(GOOD_BASIS, TARGET)
    expect(g.x.map((v) => v.toFixed(3))).toEqual(['0.914', '2.117'])
    expect(g.p).toEqual([8, 11])
    expect(f2(g.distance)).toBe('0.64')
    const b = babai(BAD_BASIS, TARGET)
    expect(b.x.map((v) => v.toFixed(3))).toEqual(['-5.728', '4.524'])
    expect(b.p).toEqual([15, 17])
    expect(f2(b.distance)).toBe('9.22')
    expect(babai(GOOD_BASIS, TARGET_MISS).p).toEqual([13, 7])
    expect(f2(babai(GOOD_BASIS, TARGET_MISS).distance)).toBe('3.41')
    expect(closestByEnum(GOOD_BASIS, TARGET_MISS).p).toEqual([14, 12])
    expect(f2(closestByEnum(GOOD_BASIS, TARGET_MISS).distance)).toBe('2.68')
    expect(sieveLog2(1)).toBeCloseTo(0.292, 9)
    expect(sieveLog2(1, true)).toBeCloseTo(0.265, 9)
  })

  it('part 03: Gauss in three steps with ratios 1.38, 2.56, −1.42; LLL in 3D; 10^75 and 50,600 at d = 500', () => {
    const g = gaussReduce(BAD_BASIS)
    expect(g.steps.map((s) => s.m)).toEqual([1, 3, -1])
    expect((787 / 569).toFixed(2)).toBe('1.38')
    expect((218 / 85).toFixed(2)).toBe('2.56')
    expect((-37 / 26).toFixed(2)).toBe('-1.42')
    expect(g.basis).toEqual([[-1, -5], [6, 1]])
    expect(f2(norm([6, 1]))).toBe('6.08')
    const r = lll(LLL_EXAMPLE)
    expect(r.basis).toEqual([[0, 1, 0], [1, 0, 1], [-2, 0, 1]])
    expect(r.swaps).toBe(2)
    expect(LLL_EXAMPLE.map((v) => f2(norm(v)))).toEqual(['1.73', '2.24', '8.37'])
    expect(r.basis.map((v) => f2(norm(v)))).toEqual(['1.00', '1.41', '2.24'])
    expect(Math.floor(Math.log10(lllGuarantee(500)))).toBe(75)
    expect(Math.round(lllTypical(500) / 100) * 100).toBe(50600)
  })

  it('part 04: the overview toy is n = 4, m = 8, q = 97; λ1/2 = 2.55; 36, 6 and 24 of 36 decode', () => {
    expect(LWE_TOY).toMatchObject({ n: 4, m: 8, q: 97 })
    expect(f2(lambda1(GOOD_BASIS) / 2)).toBe('2.55')
    expect(f2(lambda1(GOOD_BASIS))).toBe('5.10')
    expect(decodeSweep(GOOD_BASIS, DECODE_POINT, 2).rounding).toBe(36)
    expect(decodeSweep(BAD_BASIS, DECODE_POINT, 2).rounding).toBe(6)
    expect(decodeSweep(GOOD_BASIS, DECODE_POINT, 3).closest).toBe(24)
  })

  it('part 05: (1 + 2x + 3x³)(2 − x + x²) = 5 − x² + 8x³ both ways; 768 = 3 × 256; 1,184 bytes', () => {
    expect(polyMul(RING_WORKED.a, RING_WORKED.s)).toEqual([5, 0, -1, 8])
    expect(matVec(ringMatrix(RING_WORKED.a), RING_WORKED.s)).toEqual([5, 0, -1, 8])
    expect(polyMul([0, 0, 0, 1], [0, 0, 1, 0])).toEqual([0, -1, 0, 0])
    expect(MLKEM[1].k * MLKEM[1].n).toBe(768)
    expect((MLKEM[1].k * 256 * 12) / 8 + 32).toBe(MLKEM[1].ek)
  })

  it('part 06: the noise budget and the seed-1 exchange', () => {
    expect(f2(Math.sqrt(kemNoiseVariance(KEM_TOY)))).toBe('5.74')
    expect(KEM_TOY.q / 4).toBe(832.25)
    expect(Math.round(KEM_TOY.q / 2)).toBe(1665)
    expect(kemTrials(KEM_TOY).bitErrors).toBe(0)
    expect(kemTrials({ ...KEM_TOY, q: 97 }).bitErrors).toBe(0)
    expect(97 / 4).toBe(24.25)
    expect(kemTrials({ ...KEM_TOY, q: 97, eta: 3 }).bitErrors).toBe(6)
    expect((kemFailureEstimate({ ...KEM_TOY, q: 97, eta: 3 }) * 1600).toFixed(1)).toBe('7.5')
    expect(kemTrials({ ...KEM_TOY, q: 97, eta: 3, k: 3 }).bitErrors).toBe(30)
    expect(kemTrials({ ...KEM_TOY, q: 257, eta: 3, k: 3 }).bitErrors).toBe(0)
    expect(257 / 4).toBe(64.25)
    const f = kemFlow(KEM_TOY, 1)
    expect(f.dec.c).toEqual([15, -2, -1664, -1656, 0, -4, -6, -1647])
    expect(f.m.join('')).toBe('00110001')
    expect(f.noise).toEqual([15, -2, 0, 8, 0, -4, -6, 17])
    expect((1665 + 8) - 3329).toBe(-1656)
    expect(toyHash('00110001')).toBe('79eb7b1c')
    expect(MLKEM.map((p) => [p.ek, p.ct])).toEqual([[800, 768], [1184, 1088], [1568, 1568]])
    expect(MLKEM.map((p) => p.failureLog2)[1]).toBe(-164)
  })

  it('part 07: averages, acceptance (39/41)⁴ = 0.819, 1.217 attempts, ML-DSA sizes', () => {
    const open = leakExperiment(LEAK_SECRET, { reject: false })
    expect(open.estimate.map(f2)).toEqual(['0.98', '-0.89', '0.01', '1.02'])
    const safe = leakExperiment(LEAK_SECRET, { reject: true })
    expect(safe.estimate.map(f2)).toEqual(['0.01', '0.13', '-0.08', '-0.01'])
    expect((39 / 41) ** 4).toBeCloseTo(0.819, 3)
    expect((safe.attempts / safe.published).toFixed(3)).toBe('1.217')
    expect(safe.attempts).toBe(24347)
    expect(f2(1 / acceptance(SIG_TOY))).toBe('1.22')
    expect(MLDSA.map((p) => [p.pk, p.sig])).toEqual([[1312, 2420], [1952, 3309], [2592, 4627]])
    expect(MLDSA.map((p) => p.gamma1Log2 + 1)).toEqual([18, 20, 20])
  })

  it('part 08: q = 257 rescues the k = 3, η = 3 toy', () => {
    expect(kemTrials({ n: 8, k: 3, q: 257, eta: 3 }).bitErrors).toBe(0)
  })
})
