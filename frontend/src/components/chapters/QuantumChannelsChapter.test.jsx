/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Quantum Channels.
 *
 * Two groups. The first pins every number the worked examples quote, on the
 * same lib/quantum/densityMatrix.js the figures and the lab draw from, so a
 * worked example and its figure cannot disagree. The second is the ordinary
 * chapter invariants: every page renders with no em dash, figures are
 * numbered across the whole chapter, the registry and the page list agree,
 * and the JSON keeps what the practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QuantumChannelsChapter from './QuantumChannelsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  KETS, PAIRS, densityOf, rhoFromBloch, blochOf, purity, spectrum, partialTrace, ketFromAngles, ketKron,
  maxDiff, isState, krausOf, applyKraus, completeness, identity, blochAffine, krausFromUnitary, CNOT,
  dampingUnitary, dephasingUnitary, withEnvironment, transpose, partialTranspose, choi, composeKraus,
  applyUnitary, fidelityToPure,
} from '../../lib/quantum/densityMatrix.js'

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

const LESSON = 'quantum_channels'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('QuantumChannelsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QuantumChannelsChapter page={i} />)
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
      const { container, unmount } = render(<QuantumChannelsChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(7)
  })

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<QuantumChannelsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<QuantumChannelsChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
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
    expect(json.chapter).toMatch(/QuantumChannelsChapter\.jsx/)
    expect(json.simulation.type).toBe('channel_lab')
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThanOrEqual(5)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  const plus = densityOf(KETS['|+>'])

  it('part 01: a phase flip at 0.1 takes the corners of |+⟩⟨+| from 0.5 to 0.4, and Σ K†K = I', () => {
    const out = applyKraus(plus, krausOf('phase_flip', 0.1))
    close(out[0][1][0], 0.4)
    close(out[0][0][0], 0.5)
    close(blochOf(out).x, 0.8)
    expect(maxDiff(completeness(krausOf('phase_flip', 0.1)), identity(2))).toBeLessThan(1e-12)
  })

  it('part 01: depolarizing is √(1 − 3p/4) I and √(p/4) X, Y, Z, and shrinks r by 1 − p as in the noise lesson', () => {
    const p = 0.3
    const Ks = krausOf('depolarizing', p)
    close(Ks[0][0][0][0], Math.sqrt(1 - (3 * p) / 4))
    close(Ks[1][0][1][0], Math.sqrt(p / 4))
    close(blochOf(applyKraus(plus, Ks)).x, 1 - p)
  })

  it('part 02: damping at 0.36 has axes 0.8, 0.8, 0.64, centre 0.36, and sends |1⟩ to z = −0.28', () => {
    const { M, c } = blochAffine(krausOf('amp_damping', 0.36))
    close(M[0][0], 0.8); close(M[1][1], 0.8); close(M[2][2], 0.64); close(c.z, 0.36)
    close(blochOf(applyKraus(densityOf(KETS['|1>']), krausOf('amp_damping', 0.36))).z, -0.28)
  })

  it('part 02: the bit flip at 1/2 squashes the ball onto the x axis', () => {
    const { M, c } = blochAffine(krausOf('bit_flip', 0.5))
    close(M[0][0], 1); close(M[1][1], 0); close(M[2][2], 0); close(c.z, 0)
  })

  it('part 03: a CNOT onto the environment gives the projectors, turns |+⟩ into I/2 and the pair into Φ+', () => {
    const Ks = krausFromUnitary(CNOT)
    expect(maxDiff(Ks[0], densityOf(KETS['|0>']))).toBeLessThan(1e-12)
    expect(maxDiff(Ks[1], densityOf(KETS['|1>']))).toBeLessThan(1e-12)
    const pair = withEnvironment(plus, CNOT)
    expect(maxDiff(pair, densityOf(PAIRS['Φ+']))).toBeLessThan(1e-12)
    expect(maxDiff(partialTrace(pair, 'A'), rhoFromBloch({ x: 0, y: 0, z: 0 }))).toBeLessThan(1e-12)
  })

  it('part 03: leaking is damping with p = sin²θ, and the environment holds |1⟩ with that probability', () => {
    const theta = 0.7
    const r0 = { x: 0.2, y: -0.4, z: 0.1 }
    const Ks = krausFromUnitary(dampingUnitary(theta))
    expect(maxDiff(applyKraus(rhoFromBloch(r0), Ks), applyKraus(rhoFromBloch(r0), krausOf('amp_damping', Math.sin(theta) ** 2)))).toBeLessThan(1e-12)
    const env = partialTrace(withEnvironment(densityOf(KETS['|1>']), dampingUnitary(theta)), 'B')
    close(env[1][1][0], Math.sin(theta) ** 2)
    close(purity(withEnvironment(plus, dampingUnitary(theta))), 1)
  })

  it('part 03: the complementary channel: damping at p = 1/4 on |1⟩ leaves the qubit 1/4, 3/4 and E 3/4, 1/4', () => {
    const pair = withEnvironment(densityOf(KETS['|1>']), dampingUnitary(Math.PI / 6))
    const qubit = partialTrace(pair, 'A')
    const env = partialTrace(pair, 'B')
    close(qubit[0][0][0], 0.25)
    close(qubit[1][1][0], 0.75)
    close(env[0][0][0], 0.75)
    close(env[1][1][0], 0.25)
    const q = spectrum(qubit)
    const e = spectrum(env)
    close(q[0], e[0])
    close(q[1], e[1])
  })

  it('part 03: the leak puts −sin θ on |0⟩|1⟩, so K₁ = −√p |0⟩⟨1|; the look is a phase flip with p = (1 − cos θ)/2', () => {
    const theta = 0.7
    close(krausFromUnitary(dampingUnitary(theta))[1][0][1][0], -Math.sin(theta))
    const pair = withEnvironment(densityOf(KETS['|1>']), dampingUnitary(theta))
    close(pair[1][2][0], -Math.sin(theta) * Math.cos(theta))
    const r0 = { x: 0.5, y: 0.2, z: -0.3 }
    const look = krausFromUnitary(dephasingUnitary(theta))
    expect(maxDiff(applyKraus(rhoFromBloch(r0), look), applyKraus(rhoFromBloch(r0), krausOf('phase_flip', (1 - Math.cos(theta)) / 2)))).toBeLessThan(1e-12)
  })

  it('part 04: a random Z and the partial record of Z are one channel for every p', () => {
    for (const p of [0.1, 0.5, 0.8]) {
      const look = krausFromUnitary(dephasingUnitary(Math.acos(1 - 2 * p)))
      for (const r of [{ x: 0.3, y: 0.4, z: 0.5 }, { x: -0.6, y: 0, z: 0.1 }]) {
        expect(maxDiff(applyKraus(rhoFromBloch(r), look), applyKraus(rhoFromBloch(r), krausOf('phase_flip', p)))).toBeLessThan(1e-12)
      }
    }
  })

  it('part 05: the transpose mirrors y but keeps a state; on half of Φ+ it gives 1/2, 1/2, 1/2, −1/2', () => {
    const r = { x: 0.3, y: 0.5, z: 0.6 }
    expect(isState(transpose(rhoFromBloch(r)))).toBe(true)
    close(blochOf(transpose(rhoFromBloch(r))).y, -0.5)
    const ev = spectrum(partialTranspose(densityOf(PAIRS['Φ+']), 'A'))
    close(ev[0], 0.5); close(ev[1], 0.5); close(ev[2], 0.5); close(ev[3], -0.5)
    const pt = partialTranspose(densityOf(PAIRS['Φ+']), 'A')
    close(pt[1][2][0], 0.5)
    close(pt[2][1][0], 0.5)
  })

  it('part 05: depolarizing at full strength turns Φ+ into I/4', () => {
    for (const v of spectrum(choi(krausOf('depolarizing', 1)))) close(v, 0.25)
  })

  it('part 06: depolarizing twice at 0.2 is once at 0.36, and damping lifts I/2 to purity 0.625', () => {
    const twice = applyKraus(plus, composeKraus(krausOf('depolarizing', 0.2), krausOf('depolarizing', 0.2)))
    const once = applyKraus(plus, krausOf('depolarizing', 0.36))
    expect(maxDiff(twice, once)).toBeLessThan(1e-12)
    close(blochOf(twice).x, 0.64)
    close(purity(applyKraus(rhoFromBloch({ x: 0, y: 0, z: 0 }), krausOf('amp_damping', 0.5))), 0.625)
  })

  it('part 07: the CNOT copier gives Φ+ from |+⟩, a copy of I/2 and a score of 1/2; the curve is (1 + cos²θ)/2', () => {
    const copy = (psi) => partialTrace(applyUnitary(densityOf(ketKron(psi, KETS['|0>'])), CNOT), 'B')
    close(fidelityToPure(copy(KETS['|+>']), KETS['|+>']), 0.5)
    for (const t of [0, 0.4, 1.1, Math.PI]) {
      const psi = ketFromAngles(t, 0)
      close(fidelityToPure(copy(psi), psi), (1 + Math.cos(t) ** 2) / 2)
    }
  })
})
