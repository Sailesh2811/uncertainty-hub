/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Pulses and DRAG.
 *
 * Two groups. The first pins every number the worked examples quote, on the
 * same lib/quantum/pulses.js the figures and the lab draw from. The second is
 * the ordinary chapter invariants: every page renders with no em dash,
 * figures are numbered across the whole chapter, the registry and the page
 * list agree, and the JSON keeps what the practice page needs.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, vi } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PulseLevelControlChapter from './PulseLevelControlChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  rabiP1, maxP1, generalizedRabiMHz, piPulseNs, rabiAngleDeg, ramseyP1, ramseyPeriodNs, gaussianEnvelope,
  amplitudeForAngleMHz, spectrumAt, squareEnvelope, rabiSweep, fitRabi, ramseyData, fitRamsey, findPiAmplitude,
  squareAtTime, gaussianAtTime, dragReport, crGate, crTimeNs, cryoLeakage, dragSpectrumAt,
  axisRotation, rz, matMul, gateFidelity,
} from '../../lib/quantum/pulses.js'

vi.setConfig({ testTimeout: 60000 })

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

const LESSON = 'pulse_level_control'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'hardware', `${LESSON}.json`,
)

describe('PulseLevelControlChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<PulseLevelControlChapter page={i} />)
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
      const { container, unmount } = render(<PulseLevelControlChapter page={i} />)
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

  it('puts the cover on the first page and the exit panel, with the 3D links, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<PulseLevelControlChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<PulseLevelControlChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.textContent).toContain('See it in 3D')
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
    expect(json.level).toBe('hardware')
    expect(json.chapter).toMatch(/PulseLevelControlChapter\.jsx/)
    expect(json.simulation.type).toBe('pulse_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 25 MHz gives 20 ns and 10 ns, P1 0.5; 10 MHz for 75 ns is 270°', () => {
    expect(piPulseNs(25)).toBeCloseTo(20, 9)
    expect(rabiP1(25, 0, 10)).toBeCloseTo(0.5, 9)
    expect(rabiAngleDeg(10, 75)).toBeCloseTo(270, 9)
    expect(rabiP1(10, 0, 75)).toBeCloseTo(0.5, 9)
    expect((2 * Math.PI * 25) / 1000).toBeCloseTo(0.157, 3)
  })

  it('part 02: 26.9 MHz, top 0.862, 0.850 after 20 ns; Δ = Ω halves the top', () => {
    expect(generalizedRabiMHz(25, 10)).toBeCloseTo(26.9, 1)
    expect(maxP1(25, 10)).toBeCloseTo(0.862, 3)
    expect(rabiP1(25, 10, 20)).toBeCloseTo(0.850, 3)
    expect(maxP1(25, 25)).toBeCloseTo(0.5, 9)
  })

  it('part 03: area 10.70 ns, peak 46.7 MHz (1.87 times 25), 23.4 MHz at 40 ns; spectra 0.127 and 0.0070', () => {
    expect(gaussianEnvelope(20).area).toBeCloseTo(10.70, 2)
    expect(Math.PI / gaussianEnvelope(20).area).toBeCloseTo(0.293, 3)
    expect(amplitudeForAngleMHz('gaussian', 20)).toBeCloseTo(46.7, 1)
    expect(amplitudeForAngleMHz('gaussian', 20) / 25).toBeCloseTo(1.87, 2)
    expect(amplitudeForAngleMHz('gaussian', 40)).toBeCloseTo(23.4, 1)
    expect(spectrumAt(squareEnvelope(10), 250)).toBeCloseTo(0.127, 3)
    expect(spectrumAt(gaussianEnvelope(10), 250)).toBeCloseTo(0.0070, 4)
    expect(spectrumAt(squareEnvelope(10), 250) / spectrumAt(gaussianEnvelope(10), 250)).toBeCloseTo(18, 0)
  })

  it('part 04: 2 µs period, 0.5 and 0 at 0.5 and 1 µs; fits 46.68 MHz and 0.500 MHz', () => {
    expect(ramseyPeriodNs(0.5)).toBeCloseTo(2000, 9)
    expect(ramseyP1(0.5, 500)).toBeCloseTo(0.5, 9)
    expect(ramseyP1(0.5, 1000)).toBeCloseTo(0, 9)
    expect(fitRabi(rabiSweep({ seed: 1 }))).toBeCloseTo(46.68, 2)
    expect(findPiAmplitude({ envelope: 'gaussian', tg: 20, alphaMHz: -250 })).toBeCloseTo(46.69, 2)
    expect(fitRamsey(ramseyData({ seed: 1 }))).toBeCloseTo(0.500, 3)
    expect(ramseyData({ seed: 1 })).toHaveLength(41)
  })

  it('part 05: square 0.49% against the schematic 1%; Gaussian 2.7e-5, 6.8e-5 and 8.6e-6; about 180-fold', () => {
    const sq = squareAtTime({ alphaMHz: -250, tg: 20 })
    const ga = gaussianAtTime({ alphaMHz: -250, tg: 20 })
    expect(sq.leakage).toBeCloseTo(4.88e-3, 5)
    expect(cryoLeakage(25, -250)).toBeCloseTo(0.01, 12)
    expect(ga.leakage).toBeCloseTo(2.75e-5, 6)
    expect(sq.leakage / ga.leakage).toBeCloseTo(178, -1)
    expect(gaussianAtTime({ alphaMHz: -200, tg: 20 }).leakage).toBeCloseTo(6.8e-5, 6)
    expect(gaussianAtTime({ alphaMHz: -340, tg: 20 }).leakage).toBeCloseTo(8.6e-6, 7)
    expect(gaussianAtTime({ alphaMHz: -250, tg: 10 }).leakage).toBeCloseTo(3.1e-4, 5)
  })

  it('part 06: 230-fold error, 4-fold leakage; best β −0.497; 720-fold and 346-fold against square; 190-fold at 10 ns', () => {
    const d = dragReport({ alphaMHz: -250, tg: 20 })
    const sq = squareAtTime({ alphaMHz: -250, tg: 20 })
    expect(d.gaussian.error).toBeCloseTo(4.34e-3, 5)
    expect(d.firstOrder.error).toBeCloseTo(1.88e-5, 7)
    expect(d.firstOrder.leakage).toBeCloseTo(6.79e-6, 8)
    expect(Math.round(d.gaussian.error / d.firstOrder.error)).toBe(231)
    expect(d.gaussian.leakage / d.firstOrder.leakage).toBeCloseTo(4, 0)
    expect(d.optimal.beta).toBeCloseTo(-0.497, 3)
    expect(d.minLeak.beta).toBeCloseTo(-1, 1)
    expect(d.minLeak.leakage).toBeLessThan(1e-9)
    expect(sq.error).toBeCloseTo(6.52e-3, 5)
    expect(sq.leakage / d.firstOrder.leakage).toBeCloseTo(720, -1)
    expect(Math.round(sq.error / d.firstOrder.error)).toBe(346)
    expect(sq.leakage / d.gaussian.leakage).toBeCloseTo(180, -1)
    const at10 = dragReport({ alphaMHz: -250, tg: 10 })
    expect(squareAtTime({ alphaMHz: -250, tg: 10 }).leakage / at10.firstOrder.leakage).toBeCloseTo(190, -1)
  })

  it('part 06: the (1 + β) factor puts a spectral zero on the 1 to 2 transition at β = −1', () => {
    const at = (beta) => dragSpectrumAt({ tg: 20, alphaMHz: -250, beta, fMHz: -250 })
    expect(at(-0.5) / at(0)).toBeCloseTo(0.5, 2)
    expect(at(-1) / at(0)).toBeLessThan(1e-3)
  })

  it('part 07: Z(θ) then a pulse at φ equals a pulse at φ − θ then Z(θ)', () => {
    const th = 0.7, ph = 0.3, ang = Math.PI / 2
    const lhs = matMul(axisRotation(ph, ang), rz(th))
    expect(gateFidelity(lhs, matMul(rz(th), axisRotation(ph - th, ang)))).toBeCloseTo(1, 9)
    expect(gateFidelity(lhs, matMul(rz(th), axisRotation(ph + th, ang)))).toBeLessThan(0.9)
  })

  it('part 07: 125 ns, plain 0.856, echoed 0.99983; IX 2 MHz gives 0.584', () => {
    const rates = { zx: 2, ix: 1, zi: 0.5, zz: 0.1 }
    expect(crTimeNs(2)).toBeCloseTo(125, 9)
    expect(crGate(rates).fidelity).toBeCloseTo(0.856, 3)
    expect(crGate({ ...rates, echo: true }).fidelity).toBeCloseTo(0.99983, 5)
    expect(crGate({ ...rates, ix: 2 }).fidelity).toBeCloseTo(0.584, 3)
    expect(crGate({ ...rates, ix: 2, echo: true }).fidelity).toBeGreaterThan(0.9998)
  })
})
