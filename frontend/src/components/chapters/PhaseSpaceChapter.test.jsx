/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Phase Space and Tomography.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, captions and the recap quote, on the same
 * lib/sensing/phaseSpace.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PhaseSpaceChapter from './PhaseSpaceChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  makeState, ketToRho, coherentKet, fockKet, wigner, quadratureMoments, quadratureDensity, squeezingDb,
  orderedVariance, thermalWignerVariance, catOriginAfterLoss, fringeFactor, applyLoss, negativeVolume, grid,
  tomography, purity,
} from '../../lib/sensing/phaseSpace.js'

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

const LESSON = 'phase_space_and_tomography'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 3) => expect(a).toBeCloseTo(b, d)

describe('PhaseSpaceChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<PhaseSpaceChapter page={i} />)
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
      const { container, unmount } = render(<PhaseSpaceChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  }, 30000)

  it('puts the cover on the first page and the exit panel, pointing on to photodetection, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<PhaseSpaceChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<PhaseSpaceChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/quantum_photodetection"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Lvovsky and M. G. Raymer')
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
    expect(json.chapter).toMatch(/PhaseSpaceChapter\.jsx/)
    expect(json.simulation.type).toBe('wigner_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the maths module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    close(wigner(makeState('vacuum', 6), 0, 0), 1 / Math.PI, 6)
    expect(quiz[0].answer).toMatch(/0\.318/)
    close(wigner(ketToRho(fockKet(3, 6)), 0, 0), -1 / Math.PI, 6)
    expect(quiz[1].answer).toBe('−1/π')
    expect(quiz[2].answer).toBe('The Husimi Q function')
    close(squeezingDb(quadratureMoments(makeState('squeezed', 30), 0).variance), 4.34, 2)
    expect(quiz[3].answer).toBe('4.34 dB')
    close(orderedVariance(thermalWignerVariance(1), -1), 2)
    expect(quiz[4].answer).toBe('2.0')
    close(fringeFactor(2, 0.9), 0.449)
    expect(quiz[5].answer).toBe('About 0.45')
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: |α| = 2 sits at (2.83, 0) with Δx Δp = 0.50; α = 3i sits at (0, 4.24)', () => {
    const coh = ketToRho(coherentKet(2, 0, 30))
    const mx = quadratureMoments(coh, 0)
    const mp = quadratureMoments(coh, Math.PI / 2)
    close(mx.mean, 2.83, 2)
    close(Math.sqrt(mx.variance * mp.variance), 0.5, 6)
    close(Math.sqrt(mx.variance), 0.707)
    close(Math.SQRT2 * 2 * Math.SQRT2, 4, 6) // the orbit radius 2√2, squared
    const up = ketToRho(coherentKet(0, 3, 40))
    close(quadratureMoments(up, Math.PI / 2).mean, 4.24, 2)
    // Fig. 1 at its default 45°: the centre is at (2.00, −2.00).
    close(Math.SQRT2 * 2 * Math.cos(Math.PI / 4), 2, 6)
  })

  it('part 02: P(0) is 0.564 for the vacuum and 0.930, 0.342 for the squeezed state', () => {
    close(quadratureDensity(makeState('vacuum', 6), 0, 0), 0.564)
    const sq = makeState('squeezed', 22)
    close(quadratureDensity(sq, 0, 0), 0.930)
    close(quadratureDensity(sq, Math.PI / 2, 0), 0.342)
    close(1 / Math.sqrt(2 * Math.PI * 0.184), 0.930, 2)
  })

  it('part 03: r = 0.5 gives 0.184, 1.359, 4.34 dB; 10 dB needs r = 1.15, 15 dB r = 1.73; thermal 1.5 and 0.106', () => {
    const sq = makeState('squeezed', 30)
    close(quadratureMoments(sq, 0).variance, 0.184)
    close(quadratureMoments(sq, Math.PI / 2).variance, 1.359)
    close(squeezingDb(Math.exp(-1) / 2), 4.34, 2)
    close(Math.log(10) / 2, 1.15, 2)
    close((15 / 20) * Math.log(10), 1.73, 2)
    close(20 * Math.log10(Math.E), 8.69, 2)
    const th = makeState('thermal', 40)
    close(quadratureMoments(th, 0).variance, 1.5)
    close(wigner(th, 0, 0), 0.106)
  })

  it('part 04: W(0, 0) = ±0.318 for number states, |1⟩ has negative volume about 0.21', () => {
    for (let n = 0; n < 4; n += 1) close(wigner(ketToRho(fockKet(n, 6)), 0, 0), ((-1) ** n) * 0.318)
    const f1 = ketToRho(fockKet(1, 6))
    expect(negativeVolume(grid((x, p) => wigner(f1, x, p), 5, 61))).toBeCloseTo(0.21, 2)
    close(quadratureDensity(f1, 0, 0), 0, 9)
  })

  it('part 05: the cat has W(0, 0) = 0.318, about −0.24 at its deepest, and loses its fringes as exp(−2(1 − η)|α|²)', () => {
    const cat = makeState('cat')
    close(wigner(cat, 0, 0), 0.318)
    expect(Math.min(...grid((x, p) => wigner(cat, x, p), 4, 81).values.flat())).toBeCloseTo(-0.24, 2)
    close(fringeFactor(2, 0.95), 0.670)
    close(fringeFactor(2, 0.9), 0.449)
    close(fringeFactor(3, 0.9), 0.165)
    close(catOriginAfterLoss(2, 0.9), 0.143)
    close(Math.exp(-7.2) / Math.PI, 0.0002, 4)
    close(wigner(applyLoss(cat, 0.9), 0, 0), 0.143)
    close(purity(applyLoss(cat, 0.9)), 0.601)
  })

  it('part 06: variances step by ½: thermal 1.0, 1.5, 2.0; squeezed 0.684 in Q and −0.316 in P; coherent 1 and 0', () => {
    close(orderedVariance(1.5, 1), 1.0)
    close(orderedVariance(1.5, -1), 2.0)
    close(orderedVariance(Math.exp(-1) / 2, -1), 0.684)
    close(orderedVariance(Math.exp(-1) / 2, 1), -0.316)
    close(orderedVariance(0.5, -1), 1)
    close(orderedVariance(0.5, 1), 0)
  })

  it('part 07: |1⟩ at 6 phases gives 0.968, 0.988, 0.996 and W(0, 0) −0.311; the cat gives 0.191, 0.619, 0.974', () => {
    const run = (key, phases, perPhase) => tomography(makeState(key), { phases, perPhase, seed: 1 })
    const f100 = run('fock1', 6, 100).fidelity
    const r1000 = run('fock1', 6, 1000)
    const f10000 = run('fock1', 6, 10000).fidelity
    close(f100, 0.968)
    close(r1000.fidelity, 0.988)
    close(f10000, 0.996)
    close(wigner(r1000.rho, 0, 0), -0.311)
    // The worked example: infidelities 0.032, 0.012, 0.004 and their ratios.
    close(1 - f100, 0.032)
    close(1 - r1000.fidelity, 0.012)
    close(1 - f10000, 0.004)
    close(run('cat', 1, 1000).fidelity, 0.191)
    close(run('cat', 3, 1000).fidelity, 0.619)
    close(run('cat', 6, 1000).fidelity, 0.974)
  }, 60000)
})
