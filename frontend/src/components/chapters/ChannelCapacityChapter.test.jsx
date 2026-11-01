/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Quantum Channel Capacity.
 *
 * Two groups. The first pins every number the worked examples, self checks,
 * captions and recap quote, on the same lib/info/capacity.js the figures and
 * the lab draw from. The second is the ordinary chapter invariants: every
 * page renders with no em dash, figures are numbered across the whole
 * chapter, the registry and the page list agree, and the JSON keeps what the
 * practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ChannelCapacityChapter from './ChannelCapacityChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  h, shannon, bscCapacity, bscMutual, holevoOf, holevoCapacity, BASIS_PAIR, dampingHolevo, erasureEntropies,
  quantumCapacity, dampingQ, depolarizingPaulis, hashingZero, assistedCapacity, transmission, plob, plobSmall,
} from '../../lib/info/capacity.js'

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

globalThis.ResizeObserver = globalThis.ResizeObserver || class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const LESSON = 'quantum_channel_capacity'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const to3 = (v) => Number(v.toFixed(3))

describe('ChannelCapacityChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<ChannelCapacityChapter page={i} />)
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
      const { container, unmount } = render(<ChannelCapacityChapter page={i} />)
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

  it('puts the cover on the first page and the exit panel, with the course project, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<ChannelCapacityChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<ChannelCapacityChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/projects/quantum-state-tomography"]')).not.toBeNull()
    expect(last.container.querySelector('a[href="/lesson/quantum_repeaters"]')).not.toBeNull()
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
    expect(json.level).toBe('advance')
    expect(json.chapter).toMatch(/ChannelCapacityChapter\.jsx/)
    expect(json.simulation.type).toBe('capacity_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the capacity module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[0].answer).toBe(`${to3(bscCapacity(0.1))} bits per use`)
    expect(holevoCapacity('dephasing', 0.3)).toBe(1)
    expect(quiz[3].answer).toBe(`${quantumCapacity('erasure', 0.25).value} qubits per use`)
    expect(quantumCapacity('erasure', 0.5).value).toBe(0)
    expect(holevoCapacity('erasure', 0.5)).toBe(0.5)
    expect(quiz[5].answer).toBe(String(assistedCapacity('erasure', 0)))
    expect(plob(transmission(150)) / plob(transmission(100))).toBeCloseTo(0.1, 2)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: h(0.1) = 0.469, C = 0.531; P(1) = 0.3 gives P(Y = 1) = 0.34 and I = 0.456; f = 0.9 gives 0.531', () => {
    expect(to3(h(0.1))).toBe(0.469)
    expect(to3(bscCapacity(0.1))).toBe(0.531)
    close(0.3 * 0.9 + 0.7 * 0.1, 0.34)
    expect(to3(bscMutual(0.1, 0.3))).toBe(0.456)
    close(bscCapacity(0.9), bscCapacity(0.1))
    close(bscCapacity(0.5), 0)
  })

  it('part 02: depolarising p = 0.2 gives χ = 0.531 from |0⟩, |1⟩ and 0.286 from |0⟩, |+⟩; p = 1 gives 0', () => {
    expect(to3(holevoOf('depolarizing', 0.2, BASIS_PAIR))).toBe(0.531)
    close(holevoOf('depolarizing', 0.2, BASIS_PAIR), bscCapacity(0.1))
    const zPlus = [{ w: 0.5, r: { x: 0, y: 0, z: 1 } }, { w: 0.5, r: { x: 1, y: 0, z: 0 } }]
    expect(to3(holevoOf('depolarizing', 0.2, zPlus))).toBe(0.286)
    close(holevoOf('depolarizing', 1, BASIS_PAIR), 0)
  })

  it('part 03: at 0.5 the four are 1, 0.5, 0.189 and 0.472; basis code 0.311 with h(0.25) = 0.811; best pair at 78.9°; erasure 0.3 gives 0.7', () => {
    expect(holevoCapacity('dephasing', 0.5)).toBe(1)
    expect(holevoCapacity('erasure', 0.5)).toBe(0.5)
    expect(to3(holevoCapacity('depolarizing', 0.5))).toBe(0.189)
    expect(to3(holevoCapacity('amp_damping', 0.5))).toBe(0.472)
    expect(to3(h(0.25))).toBe(0.811)
    expect(to3(holevoOf('amp_damping', 0.5, BASIS_PAIR))).toBe(0.311)
    expect(Number((dampingHolevo(0.5).theta * 180 / Math.PI).toFixed(1))).toBe(78.9)
    close(holevoCapacity('erasure', 0.3), 0.7)
  })

  it('part 04: erasure ε = 0.25 gives S(B) 1.561, S(E) 1.061, Ic 0.5; ε = 0.6 gives −0.2', () => {
    const e = erasureEntropies(0.25)
    expect(to3(e.SB)).toBe(1.561)
    expect(to3(e.SE)).toBe(1.061)
    close(e.Ic, 0.5)
    close(erasureEntropies(0.6).Ic, -0.2)
  })

  it('part 05: amplitude damping γ = 0.2 gives Q = 0.506 at q = 0.449; dephasing 0.1 gives 0.531; hashing zero 0.252, cloning 1/3', () => {
    const d = dampingQ(0.2)
    expect(to3(d.value)).toBe(0.506)
    expect(to3(d.q)).toBe(0.449)
    expect(to3(quantumCapacity('dephasing', 0.1).value)).toBe(0.531)
    expect(to3(hashingZero())).toBe(0.252)
    expect(quantumCapacity('amp_damping', 0.5).value).toBe(0)
    expect(quantumCapacity('depolarizing', 1 / 3)).toEqual({ value: 0, exact: true })
  })

  it('part 06: depolarising p = 0.2 gives Pauli entropy 0.848, CE 1.152, C 0.531, Q at least 0.152; ratio 2.17; dephasing 1.531; erasure 1.5, 0.75, 0.5', () => {
    expect(to3(shannon(depolarizingPaulis(0.2)))).toBe(0.848)
    expect(to3(assistedCapacity('depolarizing', 0.2))).toBe(1.152)
    expect(to3(quantumCapacity('depolarizing', 0.2).value)).toBe(0.152)
    expect(Number((assistedCapacity('depolarizing', 0.2) / holevoCapacity('depolarizing', 0.2)).toFixed(2))).toBe(2.17)
    expect(to3(assistedCapacity('dephasing', 0.1))).toBe(1.531)
    close(assistedCapacity('erasure', 0.25), 1.5)
    close(holevoCapacity('erasure', 0.25), 0.75)
    close(quantumCapacity('erasure', 0.25).value, 0.5)
  })

  it('part 07: 0.0145 at 100 km, 1.44 × 10⁻⁶ at 300 km, 1,443 and 0.144 per second; 10⁻⁴ per use reaches 208 km', () => {
    expect(plob(transmission(100))).toBeCloseTo(0.0145, 4)
    expect(plob(transmission(300)) * 1e6).toBeCloseTo(1.44, 2)
    expect(Math.round(plob(transmission(300)) * 1e9)).toBe(1443)
    expect(1 / (plob(transmission(500)) * 1e9)).toBeCloseTo(6.9, 1)
    const eta = 1e-4 * Math.LN2
    expect(eta * 1e5).toBeCloseTo(6.9, 1)
    const dB = -10 * Math.log10(eta)
    expect(dB).toBeCloseTo(41.6, 1)
    expect(Math.round(dB / 0.2)).toBe(208)
    expect(plobSmall(eta)).toBeCloseTo(1e-4, 9)
  })

  it('part 08: dephasing p = 0.1 gives C 1, Q 0.531, CE 1.531', () => {
    expect(holevoCapacity('dephasing', 0.1)).toBe(1)
    expect(to3(quantumCapacity('dephasing', 0.1).value)).toBe(0.531)
    expect(to3(assistedCapacity('dephasing', 0.1))).toBe(1.531)
  })
})
