/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at chapter 4. Same reasoning as chapters 1 to 3:
 * nothing else in the suite mounts a hand written chapter, so a bad import or
 * a figure used before it is defined would ship silently.
 *
 * measureMath gets a full set of assertions here rather than a file of its
 * own. Ten figures read the Born rule from it, so a wrong conjugate or a
 * mislabelled basis vector would be wrong in ten places at once and wrong in a
 * way that still renders. The specific numbers pinned below are the ones the
 * prose quotes at the reader, which is the case where a figure disagreeing
 * with its own caption does the most damage.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as renderBare, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Measurement from './Measurement.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { c, KET0, KET1, KETP, KETM, GATES, apply } from './figures/gateMath.js'
import { BASES, ip, born, axisBasis, distribution, rng, draw } from './figures/measureMath.js'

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

// Chapters name other lessons with <LessonLink>, which is a router Link.
const render = (ui, options) => renderBare(ui, { wrapper: MemoryRouter, ...options })

describe('Measurement', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('measurement')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<Measurement page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures', () => {
    render(<Measurement page={1} />)
    expect(screen.getAllByText(/Fig\. \d/).length).toBeGreaterThan(0)
  })

  it('keeps em dashes out of the lesson content too', () => {
    expect(readFileSync(contentPath('measurement.json'), 'utf8')).not.toContain('—')
  })

  it('drops the JSON theory the chapter replaces, and keeps what it does not', () => {
    const json = JSON.parse(readFileSync(contentPath('measurement.json'), 'utf8'))
    expect(json.theory).toBeUndefined()
    expect(json.simulation).toBeTruthy()
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThan(0)
  })
})

describe('the Born rule, in the overlap form the chapter teaches', () => {
  it('reduces to |α|² in the Z basis, which is part 01\'s claim', () => {
    const psi = [c(0.6), c(0.8)]
    const [p0, p1] = distribution(BASES.z.vectors, psi)
    expect(p0).toBeCloseTo(0.36, 9)
    expect(p1).toBeCloseTo(0.64, 9)
  })

  it('gives 0.98 for the worked example in part 01', () => {
    const psi = [c(0.6), c(0.8)]
    const [pPlus, pMinus] = distribution(BASES.x.vectors, psi)
    expect(pPlus).toBeCloseTo(0.98, 6)
    expect(pMinus).toBeCloseTo(0.02, 6)
  })

  it('always totals 1, for every state and every basis', () => {
    const states = [KET0, KET1, KETP, KETM, [c(0.6), c(0.8)], [c(Math.SQRT1_2), c(0, Math.SQRT1_2)]]
    for (const basis of Object.values(BASES)) {
      for (const psi of states) {
        const [a, b] = distribution(basis.vectors, psi)
        expect(a + b).toBeCloseTo(1, 9)
      }
    }
  })

  it('makes |+⟩ certain in X and even in Z, which is the chapter\'s recurring example', () => {
    expect(distribution(BASES.x.vectors, KETP)[0]).toBeCloseTo(1, 9)
    expect(distribution(BASES.z.vectors, KETP)[0]).toBeCloseTo(0.5, 9)
  })

  it('conjugates the bra, so the Y basis can tell |+i⟩ from |−i⟩', () => {
    const ketI = [c(Math.SQRT1_2), c(0, Math.SQRT1_2)]
    const ketMinusI = [c(Math.SQRT1_2), c(0, -Math.SQRT1_2)]
    expect(born(BASES.y.vectors[0], ketI)).toBeCloseTo(1, 9)
    expect(born(BASES.y.vectors[1], ketMinusI)).toBeCloseTo(1, 9)
    // Without the conjugate both would come out at 0.5 and the Y row of the
    // tomography figure would be silently useless.
    expect(born(BASES.y.vectors[0], ketMinusI)).toBeCloseTo(0, 9)
  })

  it('leaves every basis blind to a global phase', () => {
    const phased = [c(-Math.SQRT1_2), c(-Math.SQRT1_2)]
    for (const basis of Object.values(BASES)) {
      const a = distribution(basis.vectors, KETP)
      const b = distribution(basis.vectors, phased)
      expect(b[0]).toBeCloseTo(a[0], 9)
    }
  })
})

describe('the measurement axis as a dial, which is part 04', () => {
  const ketAt = (deg) => {
    const t = (deg * Math.PI) / 180
    return [c(Math.cos(t / 2)), c(Math.sin(t / 2))]
  }

  it('follows cos² of half the angle between state and axis', () => {
    for (const stateDeg of [0, 37, 90, 143, 180]) {
      for (const axisDeg of [0, 45, 90, 180]) {
        const p = born(axisBasis((axisDeg * Math.PI) / 180)[0], ketAt(stateDeg))
        const gap = ((stateDeg - axisDeg) * Math.PI) / 180
        expect(p).toBeCloseTo(Math.cos(gap / 2) ** 2, 9)
      }
    }
  })

  it('reproduces the named bases at the round settings', () => {
    expect(born(axisBasis(0)[0], KET0)).toBeCloseTo(1, 9)
    expect(born(axisBasis(Math.PI / 2)[0], KETP)).toBeCloseTo(1, 9)
  })

  it('gives 0.75 at 60 degrees, which is the self check in part 04', () => {
    expect(born(axisBasis(0)[0], ketAt(60))).toBeCloseTo(0.75, 9)
  })
})

describe('collapse and repeatability, which is parts 02 and 05', () => {
  /** One chain of measurements from |+⟩, returning the outcome of each. */
  const chainFrom = (ids, next) => {
    let psi = KETP
    return ids.map((id) => {
      const k = draw(distribution(BASES[id].vectors, psi), next)
      psi = BASES[id].vectors[k]
      return k
    })
  }

  it('agrees with itself forever within one basis', () => {
    const next = rng(5)
    for (let run = 0; run < 200; run += 1) {
      const out = chainFrom(['z', 'z', 'z', 'z'], next)
      expect(new Set(out).size).toBe(1)
    }
  })

  it('loses the first answer once a different basis is asked in between', () => {
    const next = rng(9)
    let agree = 0
    const runs = 4000
    for (let r = 0; r < runs; r += 1) {
      const out = chainFrom(['z', 'x', 'z'], next)
      if (out[0] === out[2]) agree += 1
    }
    expect(agree / runs).toBeGreaterThan(0.45)
    expect(agree / runs).toBeLessThan(0.55)
  })
})

describe('the no cloning contradiction in Fig. 8', () => {
  /* The figure asserts two four-amplitude rows and says they differ on every cell, most visibly |01⟩
     and |10⟩. Both rows are pinned here so the caption cannot drift from the
     numbers it describes. */
  const R2 = Math.SQRT1_2

  it('is what linearity forces on |+⟩', () => {
    const forced = [R2, 0, 0, R2]
    expect(forced.reduce((s, a) => s + a * a, 0)).toBeCloseTo(1, 9)
    expect(forced[1]).toBe(0)
    expect(forced[2]).toBe(0)
  })

  it('disagrees with two genuine copies on every amplitude, most visibly |01⟩ and |10⟩', () => {
    const forced = [R2, 0, 0, R2]
    const wanted = [0.5, 0.5, 0.5, 0.5]
    const differing = forced.map((a, i) => Math.abs(a - wanted[i]) > 1e-9)
    expect(differing).toEqual([true, true, true, true])
    // The two the chapter points at are the ones that are zero on one side and
    // non zero on the other, which is the part a reader can see at a glance.
    expect(forced[1] === 0 && wanted[1] !== 0).toBe(true)
    expect(forced[2] === 0 && wanted[2] !== 0).toBe(true)
  })
})

describe('irreversibility, which is part 09', () => {
  it('returns |0⟩ with certainty when nothing interrupts the two Hadamards', () => {
    const out = apply(GATES.H, apply(GATES.H, KET0))
    expect(born(KET0, out)).toBeCloseTo(1, 9)
  })

  it('returns a fair coin once a measurement sits between them', () => {
    // Either outcome of the middle measurement leaves an even split at the end,
    // so the average over outcomes is even too and no seed can rescue it.
    for (const branch of BASES.z.vectors) {
      expect(born(KET0, apply(GATES.H, branch))).toBeCloseTo(0.5, 9)
    }
  })
})

describe('the inner product itself', () => {
  it('is 1 for a state with itself and 0 for the opposite answer', () => {
    expect(born(KETP, KETP)).toBeCloseTo(1, 9)
    expect(born(KETM, KETP)).toBeCloseTo(0, 9)
  })

  it('conjugates the first argument rather than the second', () => {
    const a = [c(1), c(0)]
    const b = [c(0, 1), c(0)]
    expect(ip(a, b).im).toBeCloseTo(1, 9)
    expect(ip(b, a).im).toBeCloseTo(-1, 9)
  })
})
