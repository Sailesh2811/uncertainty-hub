/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Simulating Quantum Systems in QuTiP.
 *
 * Three groups. The first holds every program's printed output (pasted from
 * the sandboxed worker running QuTiP 5.3) to the closed forms in
 * lib/programming/qutipChecks.js, and the worked examples and quiz keys to
 * the same module. The second is the ordinary chapter invariants. The third
 * holds the JSON to what the practice page and the code lab need.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, vi } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  qubitEnergies, groundWeightOn1, rabiP1, rabiContrast, firstPeak, plusExcited, plusCoherence, t2Of,
  cavityMeanN, poissonTail, truncatedCoherentMeanN, jcExcited, jcExcitedTruncated, r3,
} from '../../lib/programming/qutipChecks.js'

vi.mock('@monaco-editor/react', () => ({ default: () => null }))

const { default: QutipChapter } = await import('./QutipChapter.jsx')
const { LISTINGS } = await import('../../lib/programming/qutipListings.js')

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

const LESSON = 'qutip_simulations'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

/** The printed lines of a listing, each a parsed list or the raw words. */
const lines = (key) => LISTINGS[key].output.trim().split('\n')
const list = (line) => JSON.parse(line)
const om = 2 * Math.PI

describe('every program prints what the closed form predicts', () => {
  it('kets and operators: dims, shapes, ⟨Z⟩ in |0⟩ and |+⟩, ⟨X⟩ in |+⟩', () => {
    expect(lines('qobj')).toEqual(['[[2], [1]] (2, 1)', '(1, 2)', '(2, 2) True', '1.0', '0.0', '1.0'])
  })

  it('two qubits: ⟨Z ⊗ I⟩ = 1, ⟨I ⊗ Z⟩ = −1 for |01⟩, half a Bell pair is I/2 with 1 bit', () => {
    const out = lines('tensor')
    expect(out[0]).toBe('[[2, 2], [1]]')
    expect(out[1]).toBe('1.0 -1.0')
    expect(list(out[2])).toEqual([[0.5, 0], [0, 0.5]])
    expect(Number(out[3])).toBe(-(0.5 * Math.log2(0.5)) * 2)
  })

  it('levels: Δ = 3, Ω = 4 give ∓2.5, a gap of 5 and 0.8 of |1⟩ in the ground state', () => {
    const out = lines('levels')
    expect(list(out[0])).toEqual(qubitEnergies(3, 4).map(r3))
    expect(Number(out[1])).toBe(r3(qubitEnergies(3, 4)[1] - qubitEnergies(3, 4)[0]))
    expect(Number(out[2])).toBe(r3(groundWeightOn1(3, 4)))
  })

  it('rabi: Ω = 2π on resonance gives sin²(Ωt/2) at quarter periods', () => {
    expect(list(lines('rabi')[0])).toEqual([0, 0.25, 0.5, 0.75, 1].map((t) => r3(rabiP1(t, om))))
  })

  it('which way is down: destroy(2) lowers |1⟩ to |0⟩, sigmam() raises |0⟩ to |1⟩', () => {
    expect(lines('lowering').map(list)).toEqual([[1, 0], [0, 0], [0, 1]])
  })

  it('t1 and t2: from |+⟩ with T1 = 10, Tφ = 20, P(1) and ⟨X⟩ at 0, 10, 20', () => {
    const [p, x] = lines('decay').map(list)
    expect(p).toEqual([0, 10, 20].map((t) => r3(plusExcited(t, 10))))
    expect(x).toEqual([0, 10, 20].map((t) => r3(plusCoherence(t, 10, 20))))
    expect(t2Of(10, 20)).toBeCloseTo(10, 12)
  })

  it('a leaky cavity: ⟨n⟩ = 4 exp(−0.5t) at 0, 1, 2, 4', () => {
    expect(list(lines('cavity')[0])).toEqual([0, 1, 2, 4].map((t) => r3(cavityMeanN(2, 0.5, t))))
  })

  it('how many levels: qt.coherent(N, 2) for N = 3, 5, 10, 20', () => {
    const out = lines('truncation').map((l) => l.split(' ').map(Number))
    for (const [N, v] of out) expect(v).toBe(r3(truncatedCoherentMeanN(N, 2)))
    expect(out.map(([N]) => N)).toEqual([3, 5, 10, 20])
  })

  it('vacuum Rabi: P(e) = cos²(gt) and ⟨n⟩ = 1 − P(e), g = 2π × 0.25', () => {
    const g = om * 0.25
    const [pe, n] = lines('jc').map(list)
    const ts = [0, 0.5, 1, 1.5, 2]
    expect(pe).toEqual(ts.map((t) => r3(jcExcited(t, g))))
    expect(n).toEqual(ts.map((t) => r3(1 - jcExcited(t, g))))
  })

  it('convergence check: one photon at t = 0.5 is frozen at N = 2 and 0.197 from N = 3 on', () => {
    const g = om * 0.25
    for (const l of lines('convergence')) {
      const [N, v] = l.split(' ').map(Number)
      expect(v).toBe(r3(jcExcitedTruncated(0.5, g, 1, N)))
    }
  })
})

describe('the numbers the prose and worked examples quote', () => {
  it('part 04: Δ = Ω peaks at 0.5 at t = 0.354; Ω = π first reaches 1 at t = 1', () => {
    expect(r3(firstPeak(om, om))).toBe(0.354)
    expect(rabiContrast(om, om)).toBeCloseTo(0.5, 12)
    expect(r3(Math.hypot(om, om))).toBe(8.886)
    expect(firstPeak(Math.PI)).toBeCloseTo(1, 12)
  })

  it('part 05: without dephasing T2 = 2T1, so ⟨X⟩ at t = 20 is 0.368 for T1 = 10, and at t = 100 for T1 = 50', () => {
    expect(r3(plusCoherence(20, 10, Infinity))).toBe(0.368)
    expect(r3(plusCoherence(100, 50, Infinity))).toBe(0.368)
  })

  it('part 06: Poisson weight 0.371 past N = 5 and under 1e-4 past N = 15; half-life ln 2 / κ = 1.386', () => {
    expect(r3(poissonTail(2, 5))).toBe(0.371)
    expect(poissonTail(2, 15)).toBeLessThan(1e-4)
    expect(r3(Math.log(2) / 0.5)).toBe(1.386)
  })

  it('part 07: doubling g puts the excitation in the cavity at t = 0.5', () => {
    expect(jcExcited(0.5, om * 0.5)).toBeCloseTo(0, 12)
  })

  it('part 08: a 5 MHz drive is Ω = 31.4 per microsecond', () => {
    expect(Math.round(2 * Math.PI * 5 * 10) / 10).toBe(31.4)
  })
})

describe('QutipChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QutipChapter page={i} />)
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
      const { container, unmount } = render(<QutipChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(6)
  })

  it('shows each program with its output as code', () => {
    const pages = chapterPagesFor(LESSON)
    let listings = 0
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QutipChapter page={i} />)
      listings += container.querySelectorAll('.chapter-code').length
      unmount()
    }
    expect(listings).toBe(Object.keys(LISTINGS).length)
  })

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<QutipChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<QutipChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/cirq_and_pennylane"]')).not.toBeNull()
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(9)
  })
})

describe('the lesson JSON', () => {
  const json = JSON.parse(readFileSync(contentPath(), 'utf8'))

  it('keeps to what the practice page and the code lab need', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/QutipChapter\.jsx/)
    expect(json.simulation.type).toBe('code_exercise_lab')
    expect(json.simulation.exercises).toHaveLength(5)
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('every exercise expects what the matching closed form gives', () => {
    const ex = Object.fromEntries(json.simulation.exercises.map((e) => [e.id, e]))
    expect(ex.qubit_levels.expect[0]).toBe(JSON.stringify(qubitEnergies(3, 4).map(r3)).replace(/,/g, ', '))
    expect(ex.rabi.expect[0]).toBe('[0.0, 0.5, 1.0, 0.5, 0.0]')
    expect([0, 0.25, 0.5, 0.75, 1].map((t) => r3(rabiP1(t, om)))).toEqual([0, 0.5, 1, 0.5, 0])
    expect(ex.t1_decay.expect[0]).toBe('[1.0, 0.368, 0.135]')
    expect([0, 10, 20].map((t) => r3(Math.exp(-t / 10)))).toEqual([1, 0.368, 0.135])
    expect(ex.cavity_truncation.expect[0]).toBe(`5 ${r3(truncatedCoherentMeanN(5, 2))}`)
  })

  it('the quiz keys agree with the module', () => {
    const q = json.quiz
    expect(q[1].answer).toBe(String(qubitEnergies(3, 4)[1] - qubitEnergies(3, 4)[0]))
    expect(q[2].answer).toBe(String(firstPeak(om)))
    expect(q[4].answer).toBe(String(t2Of(10, 20)))
    expect(q[5].answer).toContain(String(r3(cavityMeanN(2, 0.5, 2))).slice(0, 4))
    expect(jcExcitedTruncated(1, om * 0.25, 1, 2)).toBe(1)
  })

  it('every guided experiment quotes numbers the module gives', () => {
    const steps = json.guided_experiments.map((g) => g.steps.join(' ')).join(' ')
    expect(steps).toContain(String(r3(firstPeak(om, om))))
    expect(steps).toContain(String(r3(truncatedCoherentMeanN(10, 2))))
    expect(steps).toContain(String(r3(truncatedCoherentMeanN(5, 2))))
    expect(steps).toContain(String(r3(truncatedCoherentMeanN(3, 2))))
  })
})
