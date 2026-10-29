/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Identical Particles.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, captions and the recap quote, on the same
 * lib/qm/identicalParticles.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import IdenticalParticlesChapter from './IdenticalParticlesChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  psi, twoParticle, jointDensity, meanX2, xab, separation2, rmsSeparation, exchangeTerm, sameHalf, fill, e1eV,
  occupation, overlap, coincidence, visibility,
} from '../../lib/qm/identicalParticles.js'

const render = (ui) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>)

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

const LESSON = 'identical_particles'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const r3 = (v) => Number(v.toFixed(3))

describe('IdenticalParticlesChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<IdenticalParticlesChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<IdenticalParticlesChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('puts the cover on the first page and the exit panel, pointing on to density matrices, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<IdenticalParticlesChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<IdenticalParticlesChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/density_matrices"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Griffiths')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(8)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/IdenticalParticlesChapter\.jsx/)
    expect(json.simulation.type).toBe('identical_particles_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) {
      expect(q.options).toContain(q.answer)
      expect(new Set(q.options).size).toBe(q.options.length)
    }
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the physics module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[1].answer).toBe(String(Math.abs(Math.round(jointDensity(1, 2, 'boson', 0.25, 0.75)))))
    expect(rmsSeparation(1, 2, 'fermion')).toBeGreaterThan(rmsSeparation(1, 2, 'dist'))
    expect(quiz[5].answer).toBe(`${fill(5, 'fermion').total} E1`)
    expect(coincidence({ M: 1 })).toBeCloseTo(0, 12)
    close(coincidence({ M: 0.3 }), (1 - 0.3) / 2)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: density 4 at A = (0.5, 0.25) and 0 at B = (0.25, 0.5)', () => {
    close(twoParticle(1, 2, 'dist', 0.5, 0.25) ** 2, 4)
    close(twoParticle(1, 2, 'dist', 0.25, 0.5) ** 2, 0)
  })

  it('part 02: at P = (0.25, 0.75) the densities are 2, 0 and 4', () => {
    close(psi(1, 0.25), 1)
    close(psi(1, 0.75), 1)
    close(psi(2, 0.25), Math.SQRT2)
    close(psi(2, 0.75), -Math.SQRT2)
    close(jointDensity(1, 2, 'dist', 0.25, 0.75), 2)
    close(jointDensity(1, 2, 'boson', 0.25, 0.75), 0)
    close(jointDensity(1, 2, 'fermion', 0.25, 0.75), 4)
    close(twoParticle(1, 2, 'fermion', 0.25, 0.75), -2)
  })

  it('part 03: ⟨x⟩12 = −0.180, exchange term 0.0649, rms 0.321, 0.196, 0.410; same half 0.500, 0.860, 0.140; levels 1 and 3 give 0.332', () => {
    close(xab(1, 2), -16 / (9 * Math.PI ** 2))
    expect(r3(xab(1, 2))).toBe(-0.18)
    expect(meanX2(1)).toBeCloseTo(0.2827, 4)
    expect(meanX2(2)).toBeCloseTo(0.3207, 4)
    expect(separation2(1, 2, 'dist')).toBeCloseTo(0.1033, 4)
    expect(exchangeTerm(1, 2)).toBeCloseTo(0.0649, 4)
    expect(separation2(1, 2, 'boson')).toBeCloseTo(0.0384, 3)
    expect(separation2(1, 2, 'fermion')).toBeCloseTo(0.1682, 4)
    expect([r3(rmsSeparation(1, 2, 'dist')), r3(rmsSeparation(1, 2, 'boson')), r3(rmsSeparation(1, 2, 'fermion'))]).toEqual([0.321, 0.196, 0.41])
    expect([r3(sameHalf(1, 2, 'dist')), r3(sameHalf(1, 2, 'boson')), r3(sameHalf(1, 2, 'fermion'))]).toEqual([0.5, 0.86, 0.14])
    close(exchangeTerm(1, 3), 0)
    for (const k of ['dist', 'boson', 'fermion']) expect(r3(rmsSeparation(1, 3, k))).toBe(0.332)
  })

  it('part 04: triplet 0.410, singlet 0.196; both in level 1 forces the singlet', () => {
    expect(r3(rmsSeparation(1, 2, 'fermion'))).toBe(0.41)
    expect(r3(rmsSeparation(1, 2, 'boson'))).toBe(0.196)
    expect(rmsSeparation(1, 1, 'fermion')).toBeNull()
    expect(rmsSeparation(1, 1, 'boson')).not.toBeNull()
  })

  it('part 05: E1 = 0.376 eV; five electrons 19 E1 = 7.14 eV, Fermi energy 9 E1 = 3.38 eV; bosons 5 E1 = 1.88 eV; spinless 55 E1; six electrons 28 E1', () => {
    expect(e1eV(1)).toBeCloseTo(0.376, 3)
    const f = fill(5, 'fermion')
    expect(f.total).toBe(19)
    expect(f.top).toBe(3)
    expect(f.topEnergy).toBe(9)
    expect(Number((19 * e1eV(1)).toFixed(2))).toBe(7.14)
    expect(Number((9 * e1eV(1)).toFixed(2))).toBe(3.38)
    expect(fill(5, 'boson').total).toBe(5)
    expect(Number((5 * e1eV(1)).toFixed(2))).toBe(1.88)
    expect(fill(5, 'spinless').total).toBe(55)
    expect(fill(6, 'fermion')).toMatchObject({ total: 28, top: 3 })
  })

  it('part 06: at u = 1, 0.582, 0.269, 0.368; FD at u = −2 is 0.881; by u = 4 all round to 0.02; FD at u = 0 is 0.5', () => {
    expect(r3(occupation(1, 'be'))).toBe(0.582)
    expect(r3(occupation(1, 'fd'))).toBe(0.269)
    expect(r3(occupation(1, 'mb'))).toBe(0.368)
    expect(r3(occupation(-2, 'fd'))).toBe(0.881)
    for (const l of ['be', 'fd', 'mb']) expect(Number(occupation(4, l).toFixed(2))).toBe(0.02)
    close(occupation(0, 'fd'), 0.5)
  })

  it('part 07: amplitudes ½ and −½; τ = τc gives 0.316; 45° gives 0.25; visibility 0.9 means M = 0.9; 90° gives ½', () => {
    const t = 1 / Math.SQRT2
    const r = { re: 0, im: 1 / Math.SQRT2 }
    close(t * t, 0.5)
    close(r.re * r.re - r.im * r.im, -0.5)
    close(overlap({ tau: 1 }), Math.exp(-1))
    expect(r3(coincidence({ M: overlap({ tau: 1 }) }))).toBe(0.316)
    close(coincidence({ M: overlap({ thetaDeg: 45 }) }), 0.25)
    close(visibility({ M: 0.9 }), 0.9)
    close(coincidence({ M: overlap({ thetaDeg: 90 }) }), 0.5)
    close(coincidence({ M: 1, kind: 'fermion' }), 1)
  })

  it('part 08: same-spin fermions in levels 1 and 2 share a half with probability 0.140', () => {
    expect(r3(sameHalf(1, 2, 'fermion'))).toBe(0.14)
  })
})
