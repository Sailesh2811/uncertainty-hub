/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Hamiltonian simulation.
 *
 * The core check is that the exact closed form and the Trotter approximation
 * in lib/quantum/hamiltonianSim.js agree with each other in the ways the
 * chapter's prose claims: exact at t = 0, converging as the step count grows,
 * exact for a single commuting-with-itself term, and giving second order a
 * real accuracy edge over first order at matched depth. Every number the
 * chapter's worked examples and self checks quote is pinned here too.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import HamiltonianSimulationChapter from './HamiltonianSimulationChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  OMEGA, exactState, trotter1State, trotter2State,
  infidelity, pOne, gateCount1, gateCount2,
  errorAt, circuitDepth, stateBytes, CLAIMS, TERMS_1Q, TERMS_2Q,
} from './figures/hamiltonianSim.js'
import { ZERO, expZ } from '../../lib/quantum/hamiltonianSim.js'

// The chapter names other lessons with <LessonLink>, which needs a router.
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

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'hamiltonian_simulation.json',
)

describe('HamiltonianSimulationChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('hamiltonian_simulation')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<HamiltonianSimulationChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor('hamiltonian_simulation')
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<HamiltonianSimulationChapter page={i} />)
      const nums = screen.queryAllByText(/Fig\. \d+/).map((el) => Number(el.textContent.match(/\d+/)[0]))
      // The practice page holds the lab and the check, not figures.
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(10)
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain('hamiltonian_simulation')
    const declared = chapterPagesFor('hamiltonian_simulation').flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(10)
  })

  it('keeps em dashes out of the lesson content too', () => {
    expect(readFileSync(contentPath(), 'utf8')).not.toContain('—')
  })

  it('drops the JSON theory the chapter replaces, and keeps what it does not', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    expect(json.theory).toBeUndefined()
    expect(json.algorithm_structure).toBeUndefined()
    expect(json.circuit_examples).toBeUndefined()
    expect(json.simulation).toBeTruthy()
    expect(json.simulation.type).toBe('hamiltonian_lab')
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThan(0)
  })

  it('does not let a quiz explanation say H is applied directly as a gate', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    const text = json.quiz.map((q) => `${q.question} ${q.explanation}`).join(' ')
    expect(text).toMatch(/e\^\{-iHt\}|time evolution operator/i)
    expect(text).toMatch(/Hermitian/i)
  })
})

describe('the exact evolution', () => {
  it('starts exactly at |0>, with every approximation agreeing there too', () => {
    const zero = exactState(0)
    expect(pOne(zero)).toBeCloseTo(0, 12)
    expect(infidelity(zero, trotter1State(0, 4))).toBeCloseTo(0, 10)
    expect(infidelity(zero, trotter2State(0, 4))).toBeCloseTo(0, 10)
  })

  it('oscillates at omega = sqrt(2), the eigenvalue gap of H = X + Z', () => {
    expect(OMEGA).toBeCloseTo(Math.SQRT2, 12)
    // P(1) returns to 0 after a full period of pi / omega in the |1> weight's
    // squared sine, i.e. every pi/omega in t the sine term completes a half
    // cycle and P(1) returns to 0.
    const period = Math.PI / OMEGA
    expect(pOne(exactState(period))).toBeCloseTo(0, 6)
  })

  it('stays normalised at every time', () => {
    for (let i = 0; i <= 40; i += 1) {
      const t = (i / 40) * 2 * Math.PI
      const [a, b] = exactState(t)
      const norm = a.re ** 2 + a.im ** 2 + b.re ** 2 + b.im ** 2
      expect(norm).toBeCloseTo(1, 10)
    }
  })
})

describe('the naive product and non-commuting terms', () => {
  it('agrees with the exact evolution only very near t = 0', () => {
    expect(infidelity(exactState(0.001), trotter1State(0.001, 1))).toBeLessThan(1e-4)
    expect(infidelity(exactState(1.6), trotter1State(1.6, 1))).toBeGreaterThan(0.1)
  })

  it('is exact for a Hamiltonian whose terms commute (Z with itself)', () => {
    // Z commutes with itself, so splitting e^{-i(2Z)t} into two half-angle
    // Z rotations and chaining them must equal one full rotation exactly,
    // at any step count, unlike the X/Z case the chapter is about.
    const t = 1.3
    const direct = expZ(ZERO, t)
    let split = ZERO
    for (let i = 0; i < 7; i += 1) split = expZ(split, t / 7)
    expect(infidelity(direct, split)).toBeCloseTo(0, 10)
  })

  it('has a non-zero commutator between X and Z, which is the whole source of the error', () => {
    // [X, Z] = XZ - ZX = -2iY, whose entries have magnitude 2 in the
    // standard Pauli representation; the chapter quotes this norm directly.
    // X = [[0,1],[1,0]], Z = [[1,0],[0,-1]]
    const XZ = [[0, -1], [1, 0]]
    const ZX = [[0, 1], [-1, 0]]
    const comm = XZ.map((row, i) => row.map((v, j) => v - ZX[i][j]))
    expect(comm).toEqual([[0, -2], [2, 0]])
  })
})

describe('Trotterization converges', () => {
  it('reduces the error as the step count grows, at a fixed time', () => {
    const t = 1.6
    const errors = [1, 2, 4, 8, 16, 32].map((m) => infidelity(exactState(t), trotter1State(t, m)))
    for (let i = 1; i < errors.length; i += 1) {
      expect(errors[i]).toBeLessThan(errors[i - 1])
    }
    expect(errors[errors.length - 1]).toBeLessThan(1e-3)
  })

  it('gives second order a real accuracy edge over first order at the same step count', () => {
    const t = 1.6
    for (const m of [2, 4, 8, 16]) {
      const e1 = infidelity(exactState(t), trotter1State(t, m))
      const e2 = infidelity(exactState(t), trotter2State(t, m))
      expect(e2).toBeLessThan(e1)
    }
  })

  it('costs more gates for second order at the same step count', () => {
    for (const m of [1, 5, 10]) {
      expect(gateCount2(m)).toBeGreaterThan(gateCount1(m))
    }
    expect(gateCount1(10)).toBe(20)
    expect(gateCount2(10)).toBe(30)
  })
})

describe('error scaling, as the chapter quotes it', () => {
  it('falls the state-error measure by close to half when the step count doubles, first order', () => {
    const e8 = errorAt(8, 1)
    const e16 = errorAt(16, 1)
    const ratio = e8 / e16
    expect(ratio).toBeGreaterThan(1.5)
    expect(ratio).toBeLessThan(2.5)
  })

  it('falls faster for second order than first order as steps increase', () => {
    const e8 = errorAt(8, 2)
    const e16 = errorAt(16, 2)
    const ratio = e8 / e16
    // Second order state-error falls close to 1/m^2, so doubling m should
    // shrink it by close to a factor of 4, well above first order's ~2.
    expect(ratio).toBeGreaterThan(3)
  })
})

describe('circuit depth', () => {
  it('grows linearly with steps and with term count', () => {
    expect(circuitDepth(10, 2, 1)).toBe(20)
    expect(circuitDepth(20, 2, 1)).toBe(40)
    expect(circuitDepth(10, 4, 1)).toBe(40)
  })

  it('counts 2T - 1 exponentials per step for second order, matching the higher-order figure', () => {
    // The symmetric formula for two terms is A/2, B, A/2: three exponentials
    // a step, which is gateCount2 in the higher-order figure.
    expect(circuitDepth(10, 2, 2)).toBe(30)
    expect(circuitDepth(1, 631, 2)).toBe(1261)
  })

  it('doubles state storage with every added qubit', () => {
    expect(stateBytes(11)).toBeCloseTo(stateBytes(10) * 2, 6)
  })
})

describe('term decompositions', () => {
  it('keeps the one-qubit running example to exactly two terms', () => {
    expect(TERMS_1Q).toHaveLength(2)
    expect(TERMS_1Q.map((t) => t.pauli).sort()).toEqual(['X', 'Z'])
  })

  it('keeps the two-qubit structural example to exactly three terms, one of them two-qubit', () => {
    expect(TERMS_2Q).toHaveLength(3)
    const twoQubit = TERMS_2Q.filter((t) => t.pauli.includes('Z0Z1') || t.pauli === 'Z0 Z1')
    expect(twoQubit).toHaveLength(1)
  })
})

describe('the claims table', () => {
  it('marks the Hermitian-implies-unitary chain and Trotter convergence as true', () => {
    expect(CLAIMS.find((c) => c.id === 'more-steps').holds).toBe(true)
    expect(CLAIMS.find((c) => c.id === 'apply-h').holds).toBe(false)
    expect(CLAIMS.find((c) => c.id === 'split-free').holds).toBe(false)
  })

  it('has a reason on every row, and no em dash in any of them', () => {
    for (const row of CLAIMS) {
      expect(row.why.length).toBeGreaterThan(40)
      expect(row.claim).not.toContain('—')
      expect(row.why).not.toContain('—')
    }
  })
})
