/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at the variational quantum eigensolver.
 *
 * The assertions that earn their keep are the agreement checks. This chapter
 * describes the same one-qubit problem four ways: as a closed form energy, as
 * a weighted average of eigenvalues, as two measured Pauli terms on the
 * project's statevector engine, and as a gradient. Each of those draws a
 * different figure. If any two of them disagreed, every figure would still
 * render and still look convincing, and the only symptom would be a reader who
 * compares two pictures and concludes the course is wrong.
 *
 * After that, every number the prose quotes at the reader is pinned: the
 * ground energy of -1.166, the crippled ansatz stopping at -1.000, the
 * parameter shift being exact rather than approximate, the one over root S
 * shot scaling, the shot count for chemical accuracy, and the plateau falling
 * away with register size.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as renderBare, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import VqeChapter from './VqeChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  A, B, GROUND, GROUND_ANGLE, EIGENVALUES, CLAIMS, TERMS,
  energy, energyFromOverlaps, energyOf, overlaps, groundOverlap,
  gradient, parameterShift, finiteDifference,
  energyError, shotsForError, sampleRuns, termBreakdown,
  plateauPoint, variance, mulberry32, descend,
} from './figures/vqe.js'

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
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'vqe.json',
)

const ANGLES = [0, 0.4, 1.2, 2.5, GROUND_ANGLE, 4.7, 6.1]

// Chapters name other lessons with <LessonLink>, which is a router Link.
const render = (ui, options) => renderBare(ui, { wrapper: MemoryRouter, ...options })

describe('VqeChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('vqe')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<VqeChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor('vqe')
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<VqeChapter page={i} />)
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
    expect(CHAPTER_LESSON_IDS).toContain('vqe')
    const declared = chapterPagesFor('vqe').flatMap((p) => p.parts.map((x) => x.id))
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
    expect(json.simulation.type).toBe('vqe_lab')
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThan(0)
  })

  it('does not let a quiz explanation say the device measures the Hamiltonian', () => {
    // "The device cannot measure H in one go" is the chapter's central
    // correction about how an energy is obtained. A quiz explanation is the
    // worst place to leave the opposite standing.
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    const text = json.quiz.map((q) => `${q.question} ${q.explanation}`).join(' ')
    expect(text).toMatch(/Pauli term|one term at a time|its own circuit/i)
    expect(text).toMatch(/upper bound|variational principle/i)
  })
})

describe('the four descriptions agree, which licenses every figure', () => {
  it('matches the closed form against the eigenvalue average', () => {
    for (const theta of ANGLES) {
      expect(energyFromOverlaps(theta)).toBeCloseTo(energy(theta), 10)
    }
  })

  it('matches the closed form against the measured Pauli terms', () => {
    for (const theta of ANGLES) {
      expect(energyOf('ry', theta)).toBeCloseTo(energy(theta), 10)
      const parts = termBreakdown(theta)
      const summed = parts.reduce((total, p) => total + p.contribution, 0)
      expect(summed).toBeCloseTo(energy(theta), 10)
    }
  })

  it('makes the parameter shift exact rather than approximate', () => {
    for (const theta of ANGLES) {
      expect(parameterShift(theta)).toBeCloseTo(gradient(theta), 10)
      // A finite difference is not exact, which is the comparison part 08 draws.
      expect(Math.abs(finiteDifference(theta, 0.5) - gradient(theta)))
        .toBeGreaterThan(Math.abs(parameterShift(theta) - gradient(theta)))
    }
  })

  it('keeps the overlaps a probability distribution over the two eigenstates', () => {
    for (const theta of ANGLES) {
      const [p0, p1] = overlaps(theta)
      expect(p0 + p1).toBeCloseTo(1, 12)
      expect(p0).toBeGreaterThanOrEqual(-1e-12)
      expect(p1).toBeGreaterThanOrEqual(-1e-12)
    }
  })
})

describe('the variational principle, as the chapter states it', () => {
  it('never reports an energy below the ground energy, at any angle', () => {
    for (let i = 0; i <= 720; i += 1) {
      const theta = (i / 720) * 2 * Math.PI
      expect(energy(theta)).toBeGreaterThanOrEqual(GROUND - 1e-12)
      expect(energyOf('rx', theta)).toBeGreaterThanOrEqual(GROUND - 1e-12)
    }
  })

  it('touches the ground energy exactly where the whole weight is the ground state', () => {
    expect(GROUND).toBeCloseTo(-Math.hypot(A, B), 12)
    expect(energy(GROUND_ANGLE)).toBeCloseTo(GROUND, 12)
    expect(groundOverlap(GROUND_ANGLE)).toBeCloseTo(1, 12)
    expect(EIGENVALUES[0]).toBeLessThan(EIGENVALUES[1])
  })

  it('has an ansatz that converges cleanly to the wrong answer', () => {
    // Part 03 is built on this: Rx can never see the X term, so its best is
    // -1.000 against a true -1.166, and no optimiser closes the gap.
    let best = Infinity
    for (let i = 0; i <= 2000; i += 1) {
      best = Math.min(best, energyOf('rx', (i / 2000) * 2 * Math.PI))
    }
    expect(best).toBeCloseTo(-A, 6)
    expect(best - GROUND).toBeCloseTo(0.1662, 3)
  })

  it('walks the descent down to the ground state from either side', () => {
    for (const start of [0.2, 1.5, 5.5]) {
      const path = descend(start, { rate: 0.4, steps: 60 })
      const last = path[path.length - 1]
      expect(last.energy).toBeCloseTo(GROUND, 4)
      expect(Math.abs(last.slope)).toBeLessThan(1e-3)
      // Energy falls at every step, which is what the trail in Fig. 4 shows.
      for (let i = 1; i < path.length; i += 1) {
        expect(path[i].energy).toBeLessThanOrEqual(path[i - 1].energy + 1e-9)
      }
    }
  })
})

describe('measurement cost, as the chapter quotes it', () => {
  it('needs one circuit per Pauli term, in the basis that term needs', () => {
    expect(TERMS).toHaveLength(2)
    expect(TERMS.find((t) => t.pauli === 'Z').rotation).toBeNull()
    expect(TERMS.find((t) => t.pauli === 'X').rotation).toBe('H')
  })

  it('falls as one over the square root of the shot count', () => {
    const one = energyError(GROUND_ANGLE, 1000)
    const hundredfold = energyError(GROUND_ANGLE, 100000)
    expect(one / hundredfold).toBeCloseTo(10, 6)
  })

  it('puts chemical accuracy at about two hundred thousand shots per term', () => {
    const shots = shotsForError(GROUND_ANGLE, 0.0016)
    expect(shots).toBeGreaterThan(150000)
    expect(shots).toBeLessThan(300000)
    // And the error at that count really is at the target.
    expect(energyError(GROUND_ANGLE, shots)).toBeLessThanOrEqual(0.0016)
  })

  it('scatters sampled estimates around the exact value, both sides of it', () => {
    const runs = sampleRuns(GROUND_ANGLE, 1000, 200, 5)
    const mean = runs.reduce((t, v) => t + v, 0) / runs.length
    const sigma = energyError(GROUND_ANGLE, 1000)
    expect(mean).toBeCloseTo(energy(GROUND_ANGLE), 2)
    expect(Math.sqrt(variance(runs))).toBeGreaterThan(sigma * 0.6)
    expect(Math.sqrt(variance(runs))).toBeLessThan(sigma * 1.6)
    // Part 06 makes a point of estimates landing below the true ground energy.
    expect(runs.some((v) => v < GROUND)).toBe(true)
  })

  it('hurts a small finite difference far more than the parameter shift', () => {
    const rng = mulberry32(42)
    const theta = 1.2
    const shots = 1000
    const h = 0.01
    let shiftError = 0
    let diffError = 0
    for (let i = 0; i < 40; i += 1) {
      const shift = (
        sampleEnergyAt(theta + Math.PI / 2, shots, rng) - sampleEnergyAt(theta - Math.PI / 2, shots, rng)
      ) / 2
      const diff = (
        sampleEnergyAt(theta + h, shots, rng) - sampleEnergyAt(theta - h, shots, rng)
      ) / (2 * h)
      shiftError += (shift - gradient(theta)) ** 2
      diffError += (diff - gradient(theta)) ** 2
    }
    expect(Math.sqrt(diffError)).toBeGreaterThan(Math.sqrt(shiftError) * 10)
  })
})

// A local helper so the test above does not depend on the figure's own wiring.
function sampleEnergyAt(theta, shots, rng) {
  return TERMS.reduce((total, term) => {
    const value = termBreakdown(theta).find((t) => t.pauli === term.pauli).value
    const sigma = Math.sqrt(Math.max(0, 1 - value * value) / shots)
    const u = Math.max(rng(), 1e-12)
    const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng())
    return total + term.coeff * Math.max(-1, Math.min(1, value + z * sigma))
  }, 0)
}

describe('the barren plateau, measured rather than quoted', () => {
  it('shrinks the global gradient by more than an order of magnitude across the range', () => {
    const small = plateauPoint(2, { samples: 24 })
    const large = plateauPoint(8, { samples: 24 })
    expect(small.globalVar).toBeGreaterThan(large.globalVar * 10)
  })

  it('leaves the local observable in better shape than the global one', () => {
    const large = plateauPoint(8, { samples: 24 })
    expect(large.localVar).toBeGreaterThan(large.globalVar)
  })

  it('is deterministic, so the figure does not change between renders', () => {
    expect(plateauPoint(4, { samples: 16 }).globalVar)
      .toBe(plateauPoint(4, { samples: 16 }).globalVar)
  })
})

describe('the claims table', () => {
  it('marks the variational bound as the one that holds', () => {
    const bound = CLAIMS.find((c) => c.id === 'bound')
    expect(bound.holds).toBe(true)
    expect(CLAIMS.find((c) => c.id === 'exact').holds).toBe(false)
    expect(CLAIMS.find((c) => c.id === 'measure-h').holds).toBe(false)
  })

  it('has a reason on every row, and no em dash in any of them', () => {
    for (const row of CLAIMS) {
      expect(row.why.length).toBeGreaterThan(40)
      expect(row.claim).not.toContain('—')
      expect(row.why).not.toContain('—')
    }
  })
})
