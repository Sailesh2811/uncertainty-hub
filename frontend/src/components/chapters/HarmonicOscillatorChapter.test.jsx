/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at The Quantum Harmonic Oscillator.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, traps and captions quote, on the same
 * lib/qm/harmonicOscillator.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import HarmonicOscillatorChapter from './HarmonicOscillatorChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  energy, raiseFactor, lowerFactor, commutator, psi, turningPoint, forbiddenProbability, countNodes, x2,
  uncertaintyProduct, density, classicalDensity, poisson, photonNumbers, numberStats, quantumJ, quantumMicroeV,
  quantumKelvin, thermalOccupation, oscillatorLength, groundSpread, AMU, cosPotential, parabolaError, transition,
} from '../../lib/qm/harmonicOscillator.js'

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

const LESSON = 'quantum_harmonic_oscillator'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('HarmonicOscillatorChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<HarmonicOscillatorChapter page={i} />)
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
      const { container, unmount } = render(<HarmonicOscillatorChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('puts the cover on the first page and the exit panel, pointing on to approximation methods, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<HarmonicOscillatorChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<HarmonicOscillatorChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/approximation_methods"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Griffiths')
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
    expect(json.chapter).toMatch(/HarmonicOscillatorChapter\.jsx/)
    expect(json.simulation.type).toBe('quantum_oscillator_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the physics module', () => {
    const q = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(q[0].answer).toBe(`${energy(3)}ħω`)
    close(raiseFactor(2), Math.sqrt(3))
    expect(q[1].answer).toBe('√3 |3⟩')
    expect(Math.round(forbiddenProbability(0) * 100)).toBe(16)
    expect(q[3].answer).toBe('About 16%')
    const s = numberStats(photonNumbers(3, 120))
    close(s.mean, 9, 6)
    close(Math.sqrt(s.variance), 3, 6)
    expect(q[5].answer).toBe('Mean 9, standard deviation 3')
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: k = E for 1 − cos φ; 2.1% at 0.5 rad, 8.8% at 1 rad; ω = 2 for 3x² + x³ and m = 1.5', () => {
    expect(cosPotential(0.5)).toBeCloseTo(0.1224, 4)
    expect(parabolaError(0.5)).toBeCloseTo(0.021, 3)
    expect(cosPotential(1)).toBeCloseTo(0.4597, 4)
    expect(parabolaError(1)).toBeCloseTo(0.088, 3)
    close(Math.sqrt(6 / 1.5), 2)
  })

  it('part 02: the truncated commutator ends in −(N − 1)', () => {
    expect(Math.round(commutator(4)[3][3])).toBe(-3)
    expect(Math.round(commutator(4)[2][2])).toBe(1)
  })

  it('part 03: (a†)²|1⟩ = √6|3⟩, E3 = 3.5, a|3⟩ = √3|2⟩; 20 µeV quanta give 40 and 50 µeV', () => {
    close(raiseFactor(1) * raiseFactor(2), Math.sqrt(6))
    close(energy(3), 3.5)
    close(lowerFactor(3), Math.sqrt(3))
    close(2 * 20, 40)
    close(energy(2) * 20, 50)
  })

  it('part 04: ψ1 = √2 ξ ψ0, turning points ±√3 and ±√7, forbidden 0.157 and 0.112, three nodes', () => {
    close(psi(1, 1.3), Math.SQRT2 * 1.3 * psi(0, 1.3))
    expect(turningPoint(1)).toBeCloseTo(1.73, 2)
    expect(turningPoint(3)).toBeCloseTo(2.65, 2)
    expect(forbiddenProbability(0)).toBeCloseTo(0.157, 3)
    expect(forbiddenProbability(1)).toBeCloseTo(0.112, 3)
    expect(countNodes(3)).toBe(3)
  })

  it('part 05: ⟨ξ²⟩ = 2.5 in |2⟩, Δx = 1.58 x0, product 2.5ħ; n = 20 centre 0.099 against 0.050', () => {
    close(x2(2), 2.5)
    expect(Math.sqrt(x2(2))).toBeCloseTo(1.58, 2)
    close(uncertaintyProduct(2), 2.5)
    close(uncertaintyProduct(0), 0.5)
    expect(density(20, 0)).toBeCloseTo(0.099, 3)
    expect(classicalDensity(turningPoint(20), 0)).toBeCloseTo(0.050, 3)
  })

  it('part 06: |α| = 2 gives mean 4, p(0) 0.018, p(3) = p(4) = 0.195; |α| = 3 gives p(0) 1.2 × 10⁻⁴', () => {
    const s = numberStats(photonNumbers(2, 80))
    close(s.mean, 4, 6)
    close(s.variance, 4, 6)
    expect(poisson(4, 0)).toBeCloseTo(0.018, 3)
    expect(poisson(4, 3)).toBeCloseTo(0.195, 3)
    expect(poisson(4, 4)).toBeCloseTo(0.195, 3)
    expect(poisson(9, 0)).toBeCloseTo(1.2e-4, 5)
  })

  it('part 07: 5 GHz is 3.3 × 10⁻²⁴ J, 20.7 µeV, 0.240 K; n̄ 16 at 4 K, 6.2 × 10⁻⁶ at 20 mK, 0.10 at 100 mK; ion 15.9 and 11.2 nm; f12 4.75, f23 4.50', () => {
    expect(quantumJ(5e9)).toBeCloseTo(3.3e-24, 25)
    expect(quantumMicroeV(5e9)).toBeCloseTo(20.7, 1)
    expect(quantumKelvin(5e9)).toBeCloseTo(0.240, 3)
    expect(Math.round(thermalOccupation(5e9, 4))).toBe(16)
    expect(thermalOccupation(5e9, 0.02)).toBeCloseTo(6.2e-6, 7)
    expect(thermalOccupation(5e9, 0.1)).toBeCloseTo(0.10, 2)
    expect(oscillatorLength(40 * AMU, 1e6) * 1e9).toBeCloseTo(15.9, 1)
    expect(groundSpread(40 * AMU, 1e6) * 1e9).toBeCloseTo(11.2, 1)
    close(transition(1, 5, -0.25), 4.75)
    close(transition(2, 5, -0.25), 4.5)
  })

  it('part 08: |4⟩ has energy 4.5 and ⟨ξ²⟩ = 4.5', () => {
    close(energy(4), 4.5)
    close(x2(4), 4.5)
  })
})
