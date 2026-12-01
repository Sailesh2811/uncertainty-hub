/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Crystal Structure.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins the numbers the prose, the
 * worked examples, the recap and the quiz quote, on the same
 * lib/solid/crystal.js the figures and the lab draw from
 * (lib/solid/crystal.test.js pins the rest).
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import CrystalStructureChapter from './CrystalStructureChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  BRAVAIS_2D, BRAVAIS_3D, CUBIC, density, dSpacing, dSpacing2D, braggTheta, visibleLines, powderPattern, aFromPeak,
  lattice2DReport, laueAngle10, ewald2D, neighbourSpread, expectedSpread, zone1D, structureFactor, CU_KALPHA, MATERIALS,
  reciprocal3D, cubicPrimitive,
} from '../../lib/solid/crystal.js'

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

const LESSON = 'crystal_structure'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<CrystalStructureChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('CrystalStructureChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<CrystalStructureChapter page={i} />)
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
      const { container, unmount } = render(<CrystalStructureChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  }, 60000)

  it('puts the cover on the first page, and the exit panel on the practice page, pointing on to phonons', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<CrystalStructureChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<CrystalStructureChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/phonons"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Ashcroft and N. D. Mermin')
    // QTM 09 is not written yet, so it is named in plain text, never linked.
    expect(last.container.textContent).toContain('the Quantum Materials course')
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
    expect(json.chapter).toMatch(/CrystalStructureChapter\.jsx/)
    expect(json.simulation.type).toBe('crystal_lab')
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
    expect(expectedSpread(10, 0.05).toFixed(3)).toBe('0.158')
    expect(expectedSpread(100, 0.05).toFixed(1)).toBe('0.5')
    expect(neighbourSpread(10, 1, 0.05).sd.toFixed(3)).toBe('0.166')
    expect(text).toContain('Fig. 1 measures 0.166a for the 10th neighbour over 400 chains')
    expect(expectedSpread(25, 0.1)).toBeCloseTo(0.5, 9)
    // Part 02.
    expect(BRAVAIS_2D).toHaveLength(5)
    expect(BRAVAIS_3D).toHaveLength(14)
    expect((1 / Math.SQRT2).toFixed(3)).toBe('0.707')
    expect(lattice2DReport('centred', { ratio: 1.5 }).area).toBeCloseTo(0.75, 9)
    // Part 03.
    expect(['sc', 'bcc', 'fcc', 'diamond'].map((s) => CUBIC[s].atoms)).toEqual([1, 2, 4, 8])
    expect(['sc', 'bcc', 'fcc'].map((s) => CUBIC[s].packing.toFixed(3))).toEqual(['0.524', '0.680', '0.740'])
    expect(text).toContain('0.524, 0.680 and 0.740')
    expect(density(3.615, 4, 63.546).toFixed(2)).toBe('8.93')
    expect(density(5.431, 8, 28.0855).toFixed(2)).toBe('2.33')
    expect(text).toContain('8935 kg/m³, or 8.93 g/cm³')
    expect(Math.round(density(3.615, 4, 63.546) * 1000)).toBe(8935)
    expect((CUBIC.bcc.nn * 2.8665).toFixed(2)).toBe('2.48')
    // Part 04.
    const hx = lattice2DReport('hexagonal')
    expect(hx.wsSides).toBe(6)
    expect(hx.wsArea.toFixed(3)).toBe('0.866')
    expect((1 / Math.sqrt(3)).toFixed(3)).toBe('0.577')
    expect(lattice2DReport('rectangular', { ratio: 1.5 }).wsArea).toBeCloseTo(1.5, 9)
    // Part 05.
    expect(dSpacing(3.615, 1, 1, 1).toFixed(3)).toBe('2.087')
    expect(dSpacing2D(1, 1, 1).toFixed(3)).toBe('0.707')
    expect(dSpacing2D(1, 2, 1).toFixed(3)).toBe('0.447')
    expect([dSpacing(4, 1, 1, 0).toFixed(2), dSpacing(4, 2, 0, 0).toFixed(2)]).toEqual(['2.83', '2.00'])
    // Part 06.
    const cu = visibleLines('fcc', 3.615, CU_KALPHA)
    expect(cu[0].label).toBe('(111)')
    expect(cu[0].twoTheta.toFixed(2)).toBe('43.32')
    expect(cu[1].twoTheta.toFixed(2)).toBe('50.45')
    expect((CU_KALPHA / (2 * dSpacing(3.615, 1, 1, 1))).toFixed(3)).toBe('0.369')
    expect(braggTheta(dSpacing(3.615, 1, 1, 1), CU_KALPHA).toFixed(2)).toBe('21.66')
    expect(aFromPeak(43.32, CU_KALPHA, 1, 1, 1).toFixed(3)).toBe('3.615')
    expect(visibleLines('diamond', MATERIALS.silicon.a, CU_KALPHA)[0].twoTheta.toFixed(2)).toBe('28.44')
    expect(visibleLines('bcc', MATERIALS.iron.a, CU_KALPHA)[0].twoTheta.toFixed(2)).toBe('44.67')
    expect(text).toContain('opens at (111), 43.32°')
    // Part 07.
    const phi = laueAngle10(3, CU_KALPHA)
    expect(phi.toFixed(2)).toBe('104.88')
    expect((CU_KALPHA / 6).toFixed(4)).toBe('0.2568')
    expect(braggTheta(3, CU_KALPHA).toFixed(2)).toBe('14.88')
    const e = ewald2D(3, CU_KALPHA, phi)
    expect([e.kmag.toFixed(3), e.b.toFixed(3)]).toEqual(['4.078', '2.094'])
    expect(text).toContain('2π/a = 2.094 Å⁻¹ apart')
    expect(text).toContain('2π/λ = 4.078 Å⁻¹')
    expect(structureFactor('bcc', 1, 0, 0)).toBeCloseTo(0, 9)
    expect(structureFactor('fcc', 1, 0, 0)).toBeCloseTo(0, 9)
    // FCC's reciprocal is BCC with constant 4π/a.
    const r = reciprocal3D(...cubicPrimitive('fcc', 1))
    cubicPrimitive('bcc', 4 * Math.PI)[0].forEach((c, i) => expect(r.b1[i]).toBeCloseTo(c, 9))
    // Part 08.
    const sq = lattice2DReport('square')
    expect(sq.bzArea.toFixed(2)).toBe('39.48')
    expect(hx.bzArea.toFixed(2)).toBe('45.59')
    expect(text).toContain('area 39.48')
    expect(text).toContain('45.59')
    expect(zone1D(2)[1].toFixed(3)).toBe('1.571')
    // Recap self check: FCC first lines at s = 3 and 4, BCC at 2, SC at 1.
    expect(powderPattern('fcc', 3.615, CU_KALPHA).filter((x) => x.allowed).slice(0, 2).map((x) => x.s)).toEqual([3, 4])
    expect(powderPattern('bcc', 3.615, CU_KALPHA).find((x) => x.allowed).s).toBe(2)
    expect(powderPattern('sc', 3.615, CU_KALPHA).find((x) => x.allowed).s).toBe(1)
  }, 60000)

  it('keys the quiz to the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[0].answer).toBe(String(CUBIC.bcc.atoms))
    expect(quiz[1].answer).toBe(String(BRAVAIS_3D.length))
    expect(quiz[2].answer).toBe(`${dSpacing(3.615, 1, 1, 1).toFixed(3)} Å`)
    expect(quiz[3].answer).toBe(`${visibleLines('fcc', 3.615, CU_KALPHA)[0].twoTheta.toFixed(2)}°`)
    expect(quiz[4].answer).toBe(powderPattern('bcc', 3.615, CU_KALPHA).find((x) => !x.allowed).label)
    expect(quiz[5].answer).toBe('Body-centred cubic')
    expect(quiz[6].answer).toBe('At k = ±π/a')
  })
})
