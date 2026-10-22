/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at the sixth intermediate chapter.
 *
 * The assertion that earns its keep is the first numeric one: the circuit
 * imported from lib/quantum/phaseEstimation.js, simulated by the sandbox
 * engine, reproduces the analytic distribution
 *
 *     P(k) = | (1/N) sum_j e^(2 pi i j (phi - k/N)) |^2
 *
 * exactly, for every phi and every register size the chapter draws. That check
 * does three jobs at once. It verifies the conversion in figures/qpe.js, it
 * verifies that the module the lesson lab runs really implements the algorithm
 * the chapter describes, and it licenses every later figure to compute from
 * whichever side is cheaper.
 *
 * After that, each claim the chapter makes in prose is pinned as a number: the
 * kickback leaving the eigenstate untouched, counting qubit j holding 2^j phi,
 * the kicked register being the Fourier transform of the answer, a
 * representable phase returning with certainty, the 4/pi^2 and 8/pi^2 floors,
 * and the numbers quoted in the worked example on phi = 1/3.
 *
 * The kickback assertion is the one worth having twice. If the eigenstate were
 * disturbed the whole argument for reusing one copy across n counting qubits
 * would be wrong, and nothing on screen would look any different.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as renderBare, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PhaseEstimationChapter from './PhaseEstimationChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { turnsOnQubit } from './figures/fourier.js'
import {
  countingProbs, kickedPhases, kickTurns, runQpe, qpeProgram, binaryDigits,
  bestEstimate, isExact, successProbability, bracketProbability, qubitsFor,
  totalApplications, decodeGateCount, idealProbability,
  NEAREST_BOUND, BRACKET_BOUND, KNOWN_GATES,
} from './figures/qpe.js'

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
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'phase_estimation.json',
)

const PHASES = [0, 0.125, 0.25, 1 / 3, 0.3, 0.625, 0.9]
const SIZES = [1, 2, 3, 4]

// Chapters name other lessons with <LessonLink>, which is a router Link.
const render = (ui, options) => renderBare(ui, { wrapper: MemoryRouter, ...options })

describe('PhaseEstimationChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('phase_estimation')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<PhaseEstimationChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor('phase_estimation')
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<PhaseEstimationChapter page={i} />)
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

  it('has a page for every part the chapter renders', () => {
    const declared = chapterPagesFor('phase_estimation').flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(10)
  })

  it('drops the JSON theory the chapter replaces, and keeps what it does not', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    expect(json.theory).toBeUndefined()
    expect(json.simulation).toBeTruthy()
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThan(0)
  })

  it('keeps em dashes out of the lesson content too', () => {
    expect(readFileSync(contentPath(), 'utf8')).not.toContain('—')
  })
})

describe('the circuit is the algorithm, which licenses everything else', () => {
  it('reproduces the analytic distribution exactly, for every phase and size', () => {
    for (const n of SIZES) {
      for (const phi of PHASES) {
        const probs = countingProbs(phi, n)
        expect(probs.reduce((sum, entry) => sum + entry.p, 0)).toBeCloseTo(1, 12)
        for (const { k, p } of probs) {
          expect(p).toBeCloseTo(idealProbability(phi, k, n), 12)
        }
      }
    }
  })

  it('leaves the eigenstate exactly where it started, which is why one copy is enough', () => {
    // The eigenstate qubit is qn. It was prepared in |1>, so every amplitude
    // with that bit clear must stay zero all the way through the circuit.
    for (const phi of PHASES) {
      const n = 3
      const program = qpeProgram(phi, n)
      for (let upto = 1; upto <= program.length; upto += 1) {
        const state = runQpe(phi, n, upto).statevector
        for (let i = 0; i < 2 ** n; i += 1) {
          expect(state[i].re * state[i].re + state[i].im * state[i].im).toBeLessThan(1e-18)
        }
      }
    }
  })
})

describe('part 04: counting qubit j holds 2^j times phi', () => {
  it('writes the doubled angle on every wire, and keeps the wire on the equator', () => {
    for (const phi of PHASES) {
      const n = 4
      const kicked = kickedPhases(phi, n)
      for (let q = 0; q < n; q += 1) {
        const wanted = kickTurns(phi, q)
        const gap = Math.abs(((kicked[q].turns - wanted) % 1 + 1.5) % 1 - 0.5)
        expect(gap).toBeLessThan(1e-9)
        // On the equator: the Bloch vector has no z component and full length
        // in the plane, so a plain measurement is still fifty fifty.
        expect(Math.abs(kicked[q].z)).toBeLessThan(1e-9)
        expect(kicked[q].radius).toBeCloseTo(1, 9)
      }
    }
  })

  it('spells phi from the leading digits, starting at the wire that applies U once', () => {
    // The direction is the part the figure and part 04 make a point of. Wire q
    // holds phi shifted q places, so its leading digit is digit q + 1, and
    // reading q0 upward spells phi rather than the other way round.
    const n = 3
    for (let k = 0; k < 2 ** n; k += 1) {
      const phi = k / 2 ** n
      const digits = binaryDigits(phi, n).slice(2)
      const spelled = Array.from({ length: n }, (_, q) => (kickTurns(phi, q) >= 0.5 ? '1' : '0')).join('')
      expect(spelled).toBe(digits)
    }
  })
})

describe('part 06: the kicked register is the Fourier transform of the answer', () => {
  it('matches chapter 10s product form on every wire, for every k', () => {
    const n = 3
    for (let k = 0; k < 2 ** n; k += 1) {
      const kicked = kickedPhases(k / 2 ** n, n)
      for (let q = 0; q < n; q += 1) {
        const fourier = turnsOnQubit(k, n - 1 - q)
        const gap = Math.abs(((kicked[q].turns - fourier) % 1 + 1.5) % 1 - 0.5)
        expect(gap).toBeLessThan(1e-9)
      }
    }
  })

  it('returns a representable phase with certainty after the inverse transform', () => {
    for (const n of SIZES) {
      for (let k = 0; k < 2 ** n; k += 1) {
        const probs = countingProbs(k / 2 ** n, n)
        expect(probs[k].p).toBeCloseTo(1, 12)
      }
    }
  })

  it('is uniformly random before the inverse transform, so the answer is invisible', () => {
    const n = 3
    const phi = 0.625
    const beforeDecode = qpeProgram(phi, n).filter((op) => op.stage !== 'decode').length
    for (const { p } of countingProbs(phi, n, beforeDecode)) {
      expect(p).toBeCloseTo(1 / 2 ** n, 12)
    }
  })
})

describe('parts 07 and 08: precision and the guarantee', () => {
  it('is exact on the grid and not off it', () => {
    expect(isExact(0.375, 3)).toBe(true)
    expect(isExact(0.3, 3)).toBe(false)
    expect(successProbability(0.375, 3)).toBeCloseTo(1, 12)
    expect(successProbability(0.3, 3)).toBeLessThan(1)
  })

  it('never drops the two nearest values below 8 over pi squared, at any n', () => {
    for (const n of [2, 3, 4, 5, 6]) {
      let worstBracket = 1
      let worstNearest = 1
      for (let i = 0; i <= 200; i += 1) {
        const phi = (1 + i / 200) / 2 ** n
        worstBracket = Math.min(worstBracket, bracketProbability(phi, n))
        worstNearest = Math.min(worstNearest, successProbability(phi, n))
      }
      expect(worstBracket).toBeGreaterThan(BRACKET_BOUND - 1e-6)
      // The single nearest value approaches the lower floor from above rather
      // than sitting on it, which is why part 08 says small registers do a
      // little better than 40.5 percent. At n = 2 it is 42.7 percent and by
      // n = 6 it is 40.5.
      expect(worstNearest).toBeGreaterThan(NEAREST_BOUND - 1e-9)
      expect(worstNearest).toBeLessThan(n <= 3 ? 0.43 : 0.41)
    }
  })

  it('quotes the worked example on phi = 1/3 correctly', () => {
    const probs = countingProbs(1 / 3, 3)
    expect(bestEstimate(1 / 3, 3).k).toBe(3)
    expect(probs[3].p * 100).toBeCloseTo(69, 0)
    expect(probs[2].p * 100).toBeCloseTo(17, 0)
    expect((probs[2].p + probs[3].p) * 100).toBeCloseTo(86, 0)
  })

  it('agrees with the self check on extra qubits for confidence', () => {
    expect(qubitsFor(8, 0.05)).toBe(12)
    expect(qubitsFor(4, 0.05) - 4).toBe(4)
  })
})

describe('part 09: the cost the chapter quotes', () => {
  it('applies U 2^n minus 1 times, and doubles with every counting qubit', () => {
    expect(totalApplications(3)).toBe(7)
    expect(totalApplications(10)).toBe(1023)
    for (const n of [2, 5, 9]) {
      expect(totalApplications(n + 1) + 1).toBe(2 * (totalApplications(n) + 1))
    }
  })

  it('keeps the readout quadratic while the kickbacks are exponential', () => {
    expect(decodeGateCount(10)).toBeLessThan(70)
    expect(totalApplications(10)).toBeGreaterThan(1000)
  })
})

describe('part 01: the gates the chapter opens on really have those phases', () => {
  it('reads the eigenphase of each named gate back out of the circuit', () => {
    for (const gate of KNOWN_GATES) {
      if (!gate.bits) continue
      const probs = countingProbs(gate.phase, gate.bits)
      const peak = probs.reduce((a, b) => (b.p > a.p ? b : a))
      expect(peak.p).toBeCloseTo(1, 12)
      expect(peak.k / 2 ** gate.bits).toBeCloseTo(gate.phase, 12)
    }
  })
})
