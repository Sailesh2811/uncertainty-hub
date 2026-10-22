/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at the fifth intermediate chapter.
 *
 * The assertion that earns its keep is the first one: the circuit imported
 * from lib/quantum/qft.js, converted into the form the figures run, produces
 * the analytic transform exactly. That check is doing three jobs at once. It
 * verifies the conversion in fourier.js, it verifies that the module the
 * lesson lab runs really implements the formula the chapter opens with, and it
 * licenses the later figures to compute from whichever side is cheaper.
 *
 * After that, every claim the chapter makes in prose is pinned as a number:
 * equal magnitudes on every output, the product form having no entanglement at
 * all, each wire holding the binary fraction the prose writes, the peaks of a
 * periodic state, the invariance of those peaks under a shift, and the
 * fidelity the approximate transform keeps.
 *
 * The magnitudes assertion is the one worth having twice. If it ever fails the
 * chapter's whole opening argument is wrong, and it would fail silently: the
 * dials would still draw, and they would still look convincing.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as renderBare, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QftChapter from './QftChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { circuitOf, run } from './figures/registerMath.js'
import {
  qftOfBasis, prepareSteps, qftSteps, approximateSteps, approximateCount,
  analyticQft, transform, periodicState, peakIndices, probability, magnitude,
  turnsOnQubit, binaryFraction, fidelity, qftGateCount, rotationOrder, qftProgram,
} from './figures/fourier.js'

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
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'qft.json',
)

const SIZES = [1, 2, 3, 4]
const runQft = (x, n) => run(circuitOf(n, qftOfBasis(x, n))).statevector

// Chapters name other lessons with <LessonLink>, which is a router Link.
const render = (ui, options) => renderBare(ui, { wrapper: MemoryRouter, ...options })

describe('QftChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('qft')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QftChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor('qft')
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<QftChapter page={i} />)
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

  it('no longer tells the reader the QFT is a faster FFT', () => {
    // The quiz explanation used to say "an exponential improvement over
    // classical FFT", which is the misconception part 07 exists to correct.
    // A quiz explanation is the worst place to leave it standing.
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    const text = json.quiz.map((q) => q.explanation).join(' ')
    expect(text).not.toMatch(/exponential improvement over classical FFT/i)
    expect(text).toMatch(/not a faster FFT/i)
  })

  it('has a page for every part the chapter renders', () => {
    const declared = chapterPagesFor('qft').flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(10)
  })
})

describe('the circuit is the transform, which licenses everything else', () => {
  it('reproduces the analytic transform exactly, for every input', () => {
    for (const n of SIZES) {
      for (let x = 0; x < 2 ** n; x += 1) {
        const got = runQft(x, n)
        const want = analyticQft(x, n)
        for (let k = 0; k < 2 ** n; k += 1) {
          expect(got[k].re).toBeCloseTo(want[k].re, 9)
          expect(got[k].im).toBeCloseTo(want[k].im, 9)
        }
      }
    }
  })

  it('is unitary, so it can be undone', () => {
    // Not asserted by inspecting the matrix: run the transform and check the
    // state still has length 1, on every input.
    for (const n of SIZES) {
      for (let x = 0; x < 2 ** n; x += 1) {
        const total = runQft(x, n).reduce((t, a) => t + probability(a), 0)
        expect(total).toBeCloseTo(1, 9)
      }
    }
  })
})

describe('the output, which is part 01', () => {
  it('gives every amplitude the same magnitude, for every input', () => {
    // The chapter's opening argument. If this ever fails the dials still draw
    // and still look convincing, so it has to be checked rather than seen.
    for (const n of SIZES) {
      const flat = 1 / Math.sqrt(2 ** n)
      for (let x = 0; x < 2 ** n; x += 1) {
        for (const amp of runQft(x, n)) expect(magnitude(amp)).toBeCloseTo(flat, 9)
      }
    }
  })

  it('winds the phase exactly x times across the register', () => {
    for (const n of [2, 3, 4]) {
      const size = 2 ** n
      for (let x = 0; x < size; x += 1) {
        const amps = analyticQft(x, n)
        // The step between neighbours is x/N of a turn, so summing the steps
        // across the register gives exactly x turns.
        const step = (x / size) % 1
        for (let k = 0; k + 1 < size; k += 1) {
          const a = Math.atan2(amps[k].im, amps[k].re)
          const b = Math.atan2(amps[k + 1].im, amps[k + 1].re)
          const delta = (((b - a) / (2 * Math.PI)) % 1 + 1) % 1
          expect(delta).toBeCloseTo(step, 9)
        }
      }
    }
  })

  it('leaves x = 0 as a plain equal superposition with no phases', () => {
    for (const n of SIZES) {
      for (const amp of runQft(0, n)) expect(Math.abs(amp.im)).toBeLessThan(1e-9)
    }
  })
})

describe('the product form, which is part 03', () => {
  it('produces no entanglement at all, on any input', () => {
    // Chapter 5's test for entanglement: a wire with a state of its own has a
    // Bloch vector of length 1.
    for (const n of [2, 3, 4]) {
      for (let x = 0; x < 2 ** n; x += 1) {
        const result = run(circuitOf(n, qftOfBasis(x, n)))
        for (let q = 0; q < n; q += 1) {
          const r = result.reducedStates[q]
          expect(Math.hypot(r.x, r.y, r.z)).toBeCloseTo(1, 9)
        }
      }
    }
  })

  it('puts the binary fraction the prose names on each wire', () => {
    for (const n of [2, 3, 4]) {
      for (let x = 0; x < 2 ** n; x += 1) {
        const result = run(circuitOf(n, qftOfBasis(x, n)))
        for (let q = 0; q < n; q += 1) {
          const measured = ((Math.atan2(result.reducedStates[q].y, result.reducedStates[q].x)
            / (2 * Math.PI)) % 1 + 1) % 1
          const want = turnsOnQubit(x, n - 1 - q)
          expect(Math.min(Math.abs(measured - want), 1 - Math.abs(measured - want)))
            .toBeCloseTo(0, 8)
        }
      }
    }
  })

  it('halves the rotation from each wire to the next', () => {
    for (let x = 1; x < 8; x += 1) {
      for (let j = 1; j < 3; j += 1) {
        const coarse = turnsOnQubit(x, j - 1)
        const fine = turnsOnQubit(x, j)
        expect((2 * fine) % 1).toBeCloseTo(coarse, 9)
      }
    }
  })

  it('writes the binary fraction the chapter quotes for x = 5 on 3 qubits', () => {
    // The self check in part 04, checked against the code the figure runs.
    expect(binaryFraction(5, 3, 0)).toBe('0.1')
    expect(binaryFraction(5, 3, 1)).toBe('0.01')
    expect(binaryFraction(5, 3, 2)).toBe('0.101')
    expect(turnsOnQubit(5, 0)).toBeCloseTo(0.5, 9)
    expect(turnsOnQubit(5, 1)).toBeCloseTo(0.25, 9)
    expect(turnsOnQubit(5, 2)).toBeCloseTo(0.625, 9)
  })
})

describe('the gate count, which is part 06', () => {
  it('is one Hadamard per wire and one rotation per pair', () => {
    for (const n of [2, 4, 8, 20]) {
      const counts = qftGateCount(n)
      expect(counts.hadamards).toBe(n)
      expect(counts.rotations).toBe((n * (n - 1)) / 2)
      expect(counts.swaps).toBe(Math.floor(n / 2))
    }
    // The two numbers the chapter quotes at the reader.
    expect(qftGateCount(4).total).toBe(12)
    expect(qftGateCount(20).total).toBe(20 + 190 + 10)
  })

  it('emits exactly the gates it counts', () => {
    for (const n of [2, 3, 4, 5]) {
      expect(qftSteps(n)).toHaveLength(qftGateCount(n).total)
    }
  })
})

describe('periods become positions, which is part 08', () => {
  it('concentrates a periodic state onto multiples of N over r', () => {
    for (const n of [3, 4, 5]) {
      const size = 2 ** n
      for (const r of [2, 4, 8]) {
        if (size % r !== 0) continue
        const probs = transform(periodicState(size, r, 0)).map(probability)
        const peaks = peakIndices(size, r)
        for (let k = 0; k < size; k += 1) {
          if (peaks.includes(k)) expect(probs[k]).toBeCloseTo(1 / r, 9)
          else expect(probs[k]).toBeCloseTo(0, 9)
        }
      }
    }
  })

  it('does not move the peaks when the comb is shifted', () => {
    // The trap in part 08. An offset changes every phase and no probability,
    // which is what makes period finding work when the offset is unknown.
    const size = 16
    const r = 4
    const base = transform(periodicState(size, r, 0)).map(probability)
    for (let offset = 1; offset < r; offset += 1) {
      const shifted = transform(periodicState(size, r, offset)).map(probability)
      shifted.forEach((p, k) => expect(p).toBeCloseTo(base[k], 9))
    }
  })

  it('smears the peaks when r does not divide N, which the figure says', () => {
    const probs = transform(periodicState(16, 3, 0)).map(probability)
    expect(peakIndices(16, 3)).toBeNull()
    // Not concentrated on any single outcome, but not flat either: the whole
    // point is that it is still usable after a classical continued fraction.
    expect(Math.max(...probs)).toBeLessThan(0.999)
    expect(Math.max(...probs)).toBeGreaterThan(1 / 16)
  })
})

describe('the approximate transform, which is part 09', () => {
  it('keeps fidelity above 0.99 at a cutoff of 4, on every input', () => {
    const n = 5
    const steps = approximateSteps(n, 4)
    let worst = 1
    for (let x = 0; x < 2 ** n; x += 1) {
      const got = run(circuitOf(n, [...prepareSteps(x, n), ...steps])).statevector
      worst = Math.min(worst, fidelity(got, analyticQft(x, n)))
    }
    expect(worst).toBeGreaterThan(0.99)
    expect(approximateCount(n, 4).dropped).toBeGreaterThan(0)
  })

  it('is exact when nothing is dropped', () => {
    for (const n of [3, 4, 5]) {
      expect(approximateCount(n, n).dropped).toBe(0)
      for (let x = 0; x < 2 ** n; x += 1) {
        const got = run(circuitOf(n, [...prepareSteps(x, n), ...approximateSteps(n, n)])).statevector
        expect(fidelity(got, analyticQft(x, n))).toBeCloseTo(1, 9)
      }
    }
  })

  it('drops more as the cutoff tightens, and never gets more accurate for it', () => {
    const n = 5
    let previous = 0
    let lastFidelity = 1
    for (const cutoff of [5, 4, 3, 2]) {
      const dropped = approximateCount(n, cutoff).dropped
      expect(dropped).toBeGreaterThanOrEqual(previous)
      previous = dropped

      const steps = approximateSteps(n, cutoff)
      let worst = 1
      for (let x = 0; x < 2 ** n; x += 1) {
        const got = run(circuitOf(n, [...prepareSteps(x, n), ...steps])).statevector
        worst = Math.min(worst, fidelity(got, analyticQft(x, n)))
      }
      expect(worst).toBeLessThanOrEqual(lastFidelity + 1e-9)
      lastFidelity = worst
    }
  })

  it('labels each rotation with the k the chapter uses', () => {
    // R2 is a quarter turn, R3 an eighth. The figure prints these, and the
    // cutoff is expressed in them, so the recovery has to be exact.
    const rotations = qftProgram(5).filter((op) => op.kind === 'CP')
    for (const op of rotations) {
      expect(op.label).toBe(`R${rotationOrder(op)}`)
      expect(op.angle).toBeCloseTo(Math.PI / 2 ** (rotationOrder(op) - 1), 12)
    }
  })
})
