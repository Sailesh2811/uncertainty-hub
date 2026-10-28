/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Linear Optics, KLM and Boson Sampling.
 *
 * Two groups. The first is the ordinary chapter invariants: every page renders
 * with no em dash, figures are numbered across the chapter, the registry and
 * the page list agree, and the JSON keeps what the practice page needs. The
 * second pins every number the worked examples, captions and recap quote on
 * lib/quantum/photonics.js.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PhotonicComputingChapter from './PhotonicComputingChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import PhotPermanent from './figures/PhotPermanent.jsx'
import PhotFusion from './figures/PhotFusion.jsx'
import {
  beamSplitter, reflectivity, meshSplitters, reckDepth, clementsDepth, hom, homCoincidence, homVisibility,
  applyGate, blochVector, dualRailGate, machZehnder, KLM_NS_SUCCESS, KLM_CZ_SUCCESS, boostedCzSuccess,
  postselectedCz, permanent, determinant, fourierUnitary, transitionProbability, distinguishableProbability,
  bosonDistribution, ryserCost, determinantCost, patternCount, collisionFreeCount, haarUnitary,
  collisionFreeProbability, totalVariation, bellMeasurement, fusionWithLoss, chainSuccess, FUSION_BOOSTED,
  abs2,
} from '../../lib/quantum/photonics.js'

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

const LESSON = 'photonic_computing'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'hardware', `${LESSON}.json`,
)

describe('PhotonicComputingChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<PhotonicComputingChapter page={i} />)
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
      const { container, unmount } = render(<PhotonicComputingChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(8)
  })

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<PhotonicComputingChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<PhotonicComputingChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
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
    expect(json.level).toBe('hardware')
    expect(json.chapter).toMatch(/PhotonicComputingChapter\.jsx/)
    expect(json.simulation.type).toBe('photonic_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the permanent figure gives 1/3, 2/9 and 1 for the Fourier network, and 0, 0.5, 1 for the splitter', () => {
    const { getByText, container, unmount } = render(<PhotPermanent />)
    const bold = () => [...container.querySelectorAll('.fig-dm-readout b')].map((b) => b.textContent)
    expect(bold().slice(1)).toEqual(['0.333', '0.222', '1.000'])
    fireEvent.click(getByText('50:50 splitter'))
    expect(bold().slice(1)).toEqual(['0.000', '0.500', '1.000'])
    expect(container.textContent).toContain('3.2 × 10¹⁰')
    expect(container.textContent).toContain('5.6 × 10¹⁶')
    unmount()
  })

  it('the fusion figure reads 0.81 and 0.405 at η = 0.9, and 1.2 × 10⁻⁴ for ten', () => {
    const { container, unmount } = render(<PhotFusion />)
    expect(container.textContent).toContain('0.810')
    expect(container.textContent).toContain('0.405')
    expect(container.textContent).toContain('1.2 × 10⁻⁴')
    expect(container.textContent).toContain('0.50')
    unmount()
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: θ = 30° gives R = 0.25; six modes need 15 splitters, depth 9 or 6', () => {
    expect(reflectivity(Math.PI / 6)).toBeCloseTo(0.25, 12)
    expect(abs2(beamSplitter(Math.PI / 6)[0][0])).toBeCloseTo(0.75, 12)
    expect(meshSplitters(6)).toBe(15)
    expect(reckDepth(6)).toBe(9)
    expect(clementsDepth(6)).toBe(6)
  })

  it('part 02: 0, 0.1 and 0.16; 0.58 far from the dip; visibility 0.724', () => {
    expect(hom(0.5, 1).coincidence).toBeCloseTo(0, 12)
    expect(hom(0.5, 0).coincidence).toBeCloseTo(0.5, 12)
    expect(hom(0.5, 0.8).coincidence).toBeCloseTo(0.1, 12)
    expect(hom(0.3, 1).perm).toBeCloseTo(0.4, 12)
    expect(homCoincidence(0.3, 1)).toBeCloseTo(0.16, 12)
    expect(homCoincidence(0.3, 0)).toBeCloseTo(0.58, 12)
    expect(homVisibility(0.3)).toBeCloseTo(0.724, 3)
    expect(hom(0.3, 1).fermions).toBeCloseTo(1, 12)
  })

  it('part 03: one splitter at 30° gives 0.75 and (0.866, 0, 0.5); the Mach-Zehnder at 90° gives (0, 1, 0)', () => {
    const b = blochVector(applyGate(dualRailGate(Math.PI / 6, 0, 0), [[1, 0], [0, 0]]))
    expect((1 + b.z) / 2).toBeCloseTo(0.75, 12)
    expect(b.x).toBeCloseTo(0.866, 3)
    expect(b.z).toBeCloseTo(0.5, 12)
    const m = blochVector(applyGate(machZehnder(Math.PI / 2), [[1, 0], [0, 0]]))
    expect(m.y).toBeCloseTo(1, 12)
    expect((1 + m.z) / 2).toBeCloseTo(0.5, 12)
    expect(blochVector(applyGate(machZehnder(0), [[1, 0], [0, 0]])).z).toBeCloseTo(-1, 12)
  })

  it('part 04: 1/4, 1/16 = 0.0625, 1/9 ≈ 0.111 with −1/3 on |11⟩, and 0.81 at n = 9', () => {
    expect(KLM_NS_SUCCESS).toBe(0.25)
    expect(KLM_CZ_SUCCESS).toBe(0.0625)
    const cz = postselectedCz()
    expect(cz.matrix[3][3][0]).toBeCloseTo(-1 / 3, 12)
    expect(cz.matrix[0][0][0]).toBeCloseTo(1 / 3, 12)
    expect(cz.success[0]).toBeCloseTo(0.111, 3)
    expect(1 / 3 - 2 / 3).toBeCloseTo(-1 / 3, 12)
    expect(boostedCzSuccess(9)).toBeCloseTo(0.81, 12)
  })

  it('part 05: 10 and −2; Fourier 1/3 against 2/9 with 6 of 10 suppressed; 3.2 × 10¹⁰, 5.6 × 10¹⁶, 125,000', () => {
    expect(permanent([[1, 2], [3, 4]])[0]).toBe(10)
    expect(determinant([[1, 2], [3, 4]])[0]).toBeCloseTo(-2, 12)
    const F = fourierUnitary(3)
    expect(permanent(F)[0]).toBeCloseTo(-1 / Math.sqrt(3), 12)
    expect(transitionProbability(F, [1, 1, 1], [1, 1, 1])).toBeCloseTo(1 / 3, 12)
    expect(distinguishableProbability(F, [1, 1, 1], [1, 1, 1])).toBeCloseTo(2 / 9, 12)
    const d = bosonDistribution(F, 3)
    expect(d).toHaveLength(10)
    expect(d.filter((x) => x.p < 1e-12)).toHaveLength(6)
    expect(ryserCost(30) / 1e10).toBeCloseTo(3.2, 1)
    expect(ryserCost(50) / 1e16).toBeCloseTo(5.6, 1)
    expect(determinantCost(50)).toBe(125000)
  })

  it('part 06: 56 and 330 patterns, 20 collision free; 0.314, 0.581 and 0.364 at seed 1', () => {
    expect(patternCount(3, 6)).toBe(56)
    expect(patternCount(4, 8)).toBe(330)
    expect(collisionFreeCount(3, 6)).toBe(20)
    const d = bosonDistribution(haarUnitary(6, 1), 3)
    expect(collisionFreeProbability(d)).toBeCloseTo(0.314, 3)
    expect(collisionFreeProbability(d, 'pDist')).toBeCloseTo(0.581, 3)
    expect(totalVariation(d.map((x) => x.p), d.map((x) => x.pDist))).toBeCloseTo(0.364, 3)
  })

  it('part 07: Bell measurement 1/2; η = 0.9 gives 0.81, 0.405, 0.6075 and 1.2 × 10⁻⁴', () => {
    expect(bellMeasurement().success).toBeCloseTo(0.5, 12)
    expect(fusionWithLoss(0.9).bothArrive).toBeCloseTo(0.81, 12)
    expect(fusionWithLoss(0.9).success).toBeCloseTo(0.405, 12)
    expect(fusionWithLoss(0.9, FUSION_BOOSTED).success).toBeCloseTo(0.6075, 12)
    expect(chainSuccess(10, 0.9) * 1e4).toBeCloseTo(1.2, 1)
  })
})
