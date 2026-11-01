/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Density Matrices.
 *
 * Two groups. The first pins every number the worked examples quote, on the
 * same lib/quantum/densityMatrix.js the figures and the lab draw from, so a
 * worked example and its figure cannot disagree. The second is the ordinary
 * chapter invariants: every page renders with no em dash, figures are
 * numbered across the whole chapter, the registry and the page list agree,
 * and the JSON keeps what the practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DensityMatricesChapter from './DensityMatricesChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  KETS, PAIRS, mixEnsemble, densityOf, probabilityOf, rhoFromBloch, blochOf, purity, spectrum,
  partialTrace, ketFromAngles, maxDiff, isState, traceProduct, applyUnitary, PAULI,
} from '../../lib/quantum/densityMatrix.js'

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

const LESSON = 'density_matrices'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('DensityMatricesChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<DensityMatricesChapter page={i} />)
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
      const { container, unmount } = render(<DensityMatricesChapter page={i} />)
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
    const first = render(<DensityMatricesChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<DensityMatricesChapter page={pages.length - 1} />)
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
    expect(json.chapter).toMatch(/DensityMatricesChapter\.jsx/)
    expect(json.simulation.type).toBe('density_matrix_lab')
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThanOrEqual(5)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: |+⟩⟨+| has one half in every entry', () => {
    const rho = densityOf(KETS['|+>'])
    for (const row of rho) for (const v of row) { close(v[0], 0.5); close(v[1], 0) }
  })

  it('part 01: a global phase leaves ρ unchanged', () => {
    const psi = ketFromAngles(1.1, 0.4)
    const g = 0.9
    const turned = psi.map(([re, im]) => [re * Math.cos(g) - im * Math.sin(g), re * Math.sin(g) + im * Math.cos(g)])
    expect(maxDiff(densityOf(psi), densityOf(turned))).toBeLessThan(1e-12)
  })

  const mix = mixEnsemble([{ p: 0.75, psi: KETS['|0>'] }, { p: 0.25, psi: KETS['|+>'] }])

  it('part 02: 3/4 |0⟩ and 1/4 |+⟩ give 0.875, 0.125 and corners 0.125', () => {
    close(mix[0][0][0], 0.875)
    close(mix[1][1][0], 0.125)
    close(mix[0][1][0], 0.125)
    close(mix[1][0][0], 0.125)
  })

  it('part 03: that mixture reads + in X with probability 0.625, both ways', () => {
    close(probabilityOf(mix, KETS['|+>']), 0.625)
    close(0.75 * 0.5 + 0.25 * 1, 0.625)
  })

  it('part 03: ⟨X⟩ = Tr(ρX) = 0.25 for that mixture, which is 0.625 − 0.375', () => {
    close(traceProduct(mix, PAULI.X), 0.25)
    close(probabilityOf(mix, KETS['|+>']) - probabilityOf(mix, KETS['|->']), 0.25)
  })

  it('part 05: a gate UρU† rotates r and keeps the purity', () => {
    const rho = rhoFromBloch({ x: 0.36, y: 0, z: 0.48 })
    for (const U of [PAULI.X, PAULI.Y]) {
      const turned = applyUnitary(rho, U)
      close(purity(turned), 0.68)
      expect(isState(turned)).toBe(true)
    }
    close(blochOf(applyUnitary(rho, PAULI.X)).z, -0.48)
  })

  it('part 04: the four recipes of the figure give two matrices, I/2 and z = 1/2', () => {
    const zOne = mixEnsemble([{ p: 0.5, psi: KETS['|0>'] }, { p: 0.5, psi: KETS['|1>'] }])
    const plusMinus = mixEnsemble([{ p: 0.5, psi: KETS['|+>'] }, { p: 0.5, psi: KETS['|->'] }])
    const yPair = mixEnsemble([{ p: 0.5, psi: KETS['|+i>'] }, { p: 0.5, psi: KETS['|-i>'] }])
    expect(maxDiff(zOne, plusMinus)).toBeLessThan(1e-12)
    expect(maxDiff(zOne, yPair)).toBeLessThan(1e-12)
    const biased = mixEnsemble([{ p: 0.75, psi: KETS['|0>'] }, { p: 0.25, psi: KETS['|1>'] }])
    const tilted = mixEnsemble([{ p: 0.5, psi: ketFromAngles(Math.PI / 3, 0) }, { p: 0.5, psi: ketFromAngles(Math.PI / 3, Math.PI) }])
    expect(maxDiff(biased, tilted)).toBeLessThan(1e-12)
    close(blochOf(biased).z, 0.5)
  })

  const r = { x: 0.36, y: 0, z: 0.48 }

  it('part 05: r = (0.36, 0, 0.48) gives 0.74, 0.26, corners 0.18, purity 0.68', () => {
    const rho = rhoFromBloch(r)
    close(rho[0][0][0], 0.74)
    close(rho[1][1][0], 0.26)
    close(rho[0][1][0], 0.18)
    close(purity(rho), 0.68)
    close(0.74 ** 2 + 0.26 ** 2 + 2 * 0.18 ** 2, 0.68)
  })

  it('part 05: the mixture of part 02 has Bloch vector (0.25, 0, 0.75)', () => {
    const b = blochOf(mix)
    close(b.x, 0.25)
    close(b.y, 0)
    close(b.z, 0.75)
  })

  it('part 06: that state has eigenvalues 0.8 and 0.2, and the trap matrix is not a state', () => {
    const [a, b] = spectrum(rhoFromBloch(r))
    close(a, 0.8)
    close(b, 0.2)
    const trap = [[[0.9, 0], [0.6, 0]], [[0.6, 0], [0.1, 0]]]
    expect(isState(trap)).toBe(false)
    expect(Math.min(...spectrum(trap))).toBeLessThan(0)
    const t = blochOf(trap)
    close(t.x, 1.2)
    close(t.z, 0.8)
  })

  it('part 07: each half of Φ+ is I/2, and |1⟩|+⟩ keeps pure halves', () => {
    const rho = densityOf(PAIRS['Φ+'])
    const half = rhoFromBloch({ x: 0, y: 0, z: 0 })
    expect(maxDiff(partialTrace(rho, 'A'), half)).toBeLessThan(1e-12)
    expect(maxDiff(partialTrace(rho, 'B'), half)).toBeLessThan(1e-12)
    close(purity(partialTrace(rho, 'A')), 0.5)
    close(purity(rho), 1)
  })
})
