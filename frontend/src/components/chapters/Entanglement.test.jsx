/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at chapter 5. Same reasoning as chapters 1 to 4:
 * nothing else in the suite mounts a hand written chapter, so a bad import or
 * a figure used before it is defined would ship silently.
 *
 * twoQubitMath gets the largest set of assertions of any chapter, for two
 * reasons. It is the first two qubit code in the project, so nothing else in
 * the suite would catch a wrong bit ordering or a mistaken partial trace. And
 * chapter 5 quotes hard numbers at the reader more than any other: 0.5 for the
 * product test on Φ+, zero length Bloch vectors, 75% and 85.4% in the Bell
 * game. Every one of those is pinned below, so a figure cannot drift away from
 * the sentence next to it.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as renderBare, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Entanglement from './Entanglement.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { c, GATES, KET0, KET1, KETP } from './figures/gateMath.js'
import {
  KET00, BELL, tensor, applyOn, cnotAB, cnotBA, concurrence, crossTerm,
  reducedBloch, blochLength, axis, correlation, jointProbs, marginal,
  measureOne, name4, probs4,
} from './figures/twoQubitMath.js'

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

const contentPath = (file) => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', file,
)

const Z = axis(0)
const X = axis(Math.PI / 2)
const PHI_PLUS = cnotAB(applyOn(GATES.H, 'A', KET00))

// Chapters name other lessons with <LessonLink>, which is a router Link.
const render = (ui, options) => renderBare(ui, { wrapper: MemoryRouter, ...options })

describe('Entanglement', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('entanglement')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<Entanglement page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures', () => {
    render(<Entanglement page={1} />)
    expect(screen.getAllByText(/Fig\. \d/).length).toBeGreaterThan(0)
  })

  it('keeps em dashes out of the lesson content too', () => {
    expect(readFileSync(contentPath('entanglement.json'), 'utf8')).not.toContain('—')
  })

  it('drops the JSON theory the chapter replaces, and keeps what it does not', () => {
    const json = JSON.parse(readFileSync(contentPath('entanglement.json'), 'utf8'))
    expect(json.theory).toBeUndefined()
    expect(json.simulation).toBeTruthy()
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThan(0)
  })
})

describe('the bit ordering, which every figure depends on', () => {
  it('puts qubit A in the left digit', () => {
    // |01> must mean A reads 0 and B reads 1, which is the convention part 01
    // states on screen and the opposite of Qiskit's.
    const p = probs4(tensor(KET0, KET1))
    expect(p).toEqual([0, 1, 0, 0])
  })

  it('applies a gate to the qubit it is asked for', () => {
    // X on A alone must send |00> to |10>, not to |01>.
    expect(probs4(applyOn(GATES.X, 'A', KET00))).toEqual([0, 0, 1, 0])
    expect(probs4(applyOn(GATES.X, 'B', KET00))).toEqual([0, 1, 0, 0])
  })

  it('controls a CNOT from the qubit it is named for', () => {
    const oneZero = tensor(KET1, KET0)
    expect(name4(cnotAB(oneZero))).toBe('|11⟩')
    // With B as the control and A as the target, |10> is left alone.
    expect(name4(cnotBA(oneZero))).toBe('|10⟩')
  })
})

describe('the product test, which is part 02', () => {
  it('is exactly zero for every product state', () => {
    for (let i = 0; i < 300; i += 1) {
      const t1 = (i / 300) * Math.PI
      const t2 = ((i * 7) % 300 / 300) * Math.PI
      const u = [c(Math.cos(t1 / 2)), c(Math.sin(t1 / 2))]
      const v = [c(Math.cos(t2 / 2)), c(Math.sin(t2 / 2))]
      expect(concurrence(tensor(u, v))).toBeLessThan(1e-9)
    }
  })

  it('gives 0.5 for Φ+, which is the number the prose quotes', () => {
    expect(crossTerm(PHI_PLUS).re).toBeCloseTo(0.5, 9)
    expect(concurrence(PHI_PLUS)).toBeCloseTo(1, 9)
  })

  it('calls |++⟩ separable even though both qubits are random', () => {
    // The trap the whole chapter is built to close: random is not entangled.
    const plusPlus = tensor(KETP, KETP)
    expect(probs4(plusPlus).every((p) => Math.abs(p - 0.25) < 1e-9)).toBe(true)
    expect(concurrence(plusPlus)).toBeLessThan(1e-9)
  })

  it('agrees with the self check in part 02', () => {
    const psi = [c(0.6), c(0.8), c(0), c(0)]
    expect(concurrence(psi)).toBeLessThan(1e-9)
  })
})

describe('where entanglement comes from, which is part 03', () => {
  it('does nothing when CNOT acts on |00⟩', () => {
    expect(concurrence(cnotAB(KET00))).toBeLessThan(1e-9)
    expect(name4(cnotAB(KET00))).toBe('|00⟩')
  })

  it('makes a Bell state once the control is in superposition', () => {
    expect(name4(PHI_PLUS)).toBe('Φ+')
    expect(concurrence(PHI_PLUS)).toBeCloseTo(1, 9)
  })

  it('never entangles anything with a single qubit gate', () => {
    for (const U of Object.values(GATES)) {
      for (const which of ['A', 'B']) {
        expect(concurrence(applyOn(U, which, tensor(KETP, KETP)))).toBeLessThan(1e-9)
      }
    }
  })

  it('un-entangles when the same CNOT is applied twice', () => {
    expect(concurrence(cnotAB(PHI_PLUS))).toBeLessThan(1e-9)
  })
})

describe('the four Bell states, which is part 04', () => {
  const built = {
    'Φ+': PHI_PLUS,
    'Φ−': applyOn(GATES.Z, 'A', PHI_PLUS),
    'Ψ+': applyOn(GATES.X, 'B', PHI_PLUS),
    'Ψ−': applyOn(GATES.X, 'B', applyOn(GATES.Z, 'A', PHI_PLUS)),
  }

  it('builds each one from the recipe the figure shows', () => {
    for (const [label, psi] of Object.entries(built)) expect(name4(psi)).toBe(label)
  })

  it('makes all four maximally entangled', () => {
    for (const psi of Object.values(built)) expect(concurrence(psi)).toBeCloseTo(1, 9)
  })

  it('separates Φ+ from Φ− only in the second question, which part 08 needs', () => {
    expect(correlation(built['Φ+'], Z, Z)).toBeCloseTo(1, 9)
    expect(correlation(built['Φ−'], Z, Z)).toBeCloseTo(1, 9)
    expect(correlation(built['Φ+'], X, X)).toBeCloseTo(1, 9)
    expect(correlation(built['Φ−'], X, X)).toBeCloseTo(-1, 9)
  })

  it('makes Ψ+ disagree in the first question and agree in the second', () => {
    expect(correlation(built['Ψ+'], Z, Z)).toBeCloseTo(-1, 9)
    expect(correlation(built['Ψ+'], X, X)).toBeCloseTo(1, 9)
  })
})

describe('each half on its own, which is part 05', () => {
  it('leaves a full length arrow for both halves of a product state', () => {
    const sep = tensor(KETP, KET0)
    expect(blochLength(sep, 'A')).toBeCloseTo(1, 9)
    expect(blochLength(sep, 'B')).toBeCloseTo(1, 9)
    expect(reducedBloch(sep, 'A').x).toBeCloseTo(1, 9)
    expect(reducedBloch(sep, 'B').z).toBeCloseTo(1, 9)
  })

  it('leaves nothing at all for either half of a Bell pair', () => {
    for (const psi of Object.values(BELL)) {
      expect(blochLength(psi, 'A')).toBeCloseTo(0, 9)
      expect(blochLength(psi, 'B')).toBeCloseTo(0, 9)
    }
  })

  it('reads an even split in every basis, not just in Z', () => {
    // The claim in the worked example: there is no question a half of a Bell
    // pair answers with certainty. A single superposed qubit always has one.
    for (let deg = 0; deg <= 180; deg += 15) {
      const [p0] = marginal(PHI_PLUS, 'A', axis((deg * Math.PI) / 180))
      expect(p0).toBeCloseTo(0.5, 9)
    }
    // |+> for comparison: even in Z, certain in X.
    const sep = tensor(KETP, KET0)
    expect(marginal(sep, 'A', Z)[0]).toBeCloseTo(0.5, 9)
    expect(marginal(sep, 'A', X)[0]).toBeCloseTo(1, 9)
  })
})

describe('measuring one half, which is part 06', () => {
  it('leaves |00⟩ or |11⟩, each half the time, and spends the entanglement', () => {
    for (const k of [0, 1]) {
      const { p, psi } = measureOne(PHI_PLUS, 'A', Z, k)
      expect(p).toBeCloseTo(0.5, 9)
      expect(name4(psi)).toBe(k === 0 ? '|00⟩' : '|11⟩')
      expect(concurrence(psi)).toBeLessThan(1e-9)
    }
  })

  it('makes the partner certain, which is the self check for Ψ+', () => {
    const { psi } = measureOne(BELL['Ψ+'], 'A', Z, 1)
    expect(name4(psi)).toBe('|10⟩')
    expect(marginal(psi, 'B', Z)[0]).toBeCloseTo(1, 9)
  })
})

describe('no signalling, which is part 07', () => {
  it('keeps Bob at a fair coin whatever gate Alice applies', () => {
    for (const U of Object.values(GATES)) {
      const after = applyOn(U, 'A', PHI_PLUS)
      expect(marginal(after, 'B', Z)[0]).toBeCloseTo(0.5, 9)
      expect(marginal(after, 'B', X)[0]).toBeCloseTo(0.5, 9)
    }
  })

  it('keeps Bob at a fair coin whatever basis Alice measures in', () => {
    // Averaging over Alice's two outcomes must give back Bob's original
    // statistics exactly. That is the theorem, not an approximation.
    for (let deg = 0; deg <= 180; deg += 15) {
      const aliceBasis = axis((deg * Math.PI) / 180)
      let p0 = 0
      for (const k of [0, 1]) {
        const { p, psi } = measureOne(PHI_PLUS, 'A', aliceBasis, k)
        p0 += p * marginal(psi, 'B', Z)[0]
      }
      expect(p0).toBeCloseTo(0.5, 9)
    }
  })
})

describe('the Bell game, which is part 08', () => {
  const D = Math.PI / 180
  const ALICE = [axis(0), axis(90 * D)]
  const BOB = [axis(45 * D), axis(-45 * D)]

  /** The exact win probability, with no sampling involved. */
  const winRate = (psi) => {
    let total = 0
    for (let x = 0; x < 2; x += 1) {
      for (let y = 0; y < 2; y += 1) {
        const j = jointProbs(psi, ALICE[x], BOB[y])
        for (let i = 0; i < 4; i += 1) {
          const a = (i >> 1) & 1
          const b = i & 1
          if ((a ^ b) === (x & y)) total += j[i] / 4
        }
      }
    }
    return total
  }

  it('reaches the 85.4% the chapter quotes', () => {
    expect(winRate(PHI_PLUS)).toBeCloseTo(0.85355, 4)
    expect(winRate(PHI_PLUS)).toBeCloseTo(Math.cos(22.5 * D) ** 2, 9)
  })

  it('wins every one of the four cases at cos²(22.5°), as the worked example says', () => {
    for (let x = 0; x < 2; x += 1) {
      for (let y = 0; y < 2; y += 1) {
        const j = jointProbs(PHI_PLUS, ALICE[x], BOB[y])
        let win = 0
        for (let i = 0; i < 4; i += 1) {
          if ((((i >> 1) & 1) ^ (i & 1)) === (x & y)) win += j[i]
        }
        expect(win).toBeCloseTo(Math.cos(22.5 * D) ** 2, 9)
      }
    }
  })

  it('gives 2√2 for the underlying correlation sum', () => {
    const S = correlation(PHI_PLUS, ALICE[0], BOB[0])
      + correlation(PHI_PLUS, ALICE[0], BOB[1])
      + correlation(PHI_PLUS, ALICE[1], BOB[0])
      - correlation(PHI_PLUS, ALICE[1], BOB[1])
    expect(S).toBeCloseTo(2 * Math.SQRT2, 9)
  })

  it('cannot be beaten past 75% by any of the sixteen prepared strategies', () => {
    // Alice's answer may depend only on x and Bob's only on y, which is four
    // rules each. Checking all sixteen is the whole classical argument, and it
    // is short enough to run rather than assert.
    let best = 0
    for (let sa = 0; sa < 4; sa += 1) {
      for (let sb = 0; sb < 4; sb += 1) {
        let wins = 0
        for (let x = 0; x < 2; x += 1) {
          for (let y = 0; y < 2; y += 1) {
            const a = (sa >> x) & 1
            const b = (sb >> y) & 1
            if ((a ^ b) === (x & y)) wins += 1
          }
        }
        best = Math.max(best, wins / 4)
      }
    }
    expect(best).toBe(0.75)
  })

  it('leaves a separable state at or below the classical ceiling', () => {
    expect(winRate(tensor(KETP, KETP))).toBeLessThanOrEqual(0.75 + 1e-9)
  })
})

describe('superdense coding, which is part 09', () => {
  /* An array rather than an object keyed by '00'..'11'. Object key order puts
     integer-like keys first in numeric order, so '10' and '11' would come
     before '00' and '01' and the message-to-state pairing would silently
     shuffle. The figure uses an array for the same reason. */
  const ENCODE = [
    { bits: '00', becomes: 'Φ+', f: (p) => p },
    { bits: '01', becomes: 'Ψ+', f: (p) => applyOn(GATES.X, 'A', p) },
    { bits: '10', becomes: 'Φ−', f: (p) => applyOn(GATES.Z, 'A', p) },
    { bits: '11', becomes: 'Ψ−', f: (p) => applyOn(GATES.X, 'A', applyOn(GATES.Z, 'A', p)) },
  ]

  it('reaches a different Bell state for each of the four messages', () => {
    const reached = ENCODE.map((e) => name4(e.f(BELL['Φ+'])))
    expect(reached).toEqual(ENCODE.map((e) => e.becomes))
    expect(new Set(reached).size).toBe(4)
  })

  it('never changes what Bob alone would see before his qubit arrives', () => {
    // Alice only touches her own half, so until she sends it, Bob's statistics
    // carry nothing. That is what makes the protocol cost one qubit, not zero.
    for (const e of ENCODE) {
      expect(marginal(e.f(BELL['Φ+']), 'B', Z)[0]).toBeCloseTo(0.5, 9)
    }
  })
})
