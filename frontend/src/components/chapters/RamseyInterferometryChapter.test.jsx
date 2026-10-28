/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Ramsey Interferometry.
 *
 * Two groups. The first pins every number the worked examples, captions and
 * self checks quote, on lib/quantum/ramsey.js, which the figures and the lab
 * draw from. The second is the ordinary chapter invariants.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import RamseyInterferometryChapter from './RamseyInterferometryChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  GAMMA_HZ_PER_T, detuningHz, fieldFromDetuning, ramseyPhase, ramseyP1, circuitP1, fringeSlope, phaseError,
  fieldError, sensitivity, ramseyContrast, spreadForT2Star, detuningEnsemble, ensembleContrast, echoPhase,
  ramseyFieldPhase, optimalWait, budgetedError, phaseSpread,
} from '../../lib/quantum/ramsey.js'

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

const LESSON = 'ramsey_interferometry'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

describe('RamseyInterferometryChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<RamseyInterferometryChapter page={i} />)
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
      const { container, unmount } = render(<RamseyInterferometryChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<RamseyInterferometryChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<RamseyInterferometryChapter page={pages.length - 1} />)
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
    expect(json.chapter).toMatch(/RamseyInterferometryChapter\.jsx/)
    expect(json.simulation.type).toBe('ramsey_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz drills agree with the maths module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[0].drill.answer).toBeCloseTo(ramseyPhase(detuningHz(10e-6), 1e-6), 3)
    expect(quiz[1].drill.answer).toBeCloseTo(ramseyP1((2 * Math.PI) / 3, 0.8), 9)
    expect(quiz[3].drill.answer).toBeCloseTo(phaseError(0.5, 2500), 9)
    expect(quiz[4].drill.answer).toBeCloseTo(fieldFromDetuning(56040) * 1e6, 9)
    expect(quiz[6].drill.answer).toBeCloseTo(optimalWait(2e-6) * 1e6, 9)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 10 µT is 280.2 kHz, 0.2802 turns and 1.761 rad in 1 µs; φ = π needs 17.84 µT', () => {
    expect(detuningHz(10e-6)).toBeCloseTo(280200, 3)
    expect(ramseyPhase(detuningHz(10e-6), 1e-6)).toBeCloseTo(1.761, 3)
    expect((ramseyPhase(detuningHz(10e-6), 1e-6) * 180) / Math.PI).toBeCloseTo(100.9, 1)
    expect(fieldFromDetuning(500e3) * 1e6).toBeCloseTo(17.84, 2)
  })

  it('part 02: cos 1.761 = −0.189 and P(1) = 0.594, from the formula and the circuit', () => {
    const phi = ramseyPhase(detuningHz(10e-6), 1e-6)
    expect(Math.cos(phi)).toBeCloseTo(-0.189, 3)
    expect(ramseyP1(phi)).toBeCloseTo(0.594, 3)
    expect(circuitP1(phi)).toBeCloseTo(0.594, 3)
  })

  it('part 03: δ = 250 kHz, steepest at 1 µs; slope 0.4 at C = 0.8; 0.004 per 0.01 rad; τ = 2 µs gives 500 kHz', () => {
    expect(ramseyPhase(250e3, 1e-6)).toBeCloseTo(Math.PI / 2, 12)
    expect(fringeSlope(Math.PI / 2, 0.8)).toBeCloseTo(0.4, 12)
    expect(fringeSlope(Math.PI / 2, 0.8) * 0.01).toBeCloseTo(0.004, 12)
    expect(1 / 2e-6).toBeCloseTo(500e3, 6)
  })

  it('part 04: δφ = 0.02, δB = 113.6 nT, η = 11.4 and 19.7 nT/√Hz; the histogram at N = 400', () => {
    expect(phaseError(0.5, 1e4)).toBeCloseTo(0.02, 12)
    expect(2 * Math.PI * GAMMA_HZ_PER_T * 1e-6).toBeCloseTo(176055, -1)
    expect(fieldError(0.5, 1e4, 1e-6) * 1e9).toBeCloseTo(113.6, 1)
    expect(sensitivity(0.5, 1e4, 1e-6) * 1e9).toBeCloseTo(11.4, 1)
    expect(sensitivity(0.5, 1e4, 1e-6, 2e-6) * 1e9).toBeCloseTo(19.7, 1)
    const s = phaseSpread({ shots: 400, contrast: 1, repeats: 400, seed: 3 })
    expect(s.sd).toBeCloseTo(0.049, 3)
    expect(s.predicted).toBeCloseTo(0.05, 12)
  })

  it('part 05: σ = 112.5 kHz (about 4 µT), contrast 0.779 and 0.368; the 2,000-member figure lands within 0.02', () => {
    expect(spreadForT2Star(2e-6) / 1e3).toBeCloseTo(112.5, 1)
    expect(fieldFromDetuning(spreadForT2Star(2e-6)) * 1e6).toBeCloseTo(4.0, 1)
    expect(ramseyContrast(1e-6, 2e-6)).toBeCloseTo(0.779, 3)
    expect(ramseyContrast(2e-6, 2e-6)).toBeCloseTo(0.368, 3)
    const sim = ensembleContrast(detuningEnsemble(2e-6, 2000, 7, 0), 2e-6)
    expect(Math.abs(sim - Math.exp(-1))).toBeLessThan(0.02)
  })

  it('part 06: echo 0.448 rad at 250 kHz and 4 µs; Ramsey 0 on it and 0.704 on a static field; ratio 2/π', () => {
    expect(echoPhase(1e-6, 250e3, 4e-6)).toBeCloseTo(0.448, 3)
    expect(ramseyFieldPhase(1e-6, 250e3, 4e-6)).toBeCloseTo(0, 9)
    expect(ramseyFieldPhase(1e-6, 0, 4e-6)).toBeCloseTo(0.704, 3)
    expect(echoPhase(1e-6, 0, 4e-6)).toBe(0)
    expect(echoPhase(1e-6, 250e3, 4e-6) / ramseyFieldPhase(1e-6, 0, 4e-6)).toBeCloseTo(2 / Math.PI, 9)
  })

  it('part 07: best wait 1 µs giving 14.6 nT; 17.1 and 21.8 nT either side; 1.270 µs and about 24 nT with dead time', () => {
    const at = (tau, dead = 0) => budgetedError({ tauS: tau, t2StarS: 2e-6, c0: 0.5, totalS: 1, deadS: dead })
    expect(optimalWait(2e-6)).toBeCloseTo(1e-6, 12)
    expect(at(1e-6).contrast).toBeCloseTo(0.389, 3)
    expect(at(1e-6).fieldError * 1e9).toBeCloseTo(14.6, 1)
    expect(at(0.5e-6).contrast).toBeCloseTo(0.470, 3)
    expect(at(0.5e-6).fieldError * 1e9).toBeCloseTo(17.1, 1)
    expect(at(2e-6).contrast).toBeCloseTo(0.184, 3)
    expect(at(2e-6).fieldError * 1e9).toBeCloseTo(21.8, 1)
    expect(at(2e-6).fieldError / at(1e-6).fieldError).toBeCloseTo(1.5, 1)
    const best = optimalWait(2e-6, 2e-6)
    expect(best * 1e6).toBeCloseTo(1.270, 3)
    expect(Math.round(at(best, 2e-6).fieldError * 1e9)).toBe(24)
    expect((2e-6 / Math.SQRT2) * 1e6).toBeCloseTo(1.414, 3)
  })
})
