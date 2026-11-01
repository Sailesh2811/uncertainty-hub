/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Isogeny and Multivariate Cryptography.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs. The second pins every number the worked examples, self checks,
 * captions, the recap and the quiz quote, on the same
 * lib/pqc/isogenyMultivariate.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import IsogenyMultivariateChapter from './IsogenyMultivariateChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  toyCurve, groupOrder, addPoints, mulPoint, toyEcdh, jInvariant, sidhStart, startNeighbours, jText,
  supersingularCount, graphDiameter, walkSpread, shortestPath, graphIndex, GRAPH_431_J, toySidh, secretScan,
  bruteForceBits, ovKeygen, ovSign, ovForge, oilInvariance,
} from '../../lib/pqc/isogenyMultivariate.js'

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

const LESSON = 'isogeny_and_multivariate'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const pt = (x, y) => ({ x, y })

describe('IsogenyMultivariateChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<IsogenyMultivariateChapter page={i} />)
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
      const { container, unmount } = render(<IsogenyMultivariateChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  }, 30000)

  it('puts the cover first and the exit, pointing on to the NIST standards, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<IsogenyMultivariateChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).toContain('not secure')
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<IsogenyMultivariateChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/nist_standards_and_attacks"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Further reading')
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
    expect(json.level).toBe('advance')
    expect(json.chapter).toMatch(/IsogenyMultivariateChapter\.jsx/)
    expect(json.simulation.type).toBe('isogeny_multivariate_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  const E = toyCurve()
  const G = pt(0, 14)

  it('part 01: 103 points, G + H = (64, 70), the check 50 = 50, ECDH (8, 76), (88, 64), (61, 63), 102G = (0, 83)', () => {
    expect(groupOrder(E)).toBe(103)
    expect(addPoints(E, G, pt(1, 43))).toEqual(pt(64, 70))
    expect((70 * 70) % 97).toBe(50)
    expect((64 ** 3 + 3 * 64 + 2) % 97).toBe(50)
    expect(-1870 - 97 * Math.floor(-1870 / 97)).toBe(70)
    const d = toyEcdh(E, G, 17, 42)
    expect([d.pubA, d.pubB, d.sharedA]).toEqual([pt(8, 76), pt(88, 64), pt(61, 63)])
    expect(mulPoint(E, 714, G)).toEqual(pt(61, 63))
    expect(mulPoint(E, 102, G)).toEqual(pt(0, 83))
  })

  it('part 02: j(E0) = 1728 ≡ 4, and the three 2-isogenies reach 1728 (A′ = −4), 19 and 19', () => {
    expect(jText(jInvariant(sidhStart()))).toBe('4')
    const n = startNeighbours()
    expect(n.map((x) => jText(x.j))).toEqual(['4', '19', '19'])
    expect(jText(n[0].A)).toBe('427')
    expect(jText(n[0].B)).toBe('0')
  })

  it('part 03: 37 vertices, diameter 7, walk 0.619, 0.324, 0.096, 2⁴³⁴/12 ≈ 2⁴³⁰', () => {
    expect(supersingularCount(431)).toBe(37)
    expect(Math.floor(431 / 12)).toBe(35)
    expect(graphDiameter()).toBe(7)
    expect(walkSpread(0, 5).tv.toFixed(3)).toBe('0.619')
    expect(walkSpread(0, 10).tv.toFixed(3)).toBe('0.324')
    expect(walkSpread(0, 20).tv.toFixed(3)).toBe('0.096')
    expect(shortestPath(0, graphIndex([0, 0]))).toHaveLength(8)
    expect(Math.round(434 - Math.log2(12))).toBe(430)
    expect(GRAPH_431_J).toHaveLength(37)
  })

  it('part 04: a = 7, b = 2 walks to 150 and 234, and both keys are 304 + 67i', () => {
    const r = toySidh(7, 2)
    expect(r.alicePath.map(jText)).toEqual(['4', '19', '234', '189', '150'])
    expect(r.bobPath.map(jText)).toEqual(['4', '102', '143', '234'])
    expect(jText(r.aliceKey)).toBe('304 + 67i')
    expect(jText(r.bobKey)).toBe('304 + 67i')
    expect(16 * 27).toBe(432)
  })

  it('part 05: secrets 7 and 15 reach j = 150, only 7 reproduces the images', () => {
    const scan = secretScan(7)
    expect(scan.filter((x) => x.sameJ).map((x) => x.secret)).toEqual([7, 15])
    expect(scan.filter((x) => x.sameImages).map((x) => x.secret)).toEqual([7])
  })

  it('part 06: 961 guesses, 9.9 bits, 455 in one forgery, 2³⁵², 26 equations pass 128 bits, 16 at q = 256', () => {
    expect(31 ** 2).toBe(961)
    expect(bruteForceBits(31, 2).toFixed(1)).toBe('9.9')
    expect(bruteForceBits(31, 26)).toBeGreaterThan(128)
    expect(bruteForceBits(31, 25)).toBeLessThan(128)
    expect(bruteForceBits(256, 44)).toBe(352)
    expect(bruteForceBits(256, 16)).toBe(128)
    expect(ovForge(ovKeygen({ q: 31, v: 4, o: 2, seed: 1 }), [7, 19], 1).tries).toBe(455)
  })

  it('part 07: target (7, 19) signs to (2, 25, 30, 1, 28, 7) through oil (20, 19)', () => {
    const sg = ovSign(ovKeygen({ q: 31, v: 4, o: 2, seed: 1 }), [7, 19], 1)
    expect(sg.vinegar).toEqual([19, 0, 16, 30])
    expect(sg.system).toEqual([[3, 14], [14, 11]])
    expect(sg.rhs).toEqual([16, 24])
    expect(sg.oil).toEqual([20, 19])
    expect(3 * 20 + 14 * 19).toBe(326)
    expect(326 % 31).toBe(16)
    expect(sg.s).toEqual([2, 25, 30, 1, 28, 7])
  })

  it('part 08: the span is 2 for balanced keys and 4 for unbalanced ones, and the forms vanish on O', () => {
    for (let seed = 1; seed <= 6; seed += 1) {
      expect(oilInvariance(ovKeygen({ q: 31, v: 2, o: 2, seed })).spanRank).toBe(2)
      expect(oilInvariance(ovKeygen({ q: 31, v: 4, o: 2, seed })).spanRank).toBe(4)
      expect(oilInvariance(ovKeygen({ q: 31, v: 4, o: 2, seed })).vanishes).toBe(true)
    }
  })

  it('the quiz keys agree with the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect((29 * 29 - 0 - 1) % 97).toBe(Number(quiz[0].answer))
    expect(supersingularCount(431)).toBe(Number(quiz[2].answer))
  })
})
