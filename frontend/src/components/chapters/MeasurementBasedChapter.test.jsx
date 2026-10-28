/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Cluster States and MBQC.
 *
 * Two groups. The first pins every number the worked examples and captions
 * quote, on the same lib/quantum/mbqc.js the figures and the lab draw from.
 * The second is the ordinary chapter invariants: every page renders with no
 * em dash, figures are numbered across the whole chapter, the registry and
 * the page list agree, and the JSON keeps what the practice page needs.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MeasurementBasedChapter from './MeasurementBasedChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  deg, KET, linearEdges, gridEdges, graphState, expectPauli, stabilizerOf, stabilizerLabel, fidelity,
  oneBit, blochOfKet, runWire, wireUnitary, apply2, allPatterns, worstFidelity, meanFidelity,
  runBond, carve, carveMany, fmtDeg,
} from '../../lib/quantum/mbqc.js'
import { seededRng } from '../../lib/quantum/densityMatrix.js'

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

const LESSON = 'measurement_based_computing'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('MeasurementBasedChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<MeasurementBasedChapter page={i} />)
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
      const { container, unmount } = render(<MeasurementBasedChapter page={i} />)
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
    const first = render(<MeasurementBasedChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<MeasurementBasedChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.innerHTML).toContain('/projects/cluster-state-mbqc')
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
    expect(json.chapter).toMatch(/MeasurementBasedChapter\.jsx/)
    expect(json.simulation.type).toBe('cluster_state_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz drills agree with the simulator', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    const answers = json.quiz.filter((q) => q.drill).map((q) => q.drill.answer)
    expect(answers).toEqual([5, 7, 0.5, -60, 4])
    expect(gridEdges(2, 3)).toHaveLength(7)
    close(oneBit(KET.plus, deg(37), 0).prob, 0.5)
    expect(carve(6, gridEdges(2, 3), 1, 0).edgesLeft).toBe(4)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: the two-qubit cluster, 7 CZs for 2 × 3, 4 for a line of 5, 12 for 3 × 3', () => {
    const g = graphState(2, [[0, 1]])
    expect(g.amp.map((c) => c[0])).toEqual([0.5, 0.5, 0.5, -0.5].map((x) => expect.closeTo(x, 12)))
    expect(gridEdges(2, 3)).toHaveLength(7)
    expect(linearEdges(5)).toHaveLength(4)
    expect(gridEdges(3, 3)).toHaveLength(12)
    close(fidelity(graphState(6, gridEdges(2, 3)).amp, graphState(6, gridEdges(2, 3), {}, [3, 1, 6, 0, 5, 2, 4]).amp), 1)
  })

  it('part 02: K1 = X1 Z2 on two qubits, K2 = Z1 X2 Z3 on a line of 3, ⟨K_a⟩ = 1 on the grid', () => {
    close(expectPauli(graphState(2, [[0, 1]]), { 0: 'X', 1: 'Z' }), 1)
    expect(stabilizerLabel(linearEdges(3), 1)).toBe('X2 Z1 Z3')
    const edges = gridEdges(2, 3)
    const g = graphState(6, edges)
    for (let a = 0; a < 6; a += 1) {
      close(expectPauli(g, stabilizerOf(edges, a)), 1)
      close(expectPauli(g, { [a]: 'X' }), 0)
    }
    expect(2 ** 6).toBe(64)
  })

  it('part 03: |+⟩ at 90° gives |−i⟩ for 0 and |+i⟩ for 1, each ½; θ = 0 gives X^m H', () => {
    const r0 = oneBit(KET.plus, deg(90), 0)
    const r1 = oneBit(KET.plus, deg(90), 1)
    close(blochOfKet(r0.out).y, -1)
    close(blochOfKet(r1.out).y, 1)
    close(r0.prob, 0.5)
    close(r1.prob, 0.5)
    close(blochOfKet(oneBit(KET.zero, 0, 0).out).x, 1)
  })

  it('part 04: |0⟩, 0° then 90°, first outcome 1: measure at −90°, fidelity 1, unadapted 0', () => {
    const angles = [0, deg(90)]
    const on = runWire({ input: KET.zero, angles, pick: [1, 0] })
    expect(on.steps[0].after).toEqual({ x: 1, z: 0 })
    expect(fmtDeg(on.steps[1].used)).toBe('−90°')
    close(on.fidelity, 1)
    close(blochOfKet(on.target).y, -1)
    close(runWire({ input: KET.zero, angles, pick: [1, 0], adapt: false }).fidelity, 0)
  })

  it('part 04 self check: frame X Z, outcome 0 leaves X Z', () => {
    // Start a wire whose first two outcomes put the frame at x = 1, z = 1.
    const r = runWire({ input: KET.zero, angles: [0, 0, deg(60)], pick: [1, 1, 0] })
    expect(r.steps[1].after).toEqual({ x: 1, z: 1 })
    expect(fmtDeg(r.steps[2].used)).toBe('−60°')
    expect(r.steps[2].after).toEqual({ x: 1, z: 1 })
  })

  it('part 05: the Hadamard on |+⟩ with pattern 0100, all 16 patterns, unadapted 8 of 16 fail', () => {
    const angles = [90, 90, 90, 0].map(deg)
    close(blochOfKet(apply2(wireUnitary(angles), KET.plus)).z, 1)
    const r = runWire({ input: KET.plus, angles, pick: [0, 1, 0, 0] })
    expect(r.steps.map((s) => fmtDeg(s.used))).toEqual(['90°', '90°', '−90°', '0°'])
    expect(r.steps.map((s) => s.after)).toEqual([{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 0, z: 1 }, { x: 1, z: 0 }])
    close(r.fidelity, 1)
    close(worstFidelity({ input: KET.plus, angles }), 1)
    const off = allPatterns(4).map((pick) => runWire({ input: KET.plus, angles, pick, adapt: false }).fidelity)
    expect(off.filter((f) => f < 1e-9)).toHaveLength(8)
    close(meanFidelity({ input: KET.plus, angles, adapt: false }), 0.5)
    close(fidelity(apply2(wireUnitary([0, 0]), KET.plusI), KET.plusI), 1)
  })

  it('part 06: |0⟩|0⟩ at 0°, outcomes (1, 0): X on 2, Z on 4, concurrence 1; |+⟩|+⟩ gives 0', () => {
    const r = runBond({ inputs: [KET.zero, KET.zero], angles: [0, 0], pick: [1, 0] })
    expect(r.byproducts).toEqual([{ x: 1, z: 0 }, { x: 0, z: 1 }])
    close(r.fidelity, 1)
    close(r.concurrence, 1)
    close(runBond({ inputs: [KET.plus, KET.plus], angles: [0, 0], pick: [0, 0] }).concurrence, 0)
  })

  it('part 07: Z on qubit 2 of the 2 × 3 grid leaves a five-qubit line; the L-shape leaves 4 bonds', () => {
    for (const m of [0, 1]) {
      const r = carve(6, gridEdges(2, 3), 1, m)
      close(r.prob, 0.5)
      close(r.fidelity, 1)
      expect(r.edgesLeft).toBe(4)
    }
    const l = carveMany(9, gridEdges(3, 3), [1, 2, 4, 5], seededRng(1))
    expect(l.qubits.map((q) => q + 1)).toEqual([1, 4, 7, 8, 9])
    expect(l.edges).toHaveLength(4)
    close(l.fidelity, 1)
  })
})
