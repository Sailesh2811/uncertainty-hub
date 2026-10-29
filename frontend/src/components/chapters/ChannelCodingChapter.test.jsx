/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Channel Coding.
 *
 * Two groups. The first pins every number the worked examples, self checks,
 * captions and recap quote, on the same lib/info/coding.js the figures and
 * the lab draw from. The second is the ordinary chapter invariants: every
 * page renders with no em dash, figures are numbered across the whole
 * chapter, the registry and the page list agree, and the JSON keeps what the
 * practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ChannelCodingChapter from './ChannelCodingChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  SOURCES, entropy, h2, kraftSum, averageLength, isPrefixFree, huffman, typicalSet, bscCapacity, becCapacity,
  bscMutualInfo, becMutualInfo, pForCapacity, repetitionError, hammingEncode, hammingDecode, hammingBlockError,
  hammingBitError, bitsOf, strOf,
} from '../../lib/info/coding.js'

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

globalThis.ResizeObserver = globalThis.ResizeObserver || class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const LESSON = 'channel_coding'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const to3 = (v) => Number(v.toFixed(3))

describe('ChannelCodingChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(3)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<ChannelCodingChapter page={i} />)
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
      const { container, unmount } = render(<ChannelCodingChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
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
    const first = render(<ChannelCodingChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<ChannelCodingChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/quantum_channels"]')).not.toBeNull()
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
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/ChannelCodingChapter\.jsx/)
    expect(json.simulation.type).toBe('channel_coding_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('keys the quiz to the maths module', () => {
    const q = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    const lengths = (s) => s.split(', ').map(Number)
    expect(q[0].options.filter((o) => kraftSum(lengths(o)) <= 1)).toEqual([q[0].answer])
    expect(q[1].answer).toBe(`About ${Math.round(1000 * h2(0.1))}`)
    expect(q[2].answer).toBe(`${averageLength(SOURCES.skewed.p, huffman(SOURCES.skewed.p).lengths).toFixed(1)} bits`)
    expect(q[3].answer).toBe(`${bscCapacity(0.1).toFixed(3)} bits per use`)
    expect(q[4].answer).toBe(`${becCapacity(0.2)} bits per use`)
    expect(q[4].options).toContain(`${bscCapacity(0.2).toFixed(3)} bits per use`)
    expect(q[5].answer).toBe(repetitionError(3, 0.1).toFixed(3))
    const r = hammingEncode([1, 0, 1, 1])
    r[5] ^= 1
    expect(q[6].answer).toBe(String(hammingDecode(r).syndrome))
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 0, 10, 110, 111 is prefix free with Kraft 1 and L = H = 1.75; 1, 1, 2 gives 1.25; the ambiguous code 1.5', () => {
    expect(isPrefixFree(['0', '10', '110', '111'])).toBe(true)
    close(kraftSum([1, 2, 3, 3]), 1)
    close(averageLength(SOURCES.dyadic.p, [1, 2, 3, 3]), 1.75)
    close(entropy(SOURCES.dyadic.p), 1.75)
    close(1 - 1.75 / 2, 0.125)
    close(kraftSum([1, 1, 2]), 1.25)
    expect(isPrefixFree(['0', '1', '01', '10'])).toBe(false)
    close(kraftSum([1, 1, 2, 2]), 1.5)
  })

  it('part 02: h(0.1) = 0.469; n = 100 holds 0.382, n = 1,000 holds 0.898 in about 2^510 strings under 519', () => {
    expect(to3(h2(0.1))).toBe(0.469)
    const a = typicalSet(100, 0.1, 0.05)
    expect(to3(a.prob)).toBe(0.382)
    expect(Math.round(a.log2Count)).toBe(47)
    const b = typicalSet(1000, 0.1, 0.05)
    expect([b.kMin, b.kMax]).toEqual([85, 115])
    expect(Math.round(b.log2Count)).toBe(510)
    expect(Math.round(1000 * (h2(0.1) + 0.05))).toBe(519)
    expect(to3(b.prob)).toBe(0.898)
    expect(Math.round(1000 * h2(0.1))).toBe(469)
    // All zeros against one typical string.
    expect(0.9 ** 100).toBeCloseTo(2.66e-5, 7)
    expect(2 ** -(100 * h2(0.1))).toBeCloseTo(7.6e-15, 16)
    close(h2(0.5), 1)
  })

  it('part 03: skewed gives 1, 01, 000, 001, L 1.9, H 1.846; peaked 1.25 against 0.848, gap 0.402; uniform 2', () => {
    const c = huffman(SOURCES.skewed.p)
    expect(c.words).toEqual(['1', '01', '000', '001'])
    expect(c.merges.map((m) => to3(m.p))).toEqual([0.3, 0.6, 1])
    close(averageLength(SOURCES.skewed.p, c.lengths), 1.9)
    expect(to3(entropy(SOURCES.skewed.p))).toBe(1.846)
    expect(to3(averageLength(SOURCES.skewed.p, c.lengths) - entropy(SOURCES.skewed.p))).toBe(0.054)
    const pk = huffman(SOURCES.peaked.p)
    close(averageLength(SOURCES.peaked.p, pk.lengths), 1.25)
    expect(to3(entropy(SOURCES.peaked.p))).toBe(0.848)
    expect(to3(averageLength(SOURCES.peaked.p, pk.lengths) - entropy(SOURCES.peaked.p))).toBe(0.402)
    const u = huffman(SOURCES.uniform.p)
    expect(u.lengths).toEqual([2, 2, 2, 2])
  })

  it('part 04: BSC 0.531, BEC 0.9; p = 1 carries 1 bit; at 0.5 the BEC still carries 0.5', () => {
    const r = bscMutualInfo(0.5, 0.1)
    close(r.HY, 1)
    expect(to3(r.I)).toBe(0.531)
    close(becMutualInfo(0.5, 0.1), 0.9)
    close(bscCapacity(1), 1)
    close(bscCapacity(0.5), 0)
    close(becCapacity(0.5), 0.5)
  })

  it('part 05: C = 0.531, 1,884 uses for 1,000 bits; q = 0.2 gives 0.26, 0.827 and 0.358', () => {
    expect(to3(bscCapacity(0.1))).toBe(0.531)
    expect((1000 / bscCapacity(0.1)).toFixed(1)).toBe('1883.2')
    expect(Math.ceil(1000 / bscCapacity(0.1))).toBe(1884)
    const r = bscMutualInfo(0.2, 0.1)
    close(r.y1, 0.26)
    expect(to3(r.HY)).toBe(0.827)
    expect(to3(r.I)).toBe(0.358)
  })

  it('part 06: 0.028, 0.0086 and 0.0027; length 23 first passes 10^−6; 0.000298 at p = 0.01', () => {
    expect(to3(repetitionError(3, 0.1))).toBe(0.028)
    expect(repetitionError(5, 0.1).toFixed(4)).toBe('0.0086')
    expect(repetitionError(7, 0.1).toFixed(4)).toBe('0.0027')
    expect(repetitionError(21, 0.1)).toBeGreaterThan(1e-6)
    expect(repetitionError(23, 0.1)).toBeLessThan(1e-6)
    expect(repetitionError(3, 0.01).toFixed(6)).toBe('0.000298')
    expect(0.01 / repetitionError(3, 0.01)).toBeGreaterThan(30)
  })

  it('part 07: 1011 is sent as 0110011; a flip at 5 gives syndrome 5; block error 0.0020 against 0.039 raw', () => {
    const w = hammingEncode([1, 0, 1, 1])
    expect(strOf(w)).toBe('0110011')
    const r = bitsOf('0110111')
    const d = hammingDecode(r)
    expect(d.syndrome).toBe(5)
    expect(strOf(d.data)).toBe('1011')
    expect(hammingBlockError(0.01).toFixed(4)).toBe('0.0020')
    expect((1 - 0.99 ** 4).toFixed(3)).toBe('0.039')
    expect(Math.round((1 - 0.99 ** 4) / hammingBlockError(0.01))).toBe(19)
    expect(to3(4 / 7)).toBe(0.571)
  })

  it('part 08: 4/7 is above the capacity at p = 0.1, which equals 4/7 at p = 0.088', () => {
    expect(4 / 7).toBeGreaterThan(bscCapacity(0.1))
    expect(to3(pForCapacity(4 / 7))).toBe(0.088)
    expect(hammingBitError(0.1)).toBeGreaterThan(0.06)
  })
})
