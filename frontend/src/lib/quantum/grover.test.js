/**
 * Grover's algorithm timeline.
 *
 * The module docstring records why this exists: the old lab was hardwired to
 * N = 4 with one iteration, where one iteration happens to be exact, so every
 * reader came away believing Grover is deterministic and needs a single pass.
 * Both are false. These tests pin the two facts that correct that — the
 * amplitude only *approaches* certainty, and going past the optimum makes it
 * worse again — plus the step-by-step structure the visualiser scrubs through.
 */

import { describe, expect, it } from 'vitest'
import {
  groverTimeline,
  iterationOutline,
  optimalIterations,
  successCurve,
} from './grover.js'

/** Probability of the marked item at a given step. */
const hit = (step, target) => step.amplitudes[target] ** 2

const totalProbability = step =>
  step.amplitudes.reduce((sum, a) => sum + a * a, 0)

describe('optimalIterations', () => {
  it('floors rather than rounds', () => {
    // N = 4 puts the exact optimum at 1.57 iterations. Rounding to 2 overshoots
    // all the way back down to 25%, which is the bug this replaced.
    expect(optimalIterations(2)).toBe(1)
  })

  it('grows like sqrt(N)', () => {
    expect(optimalIterations(3)).toBe(2)    // N = 8
    expect(optimalIterations(4)).toBe(3)    // N = 16
    expect(optimalIterations(6)).toBe(6)    // N = 64
    expect(optimalIterations(8)).toBe(12)   // N = 256
  })

  it('never returns zero, so the visualiser always has an iteration to show', () => {
    expect(optimalIterations(1)).toBeGreaterThanOrEqual(1)
  })

  it('picks the k that actually maximises the success curve', () => {
    // The real contract: the number the UI defaults to has to be the best one.
    for (const n of [2, 3, 4, 5, 6]) {
      const best = optimalIterations(n)
      const curve = successCurve(n, best + 3)
      const peak = curve.reduce((a, b) => (b.p > a.p ? b : a))

      expect(peak.k).toBe(best)
    }
  })
})

describe('groverTimeline', () => {
  it('starts in an equal superposition over all N candidates', () => {
    const [first] = groverTimeline(3, 5, 2)

    expect(first.kind).toBe('superposition')
    expect(first.amplitudes).toHaveLength(8)
    for (const amplitude of first.amplitudes) {
      expect(amplitude).toBeCloseTo(1 / Math.sqrt(8), 12)
    }
    expect(first.oracleActive).toBe(false)
  })

  it('emits two half-steps per iteration plus the starting state', () => {
    // The scrubber indexes into this directly, so the length is load-bearing.
    expect(groverTimeline(3, 5, 1)).toHaveLength(3)
    expect(groverTimeline(3, 5, 3)).toHaveLength(7)
    expect(groverTimeline(3, 5, 0)).toHaveLength(1)
  })

  it('alternates oracle and diffusion, labelled by iteration', () => {
    const steps = groverTimeline(3, 5, 2)

    expect(steps.map(s => s.kind)).toEqual([
      'superposition', 'oracle', 'diffusion', 'oracle', 'diffusion',
    ])
    expect(steps.map(s => s.iteration)).toEqual([0, 1, 1, 2, 2])
  })

  it('flags only the oracle steps, so the marked item highlights at the right moment', () => {
    const steps = groverTimeline(3, 5, 2)
    expect(steps.map(s => s.oracleActive)).toEqual([false, true, false, true, false])
  })

  it('has the oracle flip the sign and move no probability at all', () => {
    // The point learners miss: the oracle alone changes nothing measurable.
    // A bar chart drawn from probabilities looks identical before and after,
    // which is exactly why the sign has to be shown.
    const [start, afterOracle] = groverTimeline(3, 5, 1)

    expect(afterOracle.amplitudes[5]).toBeCloseTo(-start.amplitudes[5], 12)
    afterOracle.amplitudes.forEach((a, i) => {
      expect(a * a).toBeCloseTo(start.amplitudes[i] ** 2, 12)
    })
  })

  it('leaves every unmarked amplitude untouched by the oracle', () => {
    const [start, afterOracle] = groverTimeline(3, 5, 1)

    afterOracle.amplitudes.forEach((a, i) => {
      if (i !== 5) expect(a).toBeCloseTo(start.amplitudes[i], 12)
    })
  })

  it('has diffusion lift the marked amplitude above all others', () => {
    const steps = groverTimeline(3, 5, 1)
    const afterDiffusion = steps[2]

    afterDiffusion.amplitudes.forEach((a, i) => {
      if (i !== 5) expect(afterDiffusion.amplitudes[5]).toBeGreaterThan(a)
    })
  })

  it('reports the mean the diffusion step reflected about', () => {
    // The visualiser draws this as a line; taking it from the post-reflection
    // amplitudes instead would draw the wrong line.
    const steps = groverTimeline(3, 5, 1)
    const afterOracle = steps[1]
    const afterDiffusion = steps[2]

    const meanBefore = afterOracle.amplitudes.reduce((s, a) => s + a, 0) / 8
    expect(afterDiffusion.mean).toBeCloseTo(meanBefore, 12)

    // Reflection about the mean, verbatim.
    afterDiffusion.amplitudes.forEach((a, i) => {
      expect(a).toBeCloseTo(2 * meanBefore - afterOracle.amplitudes[i], 12)
    })
  })

  it('stays normalised at every step', () => {
    for (const step of groverTimeline(4, 9, 6)) {
      expect(totalProbability(step)).toBeCloseTo(1, 10)
    }
  })

  it('climbs toward but never reaches certainty at N = 8', () => {
    const steps = groverTimeline(3, 5, 2)
    const afterFirst = hit(steps[2], 5)
    const afterSecond = hit(steps[4], 5)

    expect(afterFirst).toBeGreaterThan(1 / 8)
    expect(afterSecond).toBeGreaterThan(afterFirst)
    expect(afterSecond).toBeLessThan(1)
  })

  it('over-rotates past the optimum instead of saturating', () => {
    // The headline correction. Running more iterations is not "more thorough";
    // it walks the amplitude back down.
    const best = optimalIterations(3)
    const steps = groverTimeline(3, 5, best + 3)

    const atBest = hit(steps[2 * best], 5)
    const wayPast = hit(steps[2 * (best + 3)], 5)

    expect(wayPast).toBeLessThan(atBest)
  })

  it('is exact at N = 4 — the special case that misled the old lab', () => {
    const steps = groverTimeline(2, 3, 1)
    expect(hit(steps[2], 3)).toBeCloseTo(1, 10)
  })

  it('works for any target index, not just the last', () => {
    for (const target of [0, 1, 5, 7]) {
      const steps = groverTimeline(3, target, optimalIterations(3))
      const final = steps[steps.length - 1]
      const winner = final.amplitudes.indexOf(Math.max(...final.amplitudes))

      expect(winner).toBe(target)
    }
  })
})

describe('successCurve', () => {
  it('starts at the uniform 1/N and includes k = 0', () => {
    const curve = successCurve(3, 4)

    expect(curve).toHaveLength(5)
    expect(curve[0]).toMatchObject({ k: 0 })
    expect(curve[0].p).toBeCloseTo(1 / 8, 12)
  })

  it('agrees with the amplitudes the timeline actually produces', () => {
    // Two independent derivations — the closed form and the step-by-step
    // simulation — must not drift apart, or the curve and the bars disagree
    // on screen.
    const n = 4
    const target = 9
    const iterations = 5
    const curve = successCurve(n, iterations)
    const steps = groverTimeline(n, target, iterations)

    for (let k = 0; k <= iterations; k += 1) {
      expect(curve[k].p).toBeCloseTo(steps[2 * k].amplitudes[target] ** 2, 10)
    }
  })

  it('comes back down after the peak', () => {
    const best = optimalIterations(4)
    const curve = successCurve(4, best + 4)

    expect(curve[best + 4].p).toBeLessThan(curve[best].p)
  })

  it('stays a probability throughout', () => {
    for (const { p } of successCurve(5, 20)) {
      expect(p).toBeGreaterThanOrEqual(0)
      expect(p).toBeLessThanOrEqual(1)
    }
  })
})

describe('iterationOutline', () => {
  it('lays out one full iteration: oracle, then the diffusion sandwich', () => {
    const outline = iterationOutline(3)

    // H^n · oracle · H^n · X^n · CZ · X^n · H^n
    expect(outline.map(op => op.gate)).toEqual([
      'H', 'H', 'H',
      'CZ',
      'H', 'H', 'H',
      'X', 'X', 'X',
      'CZ',
      'X', 'X', 'X',
      'H', 'H', 'H',
    ])
  })

  it('labels the marking step so it is distinguishable from the diffusion CZ', () => {
    const outline = iterationOutline(3)
    const labelled = outline.filter(op => op.gate === 'CZ').map(op => op.label)

    expect(labelled).toEqual(['Oracle', 'CZ'])
  })

  it('spans the whole register', () => {
    const outline = iterationOutline(4)
    const touched = new Set(outline.map(op => op.target))

    expect([...touched].sort()).toEqual([0, 1, 2, 3])
  })
})
