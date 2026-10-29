/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Quantum Entropy.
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
import QuantumEntropyChapter from './QuantumEntropyChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  KETS, PAIRS, densityOf, rhoFromBloch, ketKron, mixEnsemble, schmidtPair, schmidt, partialTrace,
  shannon, binaryEntropy, vonNeumann, conditionalEntropy, mutualInformation, holevo, accessibleTwoPure,
  classicalMutualInformation, povmTable, TRINE, ketFromAngles, wernerState, partialTranspose, spectrum,
  relativeEntropy, matScale, identity,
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

const LESSON = 'quantum_entropy'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('QuantumEntropyChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QuantumEntropyChapter page={i} />)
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
      const { container, unmount } = render(<QuantumEntropyChapter page={i} />)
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
    const first = render(<QuantumEntropyChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<QuantumEntropyChapter page={pages.length - 1} />)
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
    expect(json.chapter).toMatch(/QuantumEntropyChapter\.jsx/)
    expect(json.simulation.type).toBe('entropy_lab')
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThanOrEqual(5)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: (1/2, 1/4, 1/8, 1/8) is 1.75 bits; a 90% coin is 0.469', () => {
    close(shannon([0.5, 0.25, 0.125, 0.125]), 1.75)
    close(0.5 * 1 + 0.25 * 2 + 0.25 * 3, 1.75)
    expect(binaryEntropy(0.9)).toBeCloseTo(0.469, 3)
  })

  it('part 02: |r| = 0.6 has S = 0.722; |+⟩ is pure though its diagonal has 1 bit', () => {
    expect(vonNeumann(rhoFromBloch({ x: 0.36, y: 0, z: 0.48 }))).toBeCloseTo(0.722, 3)
    close(vonNeumann(densityOf(KETS['|+>'])), 0)
    close(shannon([0.5, 0.5]), 1)
  })

  it('part 03: |0⟩ or |+⟩ by a fair coin is 1 bit of recipe and 0.601 bits of state', () => {
    const rho = mixEnsemble([{ p: 0.5, psi: KETS['|0>'] }, { p: 0.5, psi: KETS['|+>'] }])
    expect(vonNeumann(rho)).toBeCloseTo(0.601, 3)
    close(vonNeumann(mixEnsemble([{ p: 0.5, psi: KETS['|+>'] }, { p: 0.5, psi: KETS['|->'] }])), 1)
  })

  it('part 04: θ = 60° has Schmidt coefficients 0.866 and 0.5, and 0.811 bits per half', () => {
    const psi = schmidtPair(Math.PI / 3)
    const [c1, c2] = schmidt(psi)
    close(c1, Math.cos(Math.PI / 6)); close(c2, 0.5)
    expect(vonNeumann(partialTrace(densityOf(psi), 'A'))).toBeCloseTo(0.811, 3)
  })

  it('part 05: Φ+ has S(A|B) = −1 and I = 2; the correlated coins have 0 and 1', () => {
    close(conditionalEntropy(densityOf(PAIRS['Φ+'])), -1)
    close(mutualInformation(densityOf(PAIRS['Φ+'])), 2)
    const coins = mixEnsemble([{ p: 0.5, psi: ketKron(KETS['|0>'], KETS['|0>']) }, { p: 0.5, psi: ketKron(KETS['|1>'], KETS['|1>']) }])
    close(vonNeumann(coins), 1)
    close(conditionalEntropy(coins), 0)
    close(mutualInformation(coins), 1)
  })

  it('part 06: |0⟩ or |+⟩ has χ = 0.601 and the best measurement learns 0.399', () => {
    const chi = holevo([{ p: 0.5, rho: densityOf(KETS['|0>']) }, { p: 0.5, rho: densityOf(KETS['|+>']) }])
    expect(chi).toBeCloseTo(0.601, 3)
    expect(accessibleTwoPure(0.5)).toBeCloseTo(0.399, 3)
    close(holevo([{ p: 0.5, rho: densityOf(KETS['|0>']) }, { p: 0.5, rho: densityOf(KETS['|1>']) }]), 1)
  })

  it('part 07: BB84 carries χ = 1 and a Z measurement learns 0.5; the trine carries 1 and yields log₂3 − 1', () => {
    const bb = ['|0>', '|1>', '|+>', '|->'].map((k) => KETS[k])
    close(holevo(bb.map((psi) => ({ p: 0.25, rho: densityOf(psi) }))), 1)
    const zTable = povmTable(bb, [{ w: 1, phi: KETS['|0>'] }, { w: 1, phi: KETS['|1>'] }])
    close(classicalMutualInformation([0.25, 0.25, 0.25, 0.25], zTable), 0.5)
    close(holevo(TRINE.map((psi) => ({ p: 1 / 3, rho: densityOf(psi) }))), 1)
    const anti = TRINE.map((_, k) => ({ w: 2 / 3, phi: ketFromAngles((2 * Math.PI * k) / 3 + Math.PI, 0) }))
    expect(classicalMutualInformation([1 / 3, 1 / 3, 1 / 3], povmTable(TRINE, anti))).toBeCloseTo(0.585, 3)
  })

  it('part 07: Klein: relative entropy is 0 only for equal states, and I(A:B) is S(ρAB ‖ ρA ⊗ ρB)', () => {
    const half = matScale(identity(2), 0.5)
    close(relativeEntropy(half, half), 0)
    close(relativeEntropy(densityOf(KETS['|0>']), half), 1)
    expect(relativeEntropy(densityOf(KETS['|0>']), densityOf(KETS['|1>']))).toBe(Infinity)
    const phi = densityOf(PAIRS['Φ+'])
    const product = matScale(identity(4), 0.25)
    close(relativeEntropy(phi, product), mutualInformation(phi))
    close(relativeEntropy(phi, product), 2)
  })

  it('the lab: noisy Φ+ turns S(A|B) positive between q = 0.25 and 0.26, and stays entangled until 2/3', () => {
    expect(conditionalEntropy(wernerState(0.25))).toBeLessThan(0)
    expect(conditionalEntropy(wernerState(0.26))).toBeGreaterThan(0)
    expect(Math.min(...spectrum(partialTranspose(wernerState(0.66), 'A')))).toBeLessThan(0)
    expect(Math.min(...spectrum(partialTranspose(wernerState(0.67), 'A')))).toBeGreaterThan(0)
  })
})
