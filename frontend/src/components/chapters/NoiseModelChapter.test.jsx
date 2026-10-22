/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Quantum Noise Models.
 *
 * Two groups. The first pins the arithmetic the prose quotes, on the same
 * noise.js module the figures draw from: each channel's Bloch rule, the
 * mixture that every rule is an average of, the T1 conversion and the
 * correlated-error count of part 09. If a worked example and its figure ever
 * disagreed, this is where it would show.
 *
 * The second is the ordinary chapter invariants: every page renders (the
 * practice page included) with no em dash, figures are numbered across the
 * whole chapter, the registry and the page list agree, and the JSON keeps
 * what the practice page needs and none of the generated-lesson fields.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import NoiseModelChapter from './NoiseModelChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  NAMED_STATES, applyChannel, dampingProbability, length, mixture,
  probZero, purity, sliceAxes, sliceImage, twoOrMore,
} from './figures/noise.js'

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

const LESSON = 'noise_model'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (r, x, y, z) => {
  expect(r.x).toBeCloseTo(x, 9)
  expect(r.y).toBeCloseTo(y, 9)
  expect(r.z).toBeCloseTo(z, 9)
}

describe('NoiseModelChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(5)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<NoiseModelChapter page={i} />)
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
      // Read the figure bars only: the prose and the recap also say "Fig. 4".
      const { container, unmount } = render(<NoiseModelChapter page={i} />)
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
    const first = render(<NoiseModelChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<NoiseModelChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(10)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.chapter).toMatch(/NoiseModelChapter\.jsx/)
    expect(json.simulation.type).toBe('noise_model_lab')
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThanOrEqual(5)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('derives each Pauli rule as an average with the flipped vector', () => {
    const r = { x: 0.3, y: -0.4, z: 0.5 }
    const p = 0.2
    close(applyChannel('bit_flip', p, r), r.x, 0.6 * r.y, 0.6 * r.z)
    close(mixture(r, { x: r.x, y: -r.y, z: -r.z }, 1 - p), r.x, 0.6 * r.y, 0.6 * r.z)
    close(applyChannel('phase_flip', p, r), 0.6 * r.x, 0.6 * r.y, r.z)
    close(mixture(r, { x: -r.x, y: -r.y, z: r.z }, 1 - p), 0.6 * r.x, 0.6 * r.y, r.z)
    close(applyChannel('depolarizing', p, r), 0.8 * r.x, 0.8 * r.y, 0.8 * r.z)
  })

  it('mixes |0⟩ and |+⟩ to length 0.71 and purity 0.75', () => {
    const m = mixture(NAMED_STATES['|0>'], NAMED_STATES['|+>'], 0.5)
    close(m, 0.5, 0, 0.5)
    expect(length(m)).toBeCloseTo(Math.SQRT1_2, 9)
    expect(purity(m)).toBeCloseTo(0.75, 9)
    expect(length(mixture(NAMED_STATES['|0>'], NAMED_STATES['|1>'], 0.5))).toBeCloseTo(0, 12)
  })

  it('hides a phase flip on |+⟩ from Z, and a Hadamard reveals it', () => {
    const r = applyChannel('phase_flip', 0.1, NAMED_STATES['|+>'])
    expect(probZero(r, 'Z')).toBeCloseTo(0.5, 12)
    expect(probZero(r, 'X')).toBeCloseTo(0.9, 12)
    // H swaps x and z and negates y.
    const afterH = { x: r.z, y: -r.y, z: r.x }
    expect(probZero(afterH, 'Z')).toBeCloseTo(0.9, 12)
    for (const p of [0, 0.3, 0.7, 1]) {
      expect(probZero(applyChannel('phase_flip', p, NAMED_STATES['|+>']), 'Z')).toBeCloseTo(0.5, 12)
      expect(probZero(applyChannel('bit_flip', p, NAMED_STATES['|0>']), 'X')).toBeCloseTo(0.5, 12)
    }
  })

  it('matches the worked examples on bit flip, depolarizing and damping', () => {
    close(applyChannel('bit_flip', 0.25, NAMED_STATES['|0>']), 0, 0, 0.5)
    close(applyChannel('bit_flip', 0.25, NAMED_STATES['|+>']), 1, 0, 0)
    expect(1 - probZero(applyChannel('bit_flip', 0.1, NAMED_STATES['|1>']), 'Z')).toBeCloseTo(0.9, 12)
    expect(length(applyChannel('depolarizing', 0.2, NAMED_STATES['|0>']))).toBeCloseTo(0.8, 12)
    expect(probZero(applyChannel('depolarizing', 0.2, NAMED_STATES['|0>']), 'Z')).toBeCloseTo(0.9, 12)
    close(applyChannel('amp_damping', 0.5, NAMED_STATES['|1>']), 0, 0, 0)
    close(applyChannel('amp_damping', 1, NAMED_STATES['|+>']), 0, 0, 1)
    expect(probZero(applyChannel('amp_damping', 0.75, NAMED_STATES['|1>']), 'Z')).toBeCloseTo(0.75, 12)
  })

  it('draws each channel slice with the semi-axes it prints', () => {
    for (const channel of ['bit_flip', 'phase_flip', 'depolarizing', 'amp_damping']) {
      const pts = sliceImage(channel, 0.3)
      const { ax, az, cz } = sliceAxes(channel, 0.3)
      expect(Math.max(...pts.map((r) => r.x))).toBeCloseTo(ax, 6)
      expect(Math.max(...pts.map((r) => r.z))).toBeCloseTo(cz + az, 2)
    }
  })

  it('turns T1 into a damping probability', () => {
    expect(dampingProbability(100, 100)).toBeCloseTo(1 - 1 / Math.E, 12)
    expect(dampingProbability(0.05, 100)).toBeCloseTo(0.0005, 6)
    expect(dampingProbability(10, 100)).toBeCloseTo(0.095, 3)
  })

  it('counts two or more errors in three qubits, with and without correlation', () => {
    const ind = twoOrMore(0.01, 0)
    expect(ind).toBeCloseTo(0.000298, 9)
    const cor = twoOrMore(0.01, 0.001)
    expect(cor).toBeCloseTo(0.0012977, 6)
    expect(cor / ind).toBeGreaterThan(4.3)
    expect(cor / ind).toBeLessThan(4.4)
    expect(twoOrMore(0.1, 0)).toBeCloseTo(0.028, 12)
  })
})
