/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at OpenQASM and Qiskit.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs. The second pins every number the prose, the worked examples and
 * the self checks quote, on lib/programming/qasm.js and on the real program
 * outputs in qasmListings.json (which backend/tests/test_qasm_listings.py
 * re-runs in the sandbox).
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QasmQiskitChapter from './QasmQiskitChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  parseQasm2, probabilities, oneGate, depth, countOps, routeOnLine, rxP0, rxAngleFor, countSpread,
  parseSeedCounts, BELL, GHZ_FAN, GHZ_CHAIN,
} from '../../lib/programming/qasm.js'
import LISTINGS from '../../lib/programming/qasmListings.json'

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

const LESSON = 'qasm_and_qiskit'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const keys = (p) => Object.keys(p).sort()

describe('QasmQiskitChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QasmQiskitChapter page={i} />)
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
      const { container, unmount } = render(<QasmQiskitChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('shows all eleven programs with their real output, each once', () => {
    const pages = chapterPagesFor(LESSON)
    const outputs = []
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QasmQiskitChapter page={i} />)
      outputs.push(...[...container.querySelectorAll('.chapter-code-output code')].map((el) => el.textContent))
      unmount()
    }
    const want = Object.values(LISTINGS).map((l) => l.output.replace(/\n$/, '')).sort()
    expect(outputs.sort()).toEqual(want)
  })

  it('puts the cover on the first page and the exit panel, pointing on to QuTiP, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<QasmQiskitChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<QasmQiskitChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/qutip_simulations"]')).not.toBeNull()
    expect(last.container.textContent).toContain('arXiv:1707.03429')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(9)
  })

  it('keeps the JSON to what the practice page needs, with five exercises', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/QasmQiskitChapter\.jsx/)
    expect(json.simulation.type).toBe('code_exercise_lab')
    expect(json.simulation.exercises).toHaveLength(5)
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys and exercise targets agree with the module', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    const quiz = json.quiz
    expect(keys(probabilities(oneGate('x', 0)))).toEqual([quiz[1].answer])
    expect(Math.round(countSpread(0.5, 1000))).toBe(16)
    expect(quiz[4].answer).toBe('About 16')
    close(rxP0(Math.PI / 2), Number(quiz[5].answer))
    expect(1 + 3 * routeOnLine({ ...GHZ_FAN, ops: [GHZ_FAN.ops[2]] }).swaps).toBe(Number(quiz[6].answer))
    const ex = Object.fromEntries(json.simulation.exercises.map((e) => [e.id, e]))
    expect(keys(probabilities(oneGate('x', 2, 3)))).toEqual([ex.bit_order.expect[0].split(' ')[0]])
    close(rxP0(rxAngleFor(0.25)), 0.25)
    expect(ex.route_on_a_line.expect).toEqual([`cx ${routeOnLine(GHZ_CHAIN).totalCx}`])
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 4 × 5 = 20 converters against 4 + 5 = 9', () => {
    expect(4 * 5).toBe(20)
    expect(4 + 5).toBe(9)
  })

  it('part 02: nine lines, five operations, four that change a qubit; 2 qubits and 2 bits', () => {
    expect(LISTINGS.bell_qasm2.code.match(/BELL = """([\s\S]*?)"""/)[1].trim().split('\n')).toHaveLength(9)
    expect(BELL.ops).toHaveLength(5)
    expect(BELL.ops.filter((o) => o.name !== 'barrier')).toHaveLength(4)
    expect(LISTINGS.bell_qasm2.output.startsWith('2 2\n')).toBe(true)
    const worked = parseQasm2('OPENQASM 2.0;\ninclude "qelib1.inc";\nqreg q[2];\ncreg c[2];\nx q[1];\nmeasure q[1] -> c[1];')
    expect(worked.ops).toHaveLength(2)
    expect(keys(probabilities(worked))).toEqual(['10'])
  })

  it('part 03: OpenQASM 3 writes the measurement as an assignment', () => {
    expect(LISTINGS.bell_qasm3.output).toContain('OPENQASM 3.0;')
    expect(LISTINGS.bell_qasm3.output).toContain('qubit[2] q;')
    expect(LISTINGS.bell_qasm3.output).toContain('c[0] = measure q[0];')
  })

  it('part 04: dumps gives the part 02 program; the round trip is True; Bell size 4 depth 3; the worked circuit size 5 depth 3', () => {
    expect(LISTINGS.bell_qiskit.output.trim()).toBe(LISTINGS.bell_qasm2.code.match(/BELL = """([\s\S]*?)"""/)[1].trim())
    expect(LISTINGS.roundtrip.output.startsWith('True\n')).toBe(true)
    const noBarrier = { ...BELL, ops: BELL.ops.filter((o) => o.name !== 'barrier') }
    expect(noBarrier.ops).toHaveLength(4)
    expect(depth(noBarrier)).toBe(3)
    const worked = {
      qubits: 2, clbits: 2, qreg: 'q', creg: 'c',
      ops: [
        { name: 'h', params: [], qubits: [0], clbits: [] },
        { name: 'x', params: [], qubits: [1], clbits: [] },
        { name: 'cx', params: [], qubits: [0, 1], clbits: [] },
        { name: 'measure', params: [], qubits: [0], clbits: [0] },
        { name: 'measure', params: [], qubits: [1], clbits: [1] },
      ],
    }
    expect(worked.ops).toHaveLength(5)
    expect(depth(worked)).toBe(3)
    const three = { qubits: 3, clbits: 0, ops: [0, 1, 2].map((q) => ({ name: 'h', params: [], qubits: [q], clbits: [] })) }
    expect(depth(three)).toBe(1)
    expect(countOps(three)).toEqual({ h: 3 })
  })

  it('part 05: Bell 00 and 11 at 0.5; X on qubit 0 prints 01; 110 and 010; 1001; 30 qubits about a billion amplitudes', () => {
    const p = probabilities(BELL)
    close(p['00'], 0.5)
    close(p['11'], 0.5)
    expect(keys(probabilities(oneGate('x', 0)))).toEqual(['01'])
    expect(keys(probabilities(oneGate('x', 1, 3)))).toEqual(['010'])
    const both = { qubits: 4, clbits: 0, ops: [0, 3].map((q) => ({ name: 'x', params: [], qubits: [q], clbits: [] })) }
    expect(keys(probabilities(both))).toEqual(['1001'])
    expect(2 ** 30).toBeGreaterThan(1e9)
    expect(2 ** 30).toBeLessThan(1.1e9)
  })

  it('part 06: 489 and 511; spread 15.8; 468 to 532; seeds 482, 514, 497; 489 is 0.7 spreads; 10,000 shots for a spread of 50', () => {
    expect(LISTINGS.shots.output.trim()).toBe("{'00': 489, '11': 511}")
    const s = countSpread(0.5, 1000)
    close(s, 15.8, 1)
    expect(Math.round(500 - 2 * s)).toBe(468)
    expect(Math.round(500 + 2 * s)).toBe(532)
    expect(parseSeedCounts(LISTINGS.shots_noise.output).map((r) => r.count)).toEqual([482, 514, 497])
    close(11 / s, 0.7, 1)
    close((2 * s) / 1000, 0.032, 3)
    close(countSpread(0.5, 10000), 50)
    expect(100 / s).toBeGreaterThan(6)
  })

  it('part 07: 1, 0.75, 0.5, 0; θ for P(0) = 0.9 is 0.6435 rad, about 36.9°', () => {
    ;[[0, 1], [Math.PI / 3, 0.75], [Math.PI / 2, 0.5], [Math.PI, 0]].forEach(([t, p]) => close(rxP0(t), p))
    close(Math.sqrt(0.9), 0.9487, 4)
    close(Math.acos(Math.sqrt(0.9)), 0.3218, 4)
    close(rxAngleFor(0.9), 0.6435, 4)
    close((rxAngleFor(0.9) * 180) / Math.PI, 36.9, 1)
  })

  it('part 08: fan 2 to 5 CX and depth 3 to 8; chain 2; cx(0, 3) on four qubits is 7 CX', () => {
    expect(routeOnLine(GHZ_FAN).totalCx).toBe(5)
    expect(routeOnLine(GHZ_CHAIN).totalCx).toBe(2)
    expect(LISTINGS.transpile.output).toContain('after  8')
    expect(LISTINGS.transpile.output).toContain("'rz': 2")
    expect(LISTINGS.transpile.output).toContain("'sx': 1")
    const far = { qubits: 4, clbits: 0, ops: [{ name: 'cx', params: [], qubits: [0, 3], clbits: [] }] }
    expect(routeOnLine(far)).toEqual({ cx: 1, swaps: 2, totalCx: 7 })
  })
})
