/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at the second intermediate chapter.
 *
 * As in chapter 6, gate application is the simulator's business and has its
 * own suite, so nothing here re-tests it. What is worth pinning is the
 * protocol itself, because every claim the chapter makes is a number this
 * suite can check: that the decoder recovers each message exactly, that the
 * travelling qubit carries nothing, that removing the entanglement leaves one
 * bit, and that an imperfect pair follows (1 + C)/2.
 *
 * The wire-order assertion is the one most likely to save someone later. Bob's
 * message is read off q0 then q1, which is the reverse of how a ket label
 * prints. A figure that read the label instead would look plausible and be
 * wrong on two of the four messages.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as renderBare, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SuperdenseCodingChapter from './SuperdenseCodingChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { concurrence, axis, marginal } from './figures/twoQubitMath.js'
import { circuitOf, run, allStates, labelOf } from './figures/registerMath.js'
import {
  DISTRIBUTE, DECODE, MESSAGES, messageFor, readWires, partialPair, successFor,
} from './figures/superdense.js'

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
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'superdense_coding.json',
)

/** The certain outcome of a circuit, or null if it is still spread out. */
const certainOutcome = (steps) => {
  const states = allStates(run(circuitOf(2, steps)), 2)
  const live = states.filter((s) => s.prob > 1e-9)
  return live.length === 1 ? live[0] : null
}

// Chapters name other lessons with <LessonLink>, which is a router Link.
const render = (ui, options) => renderBare(ui, { wrapper: MemoryRouter, ...options })

describe('SuperdenseCodingChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('superdense_coding')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<SuperdenseCodingChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures', () => {
    render(<SuperdenseCodingChapter page={1} />)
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

describe('the protocol delivers the message, which is parts 03 and 04', () => {
  it('recovers all four messages with certainty', () => {
    for (const m of MESSAGES) {
      const out = certainOutcome([...DISTRIBUTE, ...m.gates, ...DECODE])
      expect(out).not.toBeNull()
      expect(out.prob).toBeCloseTo(1, 9)
      expect(readWires(out.index)).toBe(m.bits)
    }
  })

  it('reads the wires and not the label, which differ on two messages', () => {
    // The chapter warns about this and the figures go through readWires. If a
    // figure used the ket label instead, 01 and 10 would come back swapped and
    // the other two would still look right.
    const swapped = MESSAGES.filter((m) => {
      const out = certainOutcome([...DISTRIBUTE, ...m.gates, ...DECODE])
      return out.label !== m.bits
    })
    expect(swapped.map((m) => m.bits).sort()).toEqual(['01', '10'])
  })

  it('sends each message to a different Bell state', () => {
    const reached = MESSAGES.map((m) => {
      const r = run(circuitOf(2, [...DISTRIBUTE, ...m.gates]))
      return { bits: m.bits, conc: concurrence(r.statevector), sig: allStates(r, 2).map((s) => s.amp.re.toFixed(3)).join(',') }
    })
    for (const r of reached) expect(r.conc).toBeCloseTo(1, 9)
    expect(new Set(reached.map((r) => r.sig)).size).toBe(4)
  })

  it('uses a decoder that is the distribution circuit reversed', () => {
    // Not a coincidence to be re-derived per figure: the two lists are the
    // same gates in the opposite order, which is why part 03 works at all.
    expect(DECODE.map((g) => g[0])).toEqual([...DISTRIBUTE].reverse().map((g) => g[0]))
  })
})

describe('the travelling qubit carries nothing, which is part 06', () => {
  it('leaves Alice half maximally mixed for every message', () => {
    for (const m of MESSAGES) {
      const r = run(circuitOf(2, [...DISTRIBUTE, ...m.gates]))
      const v = r.reducedStates[0]
      expect(Math.hypot(v.x, v.y, v.z)).toBeCloseTo(0, 9)
    }
  })

  it('gives an eavesdropper the same statistics in every basis', () => {
    for (let deg = 0; deg <= 180; deg += 20) {
      const basis = axis((deg * Math.PI) / 180)
      const readings = MESSAGES.map((m) => {
        const r = run(circuitOf(2, [...DISTRIBUTE, ...m.gates]))
        return marginal(r.statevector, 'A', basis)[0]
      })
      for (const p of readings) expect(p).toBeCloseTo(0.5, 9)
    }
  })
})

describe('removing the entanglement, which is part 05', () => {
  /** How many of the two bits survive, averaged over the four messages. */
  const bitsDelivered = (dist) => {
    let total = 0
    for (const pos of [0, 1]) {
      let agree = 0
      for (const m of MESSAGES) {
        for (const s of allStates(run(circuitOf(2, [...dist, ...m.gates, ...DECODE])), 2)) {
          if (readWires(s.index)[pos] === m.bits[pos]) agree += s.prob / MESSAGES.length
        }
      }
      total += Math.max(0, 2 * agree - 1)
    }
    return total
  }

  it('delivers both bits with a shared Bell pair', () => {
    expect(bitsDelivered(DISTRIBUTE)).toBeCloseTo(2, 6)
  })

  it('delivers exactly one bit with no pair at all', () => {
    // The X gate is visible on a lone qubit and the Z gate is not, so the
    // classical capacity turns up on its own. This is the number part 07 names.
    expect(bitsDelivered([])).toBeCloseTo(1, 6)
  })

  it('delivers nothing when the pair was prepared but never entangled', () => {
    expect(bitsDelivered([['H', 0]])).toBeCloseTo(0, 6)
  })

  it('confuses exactly the pairs the self check names', () => {
    // With no pair, 00 is confused with 10 and 01 with 11: the pairs that
    // differ only in the bit Z encodes.
    const reach = (bits) => {
      const out = {}
      for (const s of allStates(run(circuitOf(2, [...messageFor(bits).gates, ...DECODE])), 2)) {
        if (s.prob > 1e-9) out[readWires(s.index)] = true
      }
      return Object.keys(out).sort().join('|')
    }
    expect(reach('00')).toBe(reach('10'))
    expect(reach('01')).toBe(reach('11'))
    expect(reach('00')).not.toBe(reach('01'))
  })
})

describe('an imperfect pair, which is part 08', () => {
  const successAt = (theta) => {
    let total = 0
    for (const m of MESSAGES) {
      for (const s of allStates(run(circuitOf(2, [...partialPair(theta), ...m.gates, ...DECODE])), 2)) {
        if (readWires(s.index) === m.bits) total += s.prob / MESSAGES.length
      }
    }
    return total
  }

  it('follows (1 + C) / 2 exactly, which is the formula in the prose', () => {
    for (let deg = 0; deg <= 45; deg += 5) {
      const theta = (deg * Math.PI) / 180
      const conc = concurrence(run(circuitOf(2, partialPair(theta))).statevector)
      expect(successAt(theta)).toBeCloseTo(successFor(conc), 9)
    }
  })

  it('is certain with a perfect pair and a half with none', () => {
    expect(successAt(Math.PI / 4)).toBeCloseTo(1, 9)
    // Not 0.25: one of the two bits never needed the pair.
    expect(successAt(0)).toBeCloseTo(0.5, 9)
  })

  it('gives 90% at C = 0.8, which is the self check in part 08', () => {
    expect(successFor(0.8)).toBeCloseTo(0.9, 9)
  })
})

describe('the labelling the chapter warns about', () => {
  it('prints q1 before q0, so a label is the message reversed', () => {
    expect(labelOf(1, 2)).toBe('01')
    expect(readWires(1)).toBe('10')
    expect(labelOf(2, 2)).toBe('10')
    expect(readWires(2)).toBe('01')
  })
})
