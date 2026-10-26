/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Gate Sets and Decomposition.
 *
 * Two groups. The first pins every number the worked examples and captions
 * quote, on the same lib/quantum/decompose.js the figures and the lab use.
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
import GateDecompositionChapter from './GateDecompositionChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  GATES, GATE_345, zyz, deg, nativeSequence, rzSxForm, sequenceMatrix, globalPhase, pulseCount, fmtSequence,
  CONSTRUCTIONS, verifyConstruction, controlledCircuit, rz, maxDiff, cnotCount, SWAP, ISWAP, CNOT, CZ, ECR, MS, CH,
  SQRT_SWAP, gammaInvariant, gateCounts, TOFFOLI_CIRCUIT, unitaryParameters, twoQubitGateLowerBound, cnotLowerBound,
  qftTwoQubitGates, SK_EXPONENT, rossSelingerT, searchHT, rad, phaseDistance,
} from '../../lib/quantum/decompose.js'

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

const LESSON = 'gate_decomposition'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('GateDecompositionChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<GateDecompositionChapter page={i} />)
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
      const { container, unmount } = render(<GateDecompositionChapter page={i} />)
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
    const first = render(<GateDecompositionChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<GateDecompositionChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/projects/transpile-and-run-on-ibm"]')).not.toBeNull()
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
    expect(json.chapter).toMatch(/GateDecompositionChapter\.jsx/)
    expect(json.simulation.type).toBe('decomposition_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz drills agree with the module', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    const answers = json.quiz.filter((q) => q.drill).map((q) => q.drill.answer)
    expect(answers).toEqual([90, 3, 7, 15, 99.7])
    close(deg(zyz(GATES.H).gamma), 90)
    expect(cnotCount(SWAP)).toBe(3)
    expect(gateCounts(TOFFOLI_CIRCUIT).t).toBe(7)
    expect(unitaryParameters(2)).toBe(15)
    expect(rossSelingerT(1e-10)).toBeCloseTo(99.7, 1)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: H = e^{iπ/2} Ry(π/2) Rz(π); the (3, 4, 5) gate has γ = 106.26°, β = 90°, α = 45°; T has α = 22.5°', () => {
    const h = zyz(GATES.H)
    close(deg(h.alpha), 90)
    close(deg(h.beta), 0)
    close(deg(h.gamma), 90)
    close(Math.abs(deg(h.delta)), 180)
    const u = zyz(GATE_345)
    expect(deg(u.gamma)).toBeCloseTo(106.26, 2)
    expect(deg(Math.atan2(4, 3))).toBeCloseTo(53.13, 2)
    close(deg(u.beta), 90)
    close(deg(u.delta), 0)
    close(deg(u.alpha), 45)
    const t = zyz(GATES.T)
    close(deg(t.alpha), 22.5)
    close(deg(t.beta), 45)
  })

  it('part 02: H = e^{iπ/4} rz(π/2) sx rz(π/2), one pulse; the (3, 4, 5) gate is rz(0) sx rz(−73.74°) sx rz(−90°); T no pulse', () => {
    const seq = nativeSequence(GATES.H)
    expect(fmtSequence(seq)).toBe('rz(90.0°) sx rz(90.0°)')
    close(deg(globalPhase(GATES.H, sequenceMatrix(seq)).phi), 45)
    expect(pulseCount(seq)).toBe(1)
    const five = rzSxForm(GATE_345)
    expect(deg(five[2].t)).toBeCloseTo(-73.74, 2)
    close(deg(five[4].t), -90)
    expect(pulseCount(nativeSequence(GATE_345))).toBe(2)
    expect(pulseCount(nativeSequence(GATES.T))).toBe(0)
  })

  it('part 03: CZ 1 CNOT, SWAP 3, controlled-S 2 by ABC with A = Rz(π/2), controlled-H 1', () => {
    const by = (id) => verifyConstruction(CONSTRUCTIONS.find((c) => c.id === id))
    expect(by('cz')).toMatchObject({ cnot: 1, ok: true })
    expect(by('swap')).toMatchObject({ cnot: 3, ok: true })
    expect(by('cs')).toMatchObject({ cnot: 2, oneQubit: 4, ok: true })
    expect(by('ch')).toMatchObject({ cnot: 1, ok: true })
    const { parts } = controlledCircuit(GATES.S)
    expect(maxDiff(parts.A, rz(Math.PI / 2))).toBeLessThan(1e-12)
    close(deg(parts.alpha), 45)
  })

  it('part 04: one CNOT for CNOT, CZ, ECR, MS, CH; two for iSWAP; three for SWAP and √SWAP; Tr γ(SWAP) = ±4i', () => {
    for (const U of [CNOT, CZ, ECR, MS, CH]) expect(cnotCount(U)).toBe(1)
    expect(cnotCount(ISWAP)).toBe(2)
    expect(cnotCount(SWAP)).toBe(3)
    expect(cnotCount(SQRT_SWAP)).toBe(3)
    const tr = gammaInvariant(SWAP).trace
    close(tr[0], 0)
    close(Math.abs(tr[1]), 4)
  })

  it('part 05: 6 CNOTs, 7 T, 15 gates; 100 Toffolis are 600 CNOTs and 700 T', () => {
    expect(gateCounts(TOFFOLI_CIRCUIT)).toEqual({ cnot: 6, t: 7, oneQubit: 9, total: 15 })
    expect(verifyConstruction(CONSTRUCTIONS.find((c) => c.id === 'toffoli')).ok).toBe(true)
    expect(100 * gateCounts(TOFFOLI_CIRCUIT).cnot).toBe(600)
    expect(100 * gateCounts(TOFFOLI_CIRCUIT).t).toBe(700)
  })

  it('part 06: 15, 63 and 1,048,575 parameters; 69,905 gates and 262,137 CNOTs at n = 10; 14 CNOTs at n = 3; QFT 45', () => {
    expect(unitaryParameters(2)).toBe(15)
    expect(unitaryParameters(3)).toBe(63)
    expect(unitaryParameters(10)).toBe(1048575)
    expect(twoQubitGateLowerBound(10)).toBe(69905)
    expect((4 ** 10 - 30 - 1) / 4).toBe(262136.25)
    expect(cnotLowerBound(10)).toBe(262137)
    expect(cnotLowerBound(3)).toBe(14)
    expect(cnotLowerBound(2)).toBe(3)
    expect(qftTwoQubitGates(10)).toBe(45)
  })

  it('part 07: brute force for Rz(22.5°) gives 0.196 to length 10, 0.158 at 11, 0.056 at 19; about 15,000 words of length 20', () => {
    const rows = searchHT(rz(rad(22.5)), 20)
    expect(rows[10].err).toBeCloseTo(0.196, 3)
    expect(rows[11].err).toBeCloseTo(0.158, 3)
    expect(rows[19].err).toBeCloseTo(0.056, 3)
    expect(rows[20].tried).toBe(15309)
    expect(phaseDistance(rz(Math.PI / 4), GATES.T)).toBeLessThan(1e-7)
  })

  it('part 07: c ≈ 3.97; 3 log2(10¹⁰) ≈ 99.7; 33.2^3.97 ≈ 1.1 million', () => {
    expect(SK_EXPONENT).toBeCloseTo(3.97, 2)
    expect(rossSelingerT(1e-10)).toBeCloseTo(99.7, 1)
    expect(Math.log2(1e10) ** SK_EXPONENT / 1e6).toBeCloseTo(1.1, 1)
  })
})
