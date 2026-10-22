/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at quantum error correction.
 *
 * Error correction is the one topic in the course where a figure can be wrong
 * and still look completely convincing. "The state was repaired" is a claim
 * about a fidelity, and a picture of a green tick renders identically whether
 * the fidelity is 1.0 or 0.4. So the assertions that earn their keep here are
 * the ones that check the physics rather than the markup.
 *
 * Three groups of them.
 *
 * The first pins what the code actually does, on the project's own statevector
 * engine, for a superposition rather than for a bit: every single X error is
 * located and undone exactly, at every logical angle, and no data qubit is
 * ever measured. If that stopped being true the chapter would still render.
 *
 * The second pins the chapter's central claim, which is the one most easily
 * faked. A partial rotation is not corrected approximately. The two branches
 * of the syndrome measurement come back at fidelity exactly 1, and their
 * probabilities match cos^2 and sin^2 of half the rotation angle in closed
 * form. A figure that quietly rounded, or that ran a full flip and called it a
 * rotation, would fail here and nowhere else.
 *
 * The third pins the honest accounting, because it is the part a well meaning
 * edit is most likely to "fix": under depolarizing noise the three qubit code
 * is worse than a bare qubit at every error rate, and `breakEven` must return
 * null rather than a plausible looking number.
 *
 * After that, the ordinary chapter invariants: every page renders, figures are
 * numbered across the whole chapter rather than per page, and the plain-voice
 * rule holds in the DOM and in the lesson JSON.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as renderBare, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QecChapter from './QecChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  CLAIMS, CODES, DATA_QUBITS, PAULIS, SYNDROME_TABLE,
  blindSpots, branchOf, branches, breakEven, cloneFidelity, codeById,
  commutes, concatCost, concatenate, copyOutput, detectsAllSingles, errorTable,
  helps, linearOutput, locate, logicalError, marginalLengths, rotationWeights,
  singleError, syndromeOf,
} from './figures/qec.js'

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
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'quantum_error_correction.json',
)

/* Angles chosen to include the two classical states, the equator, and three
   places where alpha and beta are irrational and unequal. The code is not
   allowed to work better at any of them. */
const ANGLES = [0, 0.4, 1.1, Math.PI / 2, 2.3, Math.PI]

// Chapters name other lessons with <LessonLink>, which is a router Link.
const render = (ui, options) => renderBare(ui, { wrapper: MemoryRouter, ...options })

describe('QecChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('quantum_error_correction')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QecChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor('quantum_error_correction')
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<QecChapter page={i} />)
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
    expect(CHAPTER_LESSON_IDS).toContain('quantum_error_correction')
    const declared = chapterPagesFor('quantum_error_correction').flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(10)
  })

  it('keeps em dashes out of the lesson content too', () => {
    expect(readFileSync(contentPath(), 'utf8')).not.toContain('—')
  })

  it('drops the JSON theory the chapter replaces, and keeps what it does not', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    expect(json.theory).toBeUndefined()
    expect(json.basic_codes).toBeUndefined()
    expect(json.circuit_examples).toBeUndefined()
    expect(json.syndrome_measurement).toBeUndefined()
    expect(json.simulation).toBeTruthy()
    expect(json.simulation.type).toBe('qec_lab')
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThan(0)
  })

  it('does not let a quiz explanation say the code keeps copies', () => {
    // "It keeps three copies and votes" is the single most common wrong
    // summary of the subject, and a quiz explanation is the worst place to
    // leave it standing. The quiz must also carry the two corrections the
    // chapter is built around: the discretisation, and the fact that a code
    // blind to phase errors makes things worse.
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    const text = json.quiz.map((q) => `${q.question} ${q.explanation}`).join(' ')
    expect(text).toMatch(/no-cloning|not two copies|spreads/i)
    expect(text).toMatch(/discrete|projects the register|collapses it onto/i)
    expect(text).toMatch(/phase/i)
    expect(text).toMatch(/threshold/i)
  })
})

describe('the code does what the chapter says it does', () => {
  it('locates and undoes every single bit flip, at every logical angle', () => {
    for (const theta of ANGLES) {
      for (const qubit of DATA_QUBITS) {
        const branch = branchOf(theta, { qubit, type: 'X' })
        expect(branch.accused).toBe(qubit)
        expect(branch.prob).toBeCloseTo(1, 9)
        expect(branch.fidelity).toBeCloseTo(1, 9)
      }
    }
  })

  it('reads the same syndrome whatever state is being protected', () => {
    // This is the property that makes the whole scheme legal. If the syndrome
    // depended on theta, reading it would be reading the data.
    for (const qubit of DATA_QUBITS) {
      const codes = ANGLES.map((theta) => branchOf(theta, { qubit, type: 'X' }).syndrome)
      expect(new Set(codes).size).toBe(1)
    }
  })

  it('agrees with the syndrome table the chapter prints', () => {
    for (const row of SYNDROME_TABLE) {
      expect(row.accused).toBe(locate(row.s1, row.s2))
    }
    expect(SYNDROME_TABLE.map((r) => r.accused)).toEqual([null, 0, 1, 2])
  })

  it('leaves the register alone when there is no error', () => {
    for (const theta of ANGLES) {
      const branch = branchOf(theta, {})
      expect(branch.syndrome).toBe('00')
      expect(branch.fidelity).toBeCloseTo(1, 9)
    }
  })

  it('is blind to a phase flip, and says so by destroying the state', () => {
    // The failure has to be checked at a superposition. At theta = 0 a Z error
    // does nothing at all, which is exactly the reason a classical code looks
    // adequate until someone encodes something quantum.
    const branch = branchOf(Math.PI / 2, { qubit: 1, type: 'Z' })
    expect(branch.syndrome).toBe('00')
    expect(branch.fidelity).toBeCloseTo(0, 9)

    const classical = branchOf(0, { qubit: 1, type: 'Z' })
    expect(classical.fidelity).toBeCloseTo(1, 9)
  })

  it('catches the bit half of a Y error and still loses the state', () => {
    // A syndrome firing is not the same as a state being saved, and part 06
    // makes that distinction out loud.
    const branch = branchOf(Math.PI / 2, { qubit: 0, type: 'Y' })
    expect(branch.syndrome).toBe('10')
    expect(branch.fidelity).toBeCloseTo(0, 9)
  })
})

describe('the phase flip code is the same code in the other basis', () => {
  it('repairs every phase flip exactly', () => {
    for (const theta of ANGLES) {
      for (const qubit of DATA_QUBITS) {
        const branch = branchOf(theta, { basis: 'phase', qubit, type: 'Z' })
        expect(branch.accused).toBe(qubit)
        expect(branch.fidelity).toBeCloseTo(1, 9)
      }
    }
  })

  it('has the first code blind spot, reversed', () => {
    const branch = branchOf(Math.PI / 2, { basis: 'phase', qubit: 1, type: 'X' })
    expect(branch.syndrome).toBe('00')
    expect(branch.fidelity).toBeCloseTo(0, 9)
  })

  it('produces the same syndromes as the bit flip code, error for error', () => {
    // The two codes differ by a Hadamard on each data qubit and nothing else,
    // so a Z here must read exactly what an X reads there.
    for (const qubit of DATA_QUBITS) {
      const bit = branchOf(Math.PI / 2, { qubit, type: 'X' })
      const phase = branchOf(Math.PI / 2, { basis: 'phase', qubit, type: 'Z' })
      expect(phase.syndrome).toBe(bit.syndrome)
    }
  })
})

describe('the measurement is what makes a continuous error discrete', () => {
  it('splits a partial rotation into exactly two branches, both exact', () => {
    for (const eps of [0.05, 0.4, 1.0, 2.0, 3.0]) {
      const rows = branches(Math.PI / 2, { qubit: 2, type: 'RX', eps })
      expect(rows).toHaveLength(2)
      for (const row of rows) {
        // Not "close to 1". Exactly 1, to within floating point. If a code
        // only repaired a small error approximately, error correction would
        // not work and this is the assertion that would notice.
        expect(row.fidelity).toBeCloseTo(1, 9)
      }
      expect(rows.map((r) => r.syndrome).sort()).toEqual(['00', '01'])
    }
  })

  it('matches the closed form for how often the syndrome fires', () => {
    for (const eps of [0.05, 0.4, 1.0, 2.0, 3.0]) {
      const rows = branches(Math.PI / 2, { qubit: 2, type: 'RX', eps })
      const fired = rows.find((r) => r.accused !== null)
      const quiet = rows.find((r) => r.accused === null)
      expect(fired.prob).toBeCloseTo(Math.sin(eps / 2) ** 2, 9)
      expect(quiet.prob).toBeCloseTo(Math.cos(eps / 2) ** 2, 9)
    }
  })

  it('keeps the Pauli weights on four rows, for any axis and any angle', () => {
    for (const axis of ['x', 'y', 'z', 'tilted']) {
      for (const eps of [0, 0.3, 1.4, Math.PI]) {
        const w = rotationWeights(eps, axis)
        const total = PAULIS.reduce((sum, p) => sum + w[p.id], 0)
        expect(total).toBeCloseTo(1, 12)
      }
    }
    expect(rotationWeights(0, 'tilted').I).toBeCloseTo(1, 12)
    expect(rotationWeights(Math.PI, 'x').X).toBeCloseTo(1, 12)
  })
})

describe('encoding is not copying, and the figures say so with the same number', () => {
  it('leaves each physical qubit with a Bloch vector of length |cos theta|', () => {
    for (const theta of ANGLES) {
      for (const length of marginalLengths(theta)) {
        expect(length).toBeCloseTo(Math.abs(Math.cos(theta)), 9)
      }
    }
    // The equator is the case the prose quotes: no physical qubit holds
    // anything, while a copy would put all three at 1.
    expect(marginalLengths(Math.PI / 2)[0]).toBeCloseTo(0, 9)
    expect(marginalLengths(0)[0]).toBeCloseTo(1, 9)
  })

  it('puts the cloning fidelity at exactly one half on the equator', () => {
    expect(cloneFidelity(0)).toBeCloseTo(1, 12)
    expect(cloneFidelity(Math.PI)).toBeCloseTo(1, 12)
    expect(cloneFidelity(Math.PI / 2)).toBeCloseTo(0.5, 12)
  })

  it('agrees with the two amplitude rows the figure draws', () => {
    for (const theta of ANGLES) {
      const forced = linearOutput(theta)
      const wanted = copyOutput(theta)
      const overlap = forced.reduce((sum, row, i) => sum + row.amp * wanted[i].amp, 0)
      expect(overlap ** 2).toBeCloseTo(cloneFidelity(theta), 12)
      // Linearity produces an entangled pair: nothing on the mixed kets.
      expect(forced[1].amp).toBe(0)
      expect(forced[2].amp).toBe(0)
    }
  })
})

describe('a code is a list of Pauli checks', () => {
  it('reads a syndrome by counting anticommuting positions', () => {
    expect(commutes('ZZI', 'IXI')).toBe(false)
    expect(commutes('ZZI', 'IZI')).toBe(true)
    expect(commutes('XZZXI', 'IZIII')).toBe(true)
    // Two positions differ and neither is identity, so it commutes overall.
    expect(commutes('XXII', 'ZZII')).toBe(true)
  })

  it('reproduces the three qubit code the rest of the chapter simulated', () => {
    // The stabiliser route and the statevector route are separate
    // implementations of the same code, so they are worth checking against
    // each other rather than each against a hand-typed table.
    const code = codeById('bitflip')
    for (const qubit of DATA_QUBITS) {
      const fromPaulis = syndromeOf(code, singleError(3, qubit, 'X')).join('')
      const fromEngine = branchOf(Math.PI / 2, { qubit, type: 'X' }).syndrome
      expect(fromPaulis).toBe(fromEngine)
    }
    expect(syndromeOf(code, 'IZI')).toEqual([0, 0])
  })

  it('gives the three qubit codes three blind spots and the distance 3 codes none', () => {
    expect(blindSpots(codeById('bitflip'))).toBe(3)
    expect(blindSpots(codeById('phaseflip'))).toBe(3)
    for (const id of ['shor', 'steane', 'five']) {
      expect(detectsAllSingles(codeById(id))).toBe(true)
      expect(blindSpots(codeById(id))).toBe(0)
    }
  })

  it('keeps the distance in [[n,k,d]] honest against what the checks can see', () => {
    for (const code of CODES) {
      expect(code.notation).toBe(`[[${code.n},${code.k},${code.d}]]`)
      expect(code.stabilisers).toHaveLength(code.n - code.k)
      for (const s of code.stabilisers) expect(s).toHaveLength(code.n)
      // Distance 3 is exactly the claim that every single error is seen.
      expect(detectsAllSingles(code)).toBe(code.d >= 3)
    }
  })

  it('splits the Shor code into inner bit checks and outer phase checks', () => {
    const shor = codeById('shor')
    for (let q = 0; q < 9; q += 1) {
      const z = syndromeOf(shor, singleError(9, q, 'Z'))
      // A Z is invisible to every one of the six Z parity checks, and caught
      // by the outer X checks instead. That is the nesting doing its job.
      expect(z.slice(0, 6)).toEqual([0, 0, 0, 0, 0, 0])
      expect(z.slice(6).some(Boolean)).toBe(true)

      const x = syndromeOf(shor, singleError(9, q, 'X'))
      expect(x.slice(6)).toEqual([0, 0])
      expect(x.slice(0, 6).some(Boolean)).toBe(true)
    }
    // Two Zs in the same block are degenerate: invisible and harmless.
    expect(syndromeOf(shor, 'ZZIIIIIII')).toEqual(new Array(8).fill(0))
    expect(errorTable(shor)).toHaveLength(27)
  })
})

describe('the accounting, including the part that is unflattering', () => {
  it('gives the bit flip channel a break-even point at exactly one half', () => {
    expect(logicalError(0.1, 'bitflip')).toBeCloseTo(3 * 0.01 - 2 * 0.001, 12)
    expect(breakEven('bitflip')).toBeCloseTo(0.5, 6)
    expect(helps(0.1, 'bitflip')).toBe(true)
    expect(helps(0.6, 'bitflip')).toBe(false)
  })

  it('refuses to invent a threshold for depolarizing noise', () => {
    // The three qubit code cannot touch a Z error and there are three qubits
    // for one to land on, so it is worse than a bare qubit everywhere. A
    // plausible looking number here would be the most damaging bug in the
    // chapter, because nothing on screen would look wrong.
    expect(breakEven('depolarizing')).toBeNull()
    for (const p of [1e-4, 1e-3, 0.01, 0.1, 0.3]) {
      expect(logicalError(p, 'depolarizing')).toBeGreaterThan(p)
      expect(helps(p, 'depolarizing')).toBe(false)
    }
  })

  it('falls doubly exponentially under concatenation, below break-even', () => {
    const ladder = concatenate(0.05, 4, 'bitflip')
    expect(ladder).toHaveLength(5)
    for (let i = 1; i < ladder.length; i += 1) {
      expect(ladder[i]).toBeLessThan(ladder[i - 1])
      expect(ladder[i]).toBeCloseTo(logicalError(ladder[i - 1], 'bitflip'), 12)
    }
    expect(ladder[4]).toBeLessThan(1e-12)
    expect(concatCost(4)).toBe(81)
  })

  it('runs the ladder the other way above break-even', () => {
    const ladder = concatenate(0.6, 3, 'bitflip')
    for (let i = 1; i < ladder.length; i += 1) {
      expect(ladder[i]).toBeGreaterThan(ladder[i - 1])
    }
  })

  it('marks the copying and phase claims as false in the claims table', () => {
    const byId = Object.fromEntries(CLAIMS.map((c) => [c.id, c]))
    expect(byId.copy.holds).toBe(false)
    expect(byId.measure.holds).toBe(false)
    expect(byId.discrete.holds).toBe(false)
    expect(byId.three.holds).toBe(false)
    expect(byId.threshold.holds).toBe(true)
    for (const claim of CLAIMS) expect(claim.why.length).toBeGreaterThan(60)
  })
})
