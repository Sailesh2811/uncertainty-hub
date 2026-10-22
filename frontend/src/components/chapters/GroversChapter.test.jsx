/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Grover's algorithm.
 *
 * The assertions that earn their keep are the three agreement checks. The
 * chapter tells the same story in three languages, and each figure draws one of
 * them: the amplitude arithmetic, the geometry of two reflections, and a real
 * circuit on the project's own statevector engine. If any two of those ever
 * disagreed, every figure would still render and still look convincing, and the
 * only symptom would be a reader who compares two pictures and concludes the
 * course is wrong.
 *
 * After that, every number the prose quotes at the reader is pinned: certainty
 * at N = 4, 94.5 percent at N = 8, 804 iterations for a million candidates, the
 * over-rotation coming back down, and the count for four answers in a thousand.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as renderBare, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import GroversChapter from './GroversChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { circuitOf, run } from './figures/registerMath.js'
import {
  angleOf, successAfter, bestIterations, bestSuccess, isExact,
  amplitudeSteps, markedProbability, meanOf, groverStages, stepsThrough,
  fixGlobalSign, gatesPerIteration, classicalAverage, classicalWorst,
  humanCount, scalingRow, groverTimeline, optimalIterations,
} from './figures/grover.js'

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
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'grovers_algorithm.json',
)

const finalAmplitudes = (n, target, k) => {
  const stages = groverStages(n, target, k)
  const result = run(circuitOf(n, stepsThrough(stages, stages.length - 1)))
  return fixGlobalSign(result.statevector)
}

// Chapters name other lessons with <LessonLink>, which is a router Link.
const render = (ui, options) => renderBare(ui, { wrapper: MemoryRouter, ...options })

describe('GroversChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('grovers_algorithm')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<GroversChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor('grovers_algorithm')
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<GroversChapter page={i} />)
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

  it('no longer lets a quiz explanation say the oracle raises a probability', () => {
    // The oracle changing no probability is the chapter's central correction.
    // A quiz explanation is the worst place to leave the opposite standing.
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    const text = json.quiz.map((q) => q.explanation).join(' ')
    expect(text).toMatch(/changes no probability|still has probability 1\/N/i)
    expect(text).toMatch(/checker/i)
  })

  it('has a page for every part the chapter renders', () => {
    const declared = chapterPagesFor('grovers_algorithm').flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(10)
  })
})

describe('the three descriptions agree, which licenses every figure', () => {
  it('matches the circuit against the amplitude arithmetic, step for step', () => {
    for (const n of [2, 3, 4]) {
      for (const target of [0, 1, 2 ** n - 1]) {
        const k = optimalIterations(n)
        const stages = groverStages(n, target, k)
        const steps = amplitudeSteps(n, [target], k)
        // Stage 0 is the Hadamards, then one stage per half iteration, which is
        // exactly the shape of the amplitude list.
        expect(stages).toHaveLength(steps.length)
        for (let i = 0; i < stages.length; i += 1) {
          const state = fixGlobalSign(run(circuitOf(n, stepsThrough(stages, i))).statevector)
          for (let x = 0; x < 2 ** n; x += 1) {
            expect(state[x].re).toBeCloseTo(steps[i].amplitudes[x], 9)
            expect(state[x].im).toBeCloseTo(0, 9)
          }
        }
      }
    }
  })

  it('matches both against the geometry, at every iteration count', () => {
    for (const n of [2, 3, 4, 5]) {
      for (let k = 0; k <= 5; k += 1) {
        const amps = amplitudeSteps(n, [3], k)
        const fromArithmetic = markedProbability(amps[amps.length - 1].amplitudes, [3])
        expect(fromArithmetic).toBeCloseTo(successAfter(n, k, 1), 9)
      }
    }
  })

  it('matches the lab module for one marked item', () => {
    // lib/quantum/grover.js is what the lesson lab runs. The chapter's own
    // several-answers code has to reproduce it exactly in the single answer
    // case, or the figures and the lab would show different numbers.
    for (const n of [2, 3, 4]) {
      const lab = groverTimeline(n, 2, 3)
      const chapter = amplitudeSteps(n, [2], 3)
      expect(lab).toHaveLength(chapter.length)
      lab.forEach((step, i) => {
        step.amplitudes.forEach((a, x) => expect(a).toBeCloseTo(chapter[i].amplitudes[x], 12))
        expect(step.mean).toBeCloseTo(chapter[i].mean, 12)
      })
    }
  })

  it('keeps the register real and normalised the whole way through', () => {
    const n = 3
    const stages = groverStages(n, 5, 3)
    for (let i = 0; i < stages.length; i += 1) {
      const state = finalAmplitudes(n, 5, 3)
      const total = state.reduce((t, a) => t + a.re * a.re + a.im * a.im, 0)
      expect(total).toBeCloseTo(1, 9)
      for (const a of run(circuitOf(n, stepsThrough(stages, i))).statevector) {
        expect(Math.abs(a.im)).toBeLessThan(1e-9)
      }
    }
  })
})

describe('the oracle, which is part 02', () => {
  it('changes exactly one sign and no probability at all', () => {
    const n = 3
    const before = amplitudeSteps(n, [5], 1)[0].amplitudes
    const after = amplitudeSteps(n, [5], 1)[1].amplitudes
    after.forEach((a, i) => {
      expect(a * a).toBeCloseTo(before[i] * before[i], 12)
      expect(a).toBeCloseTo(i === 5 ? -before[i] : before[i], 12)
    })
  })
})

describe('the reflection, which is part 03', () => {
  it('works the N = 4 example the chapter walks through by hand', () => {
    const steps = amplitudeSteps(2, [3], 1)
    expect(steps[1].amplitudes).toEqual([0.5, 0.5, 0.5, -0.5])
    expect(meanOf(steps[1].amplitudes)).toBeCloseTo(0.25, 12)
    steps[2].amplitudes.forEach((a, i) => expect(a).toBeCloseTo(i === 3 ? 1 : 0, 12))
  })

  it('works the N = 16 self check', () => {
    const steps = amplitudeSteps(4, [0], 1)
    expect(meanOf(steps[1].amplitudes)).toBeCloseTo(0.21875, 12)
    expect(steps[2].amplitudes[0]).toBeCloseTo(0.6875, 12)
    expect(steps[2].amplitudes[0] ** 2).toBeCloseTo(0.47265625, 12)
  })

  it('conserves total probability, whatever N and however many iterations', () => {
    for (const n of [2, 3, 4, 5]) {
      for (const step of amplitudeSteps(n, [1], 6)) {
        expect(step.amplitudes.reduce((t, a) => t + a * a, 0)).toBeCloseTo(1, 9)
      }
    }
  })
})

describe('the count, which is parts 04 to 06', () => {
  it('agrees with the count the lesson lab uses, at every size in range', () => {
    for (let n = 2; n <= 12; n += 1) {
      expect(bestIterations(n, 1)).toBe(optimalIterations(n))
    }
  })

  it('is certain at N = 4 and nowhere else in range', () => {
    expect(isExact(2, 1)).toBe(true)
    expect(bestSuccess(2, 1)).toBeCloseTo(1, 12)
    for (let n = 3; n <= 12; n += 1) expect(isExact(n, 1)).toBe(false)
  })

  it('gives the 94.5 percent at N = 8 that the chapter quotes', () => {
    expect(bestSuccess(3, 1)).toBeGreaterThan(0.94)
    expect(bestSuccess(3, 1)).toBeLessThan(0.95)
  })

  it('gives about 804 iterations for a million candidates', () => {
    expect(bestIterations(20, 1)).toBe(804)
    expect(angleOf(20, 1)).toBeCloseTo(1 / 1024, 6)
    expect(classicalAverage(2 ** 20)).toBeCloseTo(524288.5, 6)
  })

  it('never does better than the best count, and comes back down past it', () => {
    for (const n of [2, 3, 4, 5, 8]) {
      const best = bestIterations(n, 1)
      for (let k = 0; k <= best; k += 1) {
        expect(successAfter(n, k, 1)).toBeLessThanOrEqual(bestSuccess(n, 1) + 1e-12)
      }
      expect(successAfter(n, best + 1, 1)).toBeLessThan(bestSuccess(n, 1))
    }
  })

  it('is near zero at about twice the best count, and then rises again', () => {
    // The curve is periodic, which is the honest version of "do not overshoot":
    // more iterations is not a monotone improvement in either direction, and a
    // run that has gone past the peak cannot be rescued by running longer
    // unless you know exactly where on the curve you are.
    for (const n of [4, 6, 8, 10]) {
      const best = bestIterations(n, 1)
      expect(successAfter(n, 2 * best, 1)).toBeLessThan(0.1)
      expect(successAfter(n, 3 * best, 1)).toBeGreaterThan(0.8)
    }
  })

  it('is back at the starting probability after twice the best count, at N = 4', () => {
    // The claim the over-rotation part makes in prose, as a number.
    expect(successAfter(2, 2, 1)).toBeCloseTo(0.25, 12)
    expect(successAfter(2, 0, 1)).toBeCloseTo(0.25, 12)
  })

  it('grows like root N, not like N', () => {
    for (const n of [6, 8, 10]) {
      const ratio = bestIterations(n + 2, 1) / bestIterations(n, 1)
      expect(ratio).toBeGreaterThan(1.8)
      expect(ratio).toBeLessThan(2.2)
    }
  })
})

describe('the circuit, which is part 07', () => {
  it('finds the marked candidate whichever one it is', () => {
    for (const n of [2, 3, 4]) {
      for (let target = 0; target < 2 ** n; target += 1) {
        const state = finalAmplitudes(n, target, optimalIterations(n))
        const probs = state.map((a) => a.re * a.re + a.im * a.im)
        const winner = probs.indexOf(Math.max(...probs))
        expect(winner).toBe(target)
        expect(probs[target]).toBeCloseTo(bestSuccess(n, 1), 8)
      }
    }
  })

  it('costs the gates the figure prints', () => {
    // Oracle: an X on each 0 wire, once before and once after, plus the
    // controlled Z. Diffusion: H and X on every wire, twice, plus that Z.
    expect(gatesPerIteration(3, 0b111)).toEqual({ oracle: 1, diffusion: 13, total: 14 })
    expect(gatesPerIteration(3, 0b000)).toEqual({ oracle: 7, diffusion: 13, total: 20 })
    expect(gatesPerIteration(4, 0b1111).diffusion).toBe(17)
  })

  it('uses no measurement anywhere in the run', () => {
    const gates = groverStages(3, 5, 2).flatMap((s) => s.steps).map(([type]) => type)
    expect(gates).not.toContain('MEASURE')
    expect(new Set(gates)).toEqual(new Set(['H', 'X', 'CZ']))
  })
})

describe('several answers, which is part 08', () => {
  it('needs fewer iterations as more candidates are marked', () => {
    const counts = [1, 2, 4, 8].map((m) => bestIterations(10, m))
    for (let i = 1; i < counts.length; i += 1) expect(counts[i]).toBeLessThan(counts[i - 1])
  })

  it('halves the count when the number of answers quadruples', () => {
    expect(bestIterations(10, 1) / bestIterations(10, 4)).toBeGreaterThan(1.8)
    expect(bestIterations(10, 1) / bestIterations(10, 4)).toBeLessThan(2.2)
  })

  it('works the worked example: four answers in a thousand', () => {
    expect(bestIterations(10, 4)).toBe(12)
    expect(bestIterations(10, 1)).toBe(25)
    // And running the M = 1 count when there are really four answers is worse
    // than not running the algorithm at all, which is the trap of that part.
    expect(successAfter(10, 25, 4)).toBeLessThan(4 / 1024)
  })

  it('amplifies every marked candidate equally', () => {
    const targets = [1, 9, 17, 25]
    const steps = amplitudeSteps(5, targets, bestIterations(5, targets.length))
    const final = steps[steps.length - 1].amplitudes
    for (const t of targets) expect(final[t]).toBeCloseTo(final[targets[0]], 12)
    expect(markedProbability(final, targets)).toBeGreaterThan(0.9)
  })
})

describe('the scaling, which is part 09', () => {
  it('halves the exponent rather than collapsing it', () => {
    for (const bits of [10, 20, 32, 64, 128]) {
      const row = scalingRow(bits)
      expect(row.quantumBits).toBeCloseTo(bits / 2, 9)
      expect(row.classicalBits).toBeCloseTo(bits - 1, 9)
    }
  })

  it('quotes the 128 bit case as about 2^64', () => {
    expect(humanCount(scalingRow(128).quantum)).toBe('about 2^64')
    expect(humanCount(scalingRow(128).classical)).toBe('about 2^127')
    expect(humanCount(1024)).toBe('1,024')
  })

  it('counts the classical worst case as N when one item is marked', () => {
    expect(classicalWorst(1024)).toBe(1024)
    expect(classicalAverage(1023)).toBeCloseTo(512, 9)
  })
})
