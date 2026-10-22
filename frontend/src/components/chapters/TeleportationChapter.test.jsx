/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at the third intermediate chapter.
 *
 * As in chapters 6 and 7, gate application belongs to the simulator and is not
 * re-tested here. What is pinned is every number the chapter quotes at the
 * reader, and there are more of them than usual: four branch probabilities,
 * four corrections, an exactly maximally mixed marginal, a fidelity of exactly
 * 1 after correction, entanglement swapping at full strength on all four
 * branches, and the classical bound of two thirds.
 *
 * The correction table is the assertion that matters most. Get one branch's
 * repair wrong and three quarters of the protocol still looks right, which is
 * exactly the kind of error that survives a visual check.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as renderBare, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TeleportationChapter from './TeleportationChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { circuitOf, run, collapseOn } from './figures/registerMath.js'
import { concurrence } from './figures/twoQubitMath.js'
import {
  prepare, PAIR, BELL_MEAS, BRANCHES, SAMPLE_STATES, blochOf, blochOfAmps,
  branchState, correct, fidelityOf, CLASSICAL_FIDELITY, partialPair,
} from './figures/teleport.js'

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
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'quantum_teleportation.json',
)

/* A handful of states spread over the sphere, including ones with a real y
   component. A protocol tested only on |0> and |+> would pass with the phase
   handling completely broken. */
const PROBES = [
  [0, 0], [Math.PI / 2, 0], [Math.PI / 2, Math.PI / 2], [1.1, 0.7],
  [2.5, 2.0], [0.4, 5.1], [Math.PI, 0],
]

// Chapters name other lessons with <LessonLink>, which is a router Link.
const render = (ui, options) => renderBare(ui, { wrapper: MemoryRouter, ...options })

describe('TeleportationChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('quantum_teleportation')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<TeleportationChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures', () => {
    render(<TeleportationChapter page={1} />)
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

describe('the four branches, which is part 03', () => {
  it('gives every branch probability exactly a quarter, for every state', () => {
    // Not approximately. Anything else would let Alice signal by choosing what
    // to send, which is the argument the worked example makes.
    for (const [t, p] of PROBES) {
      for (const b of BRANCHES) {
        expect(branchState(t, p, b.q0, b.q1).p).toBeCloseTo(0.25, 9)
      }
    }
  })

  it('covers all four combinations of the two bits exactly once', () => {
    expect(BRANCHES.map((b) => b.bits).sort()).toEqual(['00', '01', '10', '11'])
    for (const b of BRANCHES) expect(b.bits).toBe(`${b.q0}${b.q1}`)
  })

  it('distorts the state by the sign flips the branch records', () => {
    for (const [t, p] of PROBES) {
      const want = blochOf(t, p)
      for (const b of BRANCHES) {
        const got = blochOfAmps(branchState(t, p, b.q0, b.q1).amps)
        expect(got.x).toBeCloseTo(want.x * b.flip.x, 6)
        expect(got.y).toBeCloseTo(want.y * b.flip.y, 6)
        expect(got.z).toBeCloseTo(want.z * b.flip.z, 6)
      }
    }
  })
})

describe('the correction, which is part 04', () => {
  it('recovers the state exactly on every branch and every state', () => {
    for (const [t, p] of PROBES) {
      const want = blochOf(t, p)
      for (const b of BRANCHES) {
        const { amps } = branchState(t, p, b.q0, b.q1)
        const fixed = blochOfAmps(correct(amps, b.gates))
        expect(fidelityOf(fixed, want)).toBeCloseTo(1, 9)
      }
    }
  })

  it('needs X exactly when q1 read 1, and Z exactly when q0 read 1', () => {
    // The rule the chapter states in prose, checked against the table.
    for (const b of BRANCHES) {
      expect(b.gates.includes('X')).toBe(b.q1 === 1)
      expect(b.gates.includes('Z')).toBe(b.q0 === 1)
    }
  })

  it('fails on three branches out of four if the correction is skipped', () => {
    const [t, p] = [1.1, 0.7]
    const want = blochOf(t, p)
    const perfect = BRANCHES.filter((b) => {
      const got = blochOfAmps(branchState(t, p, b.q0, b.q1).amps)
      return fidelityOf(got, want) > 0.999
    })
    expect(perfect).toHaveLength(1)
    expect(perfect[0].bits).toBe('00')
  })

  it('fails if the wrong branch\'s correction is applied', () => {
    const [t, p] = [1.1, 0.7]
    const want = blochOf(t, p)
    for (const actual of BRANCHES) {
      for (const used of BRANCHES) {
        const { amps } = branchState(t, p, actual.q0, actual.q1)
        const fid = fidelityOf(blochOfAmps(correct(amps, used.gates)), want)
        if (used.bits === actual.bits) expect(fid).toBeCloseTo(1, 9)
        else expect(fid).toBeLessThan(0.999)
      }
    }
  })
})

describe('nothing arrives early, which is part 05', () => {
  it('leaves Bob maximally mixed for every state Alice might send', () => {
    for (const [t, p] of PROBES) {
      const r = run(circuitOf(3, [...prepare(t, p), ...PAIR, ...BELL_MEAS]))
      const v = r.reducedStates[2]
      expect(Math.hypot(v.x, v.y, v.z)).toBeCloseTo(0, 9)
    }
  })

  it('leaves him maximally mixed at every point on a sweep of both dials', () => {
    // The figure invites the reader to drag two sliders and watch nothing
    // happen. This is that sweep.
    for (let td = 0; td <= 180; td += 30) {
      for (let pd = 0; pd <= 360; pd += 60) {
        const r = run(circuitOf(3, [
          ...prepare((td * Math.PI) / 180, (pd * Math.PI) / 180), ...PAIR, ...BELL_MEAS,
        ]))
        const v = r.reducedStates[2]
        expect(Math.hypot(v.x, v.y, v.z)).toBeCloseTo(0, 9)
      }
    }
  })
})

describe('entanglement swapping, which is part 07', () => {
  const MAKE_PAIRS = [['H', 0], ['CX', [1], [0]], ['H', 2], ['CX', [3], [2]]]
  const SWAP_MEAS = [['CX', [2], [1]], ['H', 1]]

  it('starts with the outer two qubits unrelated', () => {
    const before = run(circuitOf(4, MAKE_PAIRS))
    // q0 is entangled with q1, not with q3, so collapsing the inner pair of a
    // state that has not been Bell measured leaves the outer two separable.
    const first = collapseOn(before, 4, 1, 0)
    const second = collapseOn({ statevector: first.state }, 3, 1, 0)
    expect(concurrence(second.state)).toBeCloseTo(0, 9)
  })

  it('leaves the outer two maximally entangled on every branch', () => {
    const after = run(circuitOf(4, [...MAKE_PAIRS, ...SWAP_MEAS]))
    for (const a of [0, 1]) {
      for (const b of [0, 1]) {
        const first = collapseOn(after, 4, 1, a)
        const second = collapseOn({ statevector: first.state }, 3, 1, b)
        expect(first.p * second.p).toBeCloseTo(0.25, 9)
        expect(concurrence(second.state)).toBeCloseTo(1, 9)
      }
    }
  })
})

describe('the classical benchmark, which is part 08', () => {
  /** Measure along z, send the bit, prepare that basis state. */
  const measureAndResend = (theta) => {
    const p0 = Math.cos(theta / 2) ** 2
    return p0 * p0 + (1 - p0) * (1 - p0)
  }

  it('averages to two thirds over the sphere', () => {
    // The number the chapter quotes twice. Averaged with the correct measure:
    // states uniform on the sphere means cos(theta) uniform on [-1, 1].
    const N = 20000
    let total = 0
    for (let i = 0; i < N; i += 1) {
      const z = -1 + (2 * (i + 0.5)) / N
      total += measureAndResend(Math.acos(z)) / N
    }
    expect(total).toBeCloseTo(CLASSICAL_FIDELITY, 4)
  })

  it('is perfect on the poles and worst on the equator', () => {
    expect(measureAndResend(0)).toBeCloseTo(1, 9)
    expect(measureAndResend(Math.PI)).toBeCloseTo(1, 9)
    expect(measureAndResend(Math.PI / 2)).toBeCloseTo(0.5, 9)
  })

  it('reaches fidelity 1 with a perfect pair and drops with a worse one', () => {
    const avg = (theta) => {
      let total = 0
      const probes = PROBES
      for (const [t, p] of probes) {
        const want = blochOf(t, p)
        const full = run(circuitOf(3, [...prepare(t, p), ...partialPair(theta), ...BELL_MEAS]))
        for (const b of BRANCHES) {
          const first = collapseOn(full, 3, 0, b.q0)
          if (first.p < 1e-12) continue
          const second = collapseOn({ statevector: first.state }, 2, 0, b.q1)
          if (second.p < 1e-12) continue
          const got = blochOfAmps(correct(second.state, b.gates))
          total += ((first.p * second.p) * fidelityOf(got, want)) / probes.length
        }
      }
      return total
    }
    expect(avg(Math.PI / 4)).toBeCloseTo(1, 9)
    expect(avg(Math.PI / 8)).toBeLessThan(1)
    expect(avg(Math.PI / 8)).toBeGreaterThan(avg(0))
  })
})

describe('the sample states the figures share', () => {
  it('includes one with a real y component, so phase is actually tested', () => {
    const ys = SAMPLE_STATES.map((s) => Math.abs(blochOf(s.theta, s.phi).y))
    expect(Math.max(...ys)).toBeGreaterThan(0.5)
  })
})
