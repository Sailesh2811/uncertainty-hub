/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Shannon Entropy.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, traps and captions quote, on the same
 * lib/info/shannon.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ShannonEntropyChapter from './ShannonEntropyChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  log2, surprise, entropy, binaryEntropy, SOURCES, averageQuestions, huffmanLengths, JOINTS, infoSummary,
  noisyCopy, relativeEntropy, crossEntropy, mutualAsRelative, qubitOutcomeEntropy, compose, processingChain,
  textEntropy, TEXTS, productTable,
} from '../../lib/info/shannon.js'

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

const LESSON = 'shannon_entropy'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const r3 = (a, b) => expect(a).toBeCloseTo(b, 3)

describe('ShannonEntropyChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<ShannonEntropyChapter page={i} />)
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
      const { container, unmount } = render(<ShannonEntropyChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('puts the cover on the first page and the exit panel, pointing on to channel coding, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<ShannonEntropyChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<ShannonEntropyChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/channel_coding"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Cover and J. A. Thomas')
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
    expect(json.chapter).toMatch(/ShannonEntropyChapter\.jsx/)
    expect(json.simulation.type).toBe('entropy_source_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the maths module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    close(surprise(1 / 8), 3)
    expect(quiz[0].answer).toBe('3 bits')
    close(entropy(SOURCES.dyadic.p), 1.75)
    expect(quiz[1].answer).toBe('1.75 bits')
    r3(log2(6), 2.585)
    expect(quiz[2].answer).toContain('2.585')
    const w = infoSummary(JOINTS.weather.table)
    r3(w.hxy, 1.722)
    r3(w.hxy - w.hy, 0.722)
    expect(quiz[4].answer).toBe('0.722 bits')
    r3(infoSummary(noisyCopy(0.1)).mutual, 0.531)
    expect(quiz[5].answer).toContain('0.531')
    r3(relativeEntropy([0.5, 0.5], [0.9, 0.1]), 0.737)
    r3(relativeEntropy([0.9, 0.1], [0.5, 0.5]), 0.531)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: three heads 3 bits, 0.01 is 6.64 bits, a die face 2.585 bits; surprises add', () => {
    close(surprise(1 / 8), 3)
    close(surprise(0.5) * 3, 3)
    expect(surprise(0.01)).toBeCloseTo(6.64, 2)
    r3(surprise(1 / 6), 2.585)
  })

  it('part 02: 1.75 bits for halves; h(0.1) = 0.469 with a 3.32-bit surprise; 4 outcomes at most 2 bits', () => {
    close(entropy([0.5, 0.25, 0.125, 0.125]), 1.75)
    r3(binaryEntropy(0.1), 0.469)
    expect(surprise(0.1)).toBeCloseTo(3.32, 2)
    close(entropy(SOURCES.fair.p), 2)
  })

  it('part 03: halves 1.75 questions; skewed 1.357 bits and 1.5 questions; a die 2.667 questions', () => {
    close(averageQuestions(SOURCES.dyadic.p), 1.75)
    r3(entropy(SOURCES.skewed.p), 1.357)
    r3(0.7 * log2(1 / 0.7), 0.360)
    r3(0.3 * log2(10), 0.997)
    expect(huffmanLengths(SOURCES.skewed.p).slice().sort()).toEqual([1, 2, 3, 3])
    close(averageQuestions(SOURCES.skewed.p), 1.5)
    r3(averageQuestions(Array(6).fill(1 / 6)), 2.667)
    close(averageQuestions(SOURCES.fair.p), 2)
  })

  it('part 04: weather 1.722 = 1 + 0.722, which is h(0.2); independent and copy', () => {
    const w = infoSummary(JOINTS.weather.table)
    r3(0.8 * log2(2.5), 1.058)
    r3(0.2 * log2(10), 0.664)
    r3(w.hxy, 1.722)
    close(w.hy, 1)
    r3(w.hxGivenY, 0.722)
    close(w.hxGivenY, binaryEntropy(0.2))
    close(infoSummary(JOINTS.independent.table).hxGivenY, 1)
    close(infoSummary(JOINTS.copy.table).hxGivenY, 0)
    close(infoSummary(JOINTS.copy.table).hxy, 1)
  })

  it('part 05: a noisy copy keeps 0.531 bits; nothing at ε = ½; independent bits share 0', () => {
    r3(infoSummary(noisyCopy(0.1)).mutual, 0.531)
    close(infoSummary(noisyCopy(0)).mutual, 1)
    close(infoSummary(noisyCopy(0.5)).mutual, 0)
    close(infoSummary(productTable([0.5, 0.5], [0.5, 0.5])).mutual, 0)
  })

  it('part 06: 0.737 and 0.531; a uniform tree costs 0.25 extra; the self check gives 1 bit and infinity', () => {
    r3(relativeEntropy([0.5, 0.5], [0.9, 0.1]), 0.737)
    r3(relativeEntropy([0.9, 0.1], [0.5, 0.5]), 0.531)
    close(relativeEntropy(SOURCES.dyadic.p, SOURCES.fair.p), 0.25)
    close(crossEntropy(SOURCES.dyadic.p, SOURCES.fair.p), 2)
    close(relativeEntropy([1, 0], [0.5, 0.5]), 1)
    expect(relativeEntropy([0.5, 0.5], [1, 0])).toBe(Infinity)
    expect(relativeEntropy([0.5, 0.5], [1, 0])).toBe(Infinity)
    close(mutualAsRelative(JOINTS.weather.table), infoSummary(JOINTS.weather.table).mutual)
  })

  it('part 07: text 4.01 bits, 21 letters, log₂ 21 = 4.39, log₂ 26 = 4.70; qubit 0.811; two flips 0.18, 0.531 and 0.320', () => {
    const e = textEntropy(TEXTS.english.text)
    expect(e.letters).toBe(207)
    expect(e.distinct).toBe(21)
    expect(e.entropy).toBeCloseTo(4.01, 2)
    expect(log2(21)).toBeCloseTo(4.39, 2)
    expect(log2(26)).toBeCloseTo(4.70, 2)
    close(textEntropy(TEXTS.alternating.text).entropy, 1)
    expect(textEntropy(TEXTS.vowels.text).entropy).toBeCloseTo(2.32, 2)
    close(Math.cos(Math.PI / 6) ** 2, 0.75)
    r3(qubitOutcomeEntropy(Math.PI / 3), 0.811)
    close(qubitOutcomeEntropy(Math.PI / 2), 1)
    close(qubitOutcomeEntropy(0), 0)
    close(compose(0.1, 0.1), 0.18)
    const c = processingChain(0.1, 0.1)
    r3(c.ixy, 0.531)
    r3(c.ixz, 0.320)
    close(processingChain(0.1, 0).ixz, processingChain(0.1, 0).ixy)
  })

  it('part 08: 8 equal outcomes are 3 bits and 3 questions', () => {
    close(entropy(Array(8).fill(1 / 8)), 3)
    close(averageQuestions(Array(8).fill(1 / 8)), 3)
  })
})
