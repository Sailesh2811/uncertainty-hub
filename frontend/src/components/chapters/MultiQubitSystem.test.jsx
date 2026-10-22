/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at the first intermediate chapter.
 *
 * The assertions below differ in kind from chapters 2 to 5. Those chapters
 * owned their arithmetic, so their tests pinned the arithmetic. This one runs
 * on lib/quantum/simulator.js, which has its own suite, so there is no point
 * re-testing gate application here. What is worth testing is the glue and the
 * claims: that registerMath reads the simulator's output the way the figures
 * assume, and that every number the prose quotes at the reader is the number
 * the engine actually produces.
 *
 * The bit ordering test is the one that would otherwise bite hardest, and it
 * caught a real mistake while this chapter was being written. The engine is
 * little-endian and the first draft assumed the opposite; every figure still
 * rendered and every label was reversed. Part 01 now states the engine's
 * convention and warns that the beginner chapters used the other one.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as renderBare, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MultiQubitSystem from './MultiQubitSystem.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { concurrence } from './figures/twoQubitMath.js'
import { simulate } from '../../lib/quantum/simulator.js'
import { presetCircuit } from '../simulators/multiQubitPresets.js'
import {
  circuitOf, run, labelOf, labelPos, bitOf, populated, allStates,
  entanglementProfile, collapseOn, bytesFor, humanBytes,
} from './figures/registerMath.js'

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

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'multi_qubit_system.json',
)

// Chapters name other lessons with <LessonLink>, which is a router Link.
const render = (ui, options) => renderBare(ui, { wrapper: MemoryRouter, ...options })

describe('MultiQubitSystem', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('multi_qubit_system')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<MultiQubitSystem page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures', () => {
    render(<MultiQubitSystem page={1} />)
    expect(screen.getAllByText(/Fig\. \d/).length).toBeGreaterThan(0)
  })

  it('keeps em dashes out of the lesson content too', () => {
    expect(readFileSync(contentPath(), 'utf8')).not.toContain('—')
  })

  it('drops the JSON theory the chapter replaces, and keeps what it does not', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    expect(json.theory).toBeUndefined()
    expect(json.simulation).toBeTruthy()
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThan(0)
  })
})

describe('the bit ordering the whole chapter is stated in', () => {
  /* The engine is little-endian (simulator.js states so on line 3): qubit q is
     bit q of the index, so qubit 0 is the LAST character of a label. Part 01
     tells the reader this and warns that the beginner chapters wrote their two
     qubit kets the other way. Get it backwards and every figure still renders,
     with every label reversed, which is why it is pinned here first. */
  it('puts qubit 0 in the least significant bit', () => {
    expect(bitOf(1, 0)).toBe(1)
    expect(bitOf(2, 0)).toBe(0)
    expect(bitOf(2, 1)).toBe(1)
  })

  it('writes the highest numbered qubit first in a label', () => {
    expect(labelOf(1, 3)).toBe('001')
    expect(labelOf(4, 3)).toBe('100')
    expect(labelPos(0, 3)).toBe(2)
    expect(labelPos(2, 3)).toBe(0)
  })

  it('agrees with the engine on which wire an X landed on', () => {
    expect(populated(run(circuitOf(3, [['X', 0]])), 3).map((s) => s.label)).toEqual(['001'])
    expect(populated(run(circuitOf(3, [['X', 2]])), 3).map((s) => s.label)).toEqual(['100'])
  })

  it('agrees with the self check in part 01', () => {
    // |10010> is amplitude 18, and the qubits holding a 1 are q4 and q1.
    expect(labelOf(18, 5)).toBe('10010')
    expect(bitOf(18, 4)).toBe(1)
    expect(bitOf(18, 1)).toBe(1)
    expect(bitOf(18, 0)).toBe(0)
    expect(bitOf(18, 3)).toBe(0)
    expect(2 ** 5).toBe(32)
  })
})

describe('what the glue reads off the simulator', () => {
  it('returns every amplitude, empty ones included', () => {
    const r = run(circuitOf(3, [['H', 0]]))
    expect(allStates(r, 3)).toHaveLength(8)
    expect(populated(r, 3)).toHaveLength(2)
  })

  it('reads a flat profile for any number of single qubit gates', () => {
    // Part 03's claim and part 07's first observation, tested together: no
    // sequence of one qubit gates can move a bar.
    const r = run(circuitOf(4, [['H', 0], ['H', 1], ['T', 2], ['X', 3], ['S', 0], ['Z', 1]]))
    for (const v of entanglementProfile(r, 4)) expect(v).toBeCloseTo(0, 9)
  })

  it('lights exactly the two qubits a CNOT touched', () => {
    const r = run(circuitOf(4, [['H', 0], ['CX', [1], [0]]]))
    const profile = entanglementProfile(r, 4)
    expect(profile[0]).toBeCloseTo(1, 9)
    expect(profile[1]).toBeCloseTo(1, 9)
    expect(profile[2]).toBeCloseTo(0, 9)
    expect(profile[3]).toBeCloseTo(0, 9)
  })

  it('cannot tell two Bell pairs from one four qubit state, which part 07 admits', () => {
    const pairs = run(circuitOf(4, [['H', 0], ['CX', [1], [0]], ['H', 2], ['CX', [3], [2]]]))
    const ghz4 = run(circuitOf(4, [['H', 0], ['CX', [1], [0]], ['CX', [2], [0]], ['CX', [3], [0]]]))
    expect(entanglementProfile(pairs, 4).map((v) => v.toFixed(6)))
      .toEqual(entanglementProfile(ghz4, 4).map((v) => v.toFixed(6)))
  })
})

describe('CZ has no control, and CNOT does, which is part 04', () => {
  const same = (a, b) => a.statevector.every((z, i) => Math.abs(z.re - b.statevector[i].re) < 1e-9
    && Math.abs(z.im - b.statevector[i].im) < 1e-9)

  /* The figure's input. |++> would be the obvious choice and is a trap: it is
     an eigenstate of CNOT, so both directions return it unchanged and the
     figure would report that CNOT is symmetric. The first draft did exactly
     that, which is why this input is pinned here. */
  const PREP = [['H', 0], ['RY', [1], [], Math.PI / 3]]

  it('is not fooled by an input CNOT happens to leave alone', () => {
    const plusPlus = [['H', 0], ['H', 1]]
    const f = run(circuitOf(2, [...plusPlus, ['CX', [1], [0]]]))
    const b = run(circuitOf(2, [...plusPlus, ['CX', [0], [1]]]))
    expect(same(f, b)).toBe(true)
    // So the figure must not use it, and the input it does use must separate them.
    expect(same(
      run(circuitOf(2, [...PREP, ['CX', [1], [0]]])),
      run(circuitOf(2, [...PREP, ['CX', [0], [1]]])),
    )).toBe(false)
  })

  it('gives the same state either way round for CZ', () => {
    const forward = run(circuitOf(2, [...PREP, ['CZ', [1], [0]]]))
    const backward = run(circuitOf(2, [...PREP, ['CZ', [0], [1]]]))
    expect(same(forward, backward)).toBe(true)
    // And it did something, so the agreement is not just both doing nothing.
    expect(same(forward, run(circuitOf(2, PREP)))).toBe(false)
  })

  it('gives different states either way round for CNOT', () => {
    const forward = run(circuitOf(2, [['H', 0], ['CX', [1], [0]]]))
    const backward = run(circuitOf(2, [['H', 0], ['CX', [0], [1]]]))
    expect(same(forward, backward)).toBe(false)
    expect(populated(forward, 2).map((s) => s.label)).toEqual(['00', '11'])
    expect(populated(backward, 2).map((s) => s.label)).toEqual(['00', '01'])
    // Which is q0 alone: the CNOT pointing the other way left q1 untouched.
    expect(bitOf(1, 0)).toBe(1)
  })

  it('never entangles anything with a SWAP, which the part 10 table claims', () => {
    const before = run(circuitOf(2, [['H', 0]]))
    const after = run(circuitOf(2, [['H', 0], ['SWAP', [0, 1]]]))
    expect(Math.max(...entanglementProfile(before, 2))).toBeCloseTo(0, 9)
    expect(Math.max(...entanglementProfile(after, 2))).toBeCloseTo(0, 9)
    // And it did move the state across, so it is not doing nothing: H on q0
    // populates |01>, and after the SWAP the 1 has moved to q1.
    expect(populated(before, 2).map((s) => s.label)).toEqual(['00', '01'])
    expect(populated(after, 2).map((s) => s.label)).toEqual(['00', '10'])
  })
})

describe('GHZ against W, which is part 08', () => {
  const ghz = run(circuitOf(3, [['H', 0], ['CX', [1], [0]], ['CX', [2], [0]]]))
  const S3 = 1 / Math.sqrt(3)
  const w = {
    statevector: Array.from({ length: 8 }, (_, i) => ({ re: [1, 2, 4].includes(i) ? S3 : 0, im: 0 })),
  }

  it('gives GHZ a full bar on every qubit and W two thirds, as part 08 says', () => {
    for (const v of entanglementProfile(ghz, 3)) expect(v).toBeCloseTo(1, 9)
    const wBuilt = simulate(presetCircuit('w'), { ignoreMeasurement: true })
    for (const v of entanglementProfile(wBuilt, 3)) expect(v).toBeCloseTo(2 / 3, 9)
  })

  it('leaves nothing when a GHZ qubit is measured, either way', () => {
    for (const k of [0, 1]) {
      const branch = collapseOn(ghz, 3, 2, k)
      expect(branch.p).toBeCloseTo(0.5, 9)
      expect(concurrence(branch.state)).toBeCloseTo(0, 9)
    }
  })

  it('leaves a Bell pair two times in three when a W qubit is measured', () => {
    const zero = collapseOn(w, 3, 0, 0)
    expect(zero.p).toBeCloseTo(2 / 3, 9)
    expect(concurrence(zero.state)).toBeCloseTo(1, 9)

    const one = collapseOn(w, 3, 0, 1)
    expect(one.p).toBeCloseTo(1 / 3, 9)
    expect(concurrence(one.state)).toBeCloseTo(0, 9)
  })
})

describe('the Toffoli decomposition in Fig. 9', () => {
  const TD = -Math.PI / 4
  const DECOMP = [
    ['H', [2]], ['CX', [2], [1]], ['RZ', [2], [], TD], ['CX', [2], [0]],
    ['T', [2]], ['CX', [2], [1]], ['RZ', [2], [], TD], ['CX', [2], [0]],
    ['T', [1]], ['T', [2]], ['H', [2]], ['CX', [1], [0]], ['T', [0]],
    ['RZ', [1], [], TD], ['CX', [1], [0]],
  ]
  const prep = (a, b) => [...(a ? [['X', [0]]] : []), ...(b ? [['X', [1]]] : [])]

  /** Overlap magnitude, so a global phase does not count as a difference. */
  const fidelity = (a, b) => {
    let re = 0
    let im = 0
    for (let i = 0; i < a.statevector.length; i += 1) {
      const u = a.statevector[i]
      const v = b.statevector[i]
      re += u.re * v.re + u.im * v.im
      im += u.re * v.im - u.im * v.re
    }
    return Math.hypot(re, im)
  }

  it('matches a single Toffoli on every control setting', () => {
    for (const a of [0, 1]) {
      for (const b of [0, 1]) {
        const one = run(circuitOf(3, [...prep(a, b), ['CCX', [2], [0, 1]]]))
        const many = run(circuitOf(3, [...prep(a, b), ...DECOMP]))
        expect(fidelity(one, many)).toBeCloseTo(1, 9)
      }
    }
  })

  it('matches on superposed controls too, where a wrong phase would show', () => {
    const sup = [['H', [0]], ['H', [1]]]
    const one = run(circuitOf(3, [...sup, ['CCX', [2], [0, 1]]]))
    const many = run(circuitOf(3, [...sup, ...DECOMP]))
    expect(fidelity(one, many)).toBeCloseTo(1, 9)
  })

  it('costs the fifteen gates and six CNOTs the prose quotes', () => {
    expect(DECOMP).toHaveLength(15)
    expect(DECOMP.filter((g) => g[2]?.length).length).toBe(6)
  })
})

describe('the memory numbers part 06 quotes', () => {
  it('matches the landmarks in the prose', () => {
    expect(humanBytes(bytesFor(20))).toBe('17 MB')
    expect(humanBytes(bytesFor(30))).toBe('17 GB')
    expect(humanBytes(bytesFor(40))).toBe('18 TB')
    expect(humanBytes(bytesFor(50))).toBe('18 PB')
    expect(humanBytes(bytesFor(60))).toBe('18 EB')
  })

  it('doubles with every qubit, which is the part\'s whole point', () => {
    for (let n = 1; n < 40; n += 1) expect(bytesFor(n + 1)).toBe(2 * bytesFor(n))
  })
})
