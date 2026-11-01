/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Topological Matter.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/materials/topology.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TopologicalMatterChapter from './TopologicalMatterChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  PHI0_E, PHI0_SC, R_K, limacon, windingNumber, WINDING_POINTS, eulerCharacteristic,
  solidAngle, berryDeg, berryDiscreteDeg, spinChern, ringTransmission, abFieldPeriod,
  sshWinding, sshGap, sshEdgeEnergies, sshEdgeProfile, sshLocalisation,
  qwzChern, qwzGap, qwzStripMinEnergy, hallResistance, hallConductance,
  kitaevLowest, kitaevBulkGap,
} from '../../lib/materials/topology.js'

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

const LESSON = 'topological_matter'
const deg = Math.PI / 180

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<TopologicalMatterChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('TopologicalMatterChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<TopologicalMatterChapter page={i} />)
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
      const { container, unmount } = render(<TopologicalMatterChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  }, 60000)

  it('puts the cover first and the exit on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<TopologicalMatterChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<TopologicalMatterChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('Further reading')
    for (const id of ['topological_quantum_computing', 'superconducting_chip', 'material_growth']) {
      expect(last.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    last.unmount()
  })

  it('assumes only lessons earlier in the course, as links', () => {
    const first = render(<TopologicalMatterChapter page={0} />)
    for (const id of ['angular_momentum_and_spin', 'band_theory', 'correlated_systems_and_magnetism', 'superconductivity', 'two_dimensional_materials']) {
      expect(first.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    first.unmount()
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
    expect(json.chapter).toMatch(/TopologicalMatterChapter\.jsx/)
    expect(json.simulation.type).toBe('berry_phase_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  // SelfCheck answers stay out of the DOM until opened, so a quoted number
  // may live in the rendered text or in the chapter's source.
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'TopologicalMatterChapter.jsx'), 'utf8')
  const text = `${allText()} ${source}`
  const has = (s) => expect(text, s).toContain(s)

  it('part 01: windings 2, 1, 0; Euler characteristics 2, 0, −2', () => {
    expect(WINDING_POINTS.map((w) => windingNumber(limacon(), w.p))).toEqual([2, 1, 0])
    expect([0, 1, 2].map(eulerCharacteristic)).toEqual([2, 0, -2])
    for (const s of ['2 for a sphere, 0 for a torus, −2', 'The counts are 2, 1 and 0', 'Turns of the curve around P: 2']) has(s)
  })

  it('part 02: Ω = π and −90.0° at 60°; products −57.3°, −86.4°, −89.8°; −180.0°; −24.1°; −335.9° ≡ +24.1°', () => {
    expect(fix(solidAngle(60 * deg) / Math.PI, 3)).toBe('1.000')
    expect(fix(berryDeg(60 * deg), 1)).toBe('-90.0')
    expect([3, 8, 32].map((N) => fix(berryDiscreteDeg(60 * deg, N), 1))).toEqual(['-57.3', '-86.4', '-89.8'])
    expect(fix(berryDiscreteDeg(90 * deg, 8), 1)).toBe('-180.0')
    expect(fix(berryDeg(30 * deg), 1)).toBe('-24.1')
    expect(fix(solidAngle(30 * deg) / Math.PI, 3)).toBe('0.268')
    expect(fix(berryDeg(150 * deg), 1)).toBe('-335.9')
    expect(fix(berryDeg(150 * deg) + 360, 1)).toBe('24.1')
    expect(spinChern()).toBe(1)
    for (const s of ['γ = −90°', 'Ω = 1.000π', '−57.3°', '−86.4°', '−89.8°', '−180.0°', '−24.1°', '0.268π', '−335.9°', '+24.1°']) has(s)
  })

  it('part 03: h/e 4.1357, h/2e 2.0678; 5.27, 1.32, 21.1 and 2.63 mT; transmission 0.500', () => {
    expect(fix(PHI0_E * 1e15, 4)).toBe('4.1357')
    expect(fix(PHI0_SC * 1e15, 4)).toBe('2.0678')
    expect(fix(abFieldPeriod(0.5e-6) * 1e3, 2)).toBe('5.27')
    expect(fix(abFieldPeriod(1e-6) * 1e3, 2)).toBe('1.32')
    expect(fix(abFieldPeriod(0.25e-6) * 1e3, 1)).toBe('21.1')
    expect(fix(abFieldPeriod(0.5e-6, PHI0_SC) * 1e3, 2)).toBe('2.63')
    expect(fix(ringTransmission(0.25), 3)).toBe('0.500')
    expect(fix(Math.PI * 0.25e-12 * 1e13, 2)).toBe('7.85')
    for (const s of ['4.1357 × 10', '2.0678 × 10', '5.27 mT', '1.32 mT', '21.1 mT', '2.63 mT', '0.500', '7.85 × 10⁻¹³ m²']) has(s)
  })

  it('part 04: winding 1 at v = 0.5, 0 at v = 1.5; gap 1.00; gap 0.5 at v = 0.75 or 1.25', () => {
    expect([sshWinding(0.5, 1), sshWinding(1.5, 1), sshWinding(1, 1)]).toEqual([1, 0, null])
    expect(fix(sshGap(0.5, 1), 2)).toBe('1.00')
    expect(fix(sshGap(1.5, 1), 2)).toBe('1.00')
    expect([sshGap(0.75, 1), sshGap(1.25, 1)]).toEqual([0.5, 0.5])
    for (const s of ['the gap is 1.00', 'v = 0.75 or v = 1.25']) has(s)
  })

  it('part 05: 7.32 × 10⁻⁴, 8.94 × 10⁻⁷, 0.584, 0.0249; weights 0.375, 0.094, 0.023; ξ 1.44 and 3.48 cells', () => {
    expect(fix(sshEdgeEnergies(10, 0.5, 1)[0] * 1e4, 2)).toBe('7.32')
    expect(fix(sshEdgeEnergies(10, 0.25, 1)[0] * 1e7, 2)).toBe('8.94')
    expect(fix(sshEdgeEnergies(10, 1.5, 1)[0], 3)).toBe('0.584')
    expect(fix(sshEdgeEnergies(10, 0.75, 1)[0], 4)).toBe('0.0249')
    const p = sshEdgeProfile(10, 0.5, 1)
    expect([fix(p[0], 3), fix(p[2], 3), fix(p[4], 3)]).toEqual(['0.375', '0.094', '0.023'])
    expect(fix(sshLocalisation(0.5, 1), 2)).toBe('1.44')
    expect(fix(sshLocalisation(0.75, 1), 2)).toBe('3.48')
    for (const s of ['7.32 × 10', '8.94 × 10', '0.584', '0.0249', '0.375', '0.094', '0.023', '1.44 cells', '3.48 cells']) has(s)
  })

  it('part 06: Chern −1, 1, 0; gap 2.00 at m = 1; closes at −2, 0, 2', () => {
    expect([-1, 1, 3, -3].map((m) => qwzChern(m))).toEqual([-1, 1, 0, 0])
    expect(qwzChern(1, 6)).toBe(1)
    expect([-2, 0, 2].map((m) => qwzChern(m))).toEqual([null, null, null])
    expect(fix(qwzGap(1), 2)).toBe('2.00')
    expect(fix(qwzGap(3), 2)).toBe('2.00')
    for (const s of ['gap is 2 × 1 = 2.00', 'm = −2, 0 and 2', '6 × 6 grid']) has(s)
  })

  it('part 07: strip 0.000 and 1.049; plateaus and e²/h', () => {
    expect(fix(qwzStripMinEnergy(1, 12), 3)).toBe('0.000')
    expect(fix(qwzStripMinEnergy(3, 12), 3)).toBe('1.049')
    expect(fix(R_K, 3)).toBe('25812.807')
    expect([2, 3, 4].map((n) => fix(hallResistance(n), 3))).toEqual(['12906.404', '8604.269', '6453.202'])
    expect(fix(hallConductance(1) * 1e5, 3)).toBe('3.874')
    for (const s of ['smallest |E| is 0.000', '1.049', '25812.807 Ω', '12906.404, 8604.269 and 6453.202 Ω', '3.874 × 10⁻⁵ S']) has(s)
  })

  it('part 08: Kitaev lowest 1.4 × 10⁻⁶, 0.093, 0.576; gap 0.20 at μ = 1.9', () => {
    expect(kitaevLowest(20, 0)).toBeLessThan(1e-12)
    expect(fix(kitaevLowest(20, 1) * 1e6, 1)).toBe('1.4')
    expect(fix(kitaevLowest(20, 1.9), 3)).toBe('0.093')
    expect(fix(kitaevLowest(20, 2.5), 3)).toBe('0.576')
    expect(fix(kitaevBulkGap(1.9), 2)).toBe('0.20')
    expect(fix(kitaevBulkGap(1) / kitaevBulkGap(1.9), 0)).toBe('10')
    for (const s of ['1.4 × 10', '0.093', '0.576', '2 × 0.1 = 0.20', 'ten times smaller']) has(s)
  })

  it('the quiz keys agree with the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[1].answer).toBe(`${fix(berryDeg(90 * deg), 0).replace('-', '−')}°`)
    expect(quiz[2].answer).toBe(`${fix(abFieldPeriod(1e-6) * 1e3, 2)} mT`)
    expect(quiz[2].options).toContain(`${fix(abFieldPeriod(0.5e-6) * 1e3, 2)} mT`)
    expect(quiz[2].options).toContain(`${fix(abFieldPeriod(1e-6, PHI0_SC) * 1e3, 2)} mT`)
    expect(quiz[5].answer).toBe(String(qwzChern(1.5)))
    expect(quiz[6].answer).toBe(`${fix(hallResistance(2), 3)} Ω`)
    expect(quiz[6].options).toContain(`${fix(hallResistance(4), 3)} Ω`)
    expect(quiz[6].options).toContain(`${fix(R_K * 2, 3)} Ω`)
  })
})
