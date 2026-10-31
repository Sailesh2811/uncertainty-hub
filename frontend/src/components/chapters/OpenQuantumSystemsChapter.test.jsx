/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Open Quantum Systems.
 *
 * Two groups. The first pins every number the worked examples, self checks,
 * captions and recap quote, on the same lib/qm/openSystems.js the figures and
 * the lab draw from. The second is the ordinary chapter invariants: every
 * page renders with no em dash, figures are numbered across the whole
 * chapter, the registry and the page list agree, and the JSON keeps what the
 * practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import OpenQuantumSystemsChapter from './OpenQuantumSystemsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  angular, deg, STARTS, rhoOf, relaxedPurity, freeDecay, purityOfBloch, excitedOf, entangleWithEnvironment,
  coherenceAfter, coherenceSmallAngle, lindbladParts, qubitModel, t2Of, tphiOf, evolve, ramseyP1, t2Star,
  ramseyEnvelope, echoEnvelope, steadyExcited, steadyState, excitedPopulation, ratioOf,
} from '../../lib/qm/openSystems.js'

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

globalThis.ResizeObserver = globalThis.ResizeObserver || class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const LESSON = 'open_quantum_systems'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const to3 = (v) => Number(v.toFixed(3))

describe('OpenQuantumSystemsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<OpenQuantumSystemsChapter page={i} />)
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
      const { container, unmount } = render(<OpenQuantumSystemsChapter page={i} />)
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
    const first = render(<OpenQuantumSystemsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<OpenQuantumSystemsChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/bell_inequalities"]')).not.toBeNull()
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
    expect(json.chapter).toMatch(/OpenQuantumSystemsChapter\.jsx/)
    expect(json.simulation.type).toBe('lindblad_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the physics module', () => {
    close(entangleWithEnvironment(deg(60)).coherence, 0.25)
    close(t2Of(100, 200), 100)
    close(lindbladParts(rhoOf(STARTS.one.bloch), qubitModel({ T1: 50 })).total[1][1][0], -0.02)
    expect(steadyExcited({ T1: 20, omega: 1e4 })).toBeCloseTo(0.5, 6)
    expect(to3(relaxedPurity(50, 50))).toBe(0.535)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: P(1) 0.368 and purity 0.535 after 50 µs at T1 = 50 µs', () => {
    const r = freeDecay(STARTS.one.bloch, 50, { T1: 50 })
    expect(to3(excitedOf(r))).toBe(0.368)
    expect(to3(1 - excitedOf(r))).toBe(0.632)
    expect(to3(purityOfBloch(r))).toBe(0.535)
    // Purity is ½ at the centre and 1 again at |0⟩.
    close(relaxedPurity(50 * Math.log(2), 50), 0.5)
    expect(relaxedPurity(5000, 50)).toBeCloseTo(1, 9)
  })

  it('part 02: 60° gives 0.25 and 0.625; 90° gives 0 and 0.5; 30° gives 0.433 and 0.875', () => {
    const a = entangleWithEnvironment(deg(60))
    close(a.overlap, 0.5)
    close(a.coherence, 0.25)
    close(a.purity, 0.625)
    const b = entangleWithEnvironment(deg(90))
    close(b.coherence, 0)
    close(b.purity, 0.5)
    const c = entangleWithEnvironment(deg(30))
    expect(to3(c.coherence)).toBe(0.433)
    close(c.purity, 0.875)
  })

  it('part 03: 100 kicks of 10° leave 0.108, the small-angle form 0.109', () => {
    expect(Math.cos(deg(10))).toBeCloseTo(0.98481, 5)
    expect(to3(2 * coherenceAfter(100, deg(10)))).toBe(0.216)
    expect(to3(coherenceAfter(100, deg(10)))).toBe(0.108)
    expect((100 * deg(10) ** 2) / 2).toBeCloseTo(1.52, 2)
    expect(to3(coherenceSmallAngle(100, deg(10)))).toBe(0.109)
  })

  it('part 04: |1⟩ relaxes at 0.02 per µs; |+⟩ loses coherence at 0.01 per µs', () => {
    const p = lindbladParts(rhoOf(STARTS.one.bloch), qubitModel({ T1: 50 }))
    close(p.jump[0][0][0], 0.02)
    close(p.noJump[1][1][0], -0.02)
    close(p.total[0][0][0], 0.02)
    const q = lindbladParts(rhoOf(STARTS.plus.bloch), qubitModel({ T1: 50, Tphi: 100 }))
    close(q.total[0][1][0], -0.01)
  })

  it('part 05: T2 = 100 µs, 200 µs with no dephasing, Tφ = 267 µs for T1 80 and T2 100', () => {
    close(t2Of(100, 200), 100)
    close(t2Of(100, Infinity), 200)
    expect(Math.round(tphiOf(80, 100))).toBe(267)
    close(1 / 100 - 1 / 160, 0.00375)
  })

  it('part 06: P1 0.059 at 5 µs and 0.889 at 10 µs; T2* = 17.0 µs; Ramsey and echo agree with no spread', () => {
    const opts = { T2: 40, delta: angular(0.1) }
    close(angular(0.1) * 5, Math.PI)
    expect(to3(Math.exp(-5 / 40))).toBe(0.882)
    expect(to3(ramseyP1(5, opts))).toBe(0.059)
    expect(to3(ramseyP1(10, opts))).toBe(0.889)
    expect(t2Star(40, angular(0.01)).toFixed(1)).toBe('17.0')
    close(ramseyEnvelope(13, 40, 0), echoEnvelope(13, 40))
  })

  it('part 07: Ω = 1/T1 gives 1/3; strong drive gives ½; 5 GHz at 50 mK gives 0.0082; RK4 matches to 1e-7', () => {
    close(steadyExcited({ T1: 10, omega: 0.1 }), 1 / 3)
    close(excitedOf(steadyState(qubitModel({ T1: 10, omega: 0.1 }))), 1 / 3)
    close(0.1 ** 2 * (10 / 20), 0.005)
    close(1 / 20 ** 2, 0.0025)
    expect(ratioOf(5e9, 0.05).toFixed(2)).toBe('4.80')
    expect(excitedPopulation(5e9, 0.05).toFixed(4)).toBe('0.0082')
    const opts = { T1: 50, Tphi: 100, delta: angular(0.05) }
    const run = evolve(STARTS.plus.bloch, qubitModel(opts), 100, 0.05, 2000)
    const end = run[run.length - 1].r
    const exact = freeDecay(STARTS.plus.bloch, 100, opts)
    for (const k of ['x', 'y', 'z']) expect(Math.abs(end[k] - exact[k])).toBeLessThan(1e-7)
  })

  it('part 08: T1 = 60 µs and T2 = 60 µs give Tφ = 120 µs', () => {
    close(tphiOf(60, 60), 120, 6)
  })
})
