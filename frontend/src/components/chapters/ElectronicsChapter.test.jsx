/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Electronics for the Lab.
 *
 * Two groups. The first pins every number the worked examples, self checks,
 * captions and recap quote, on the same lib/lab/electronics.js the figures
 * and the lab draw from. The second is the ordinary chapter invariants:
 * every page renders with no em dash, figures are numbered across the whole
 * chapter, the registry and the page list agree, and the JSON keeps what the
 * practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ElectronicsChapter from './ElectronicsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  fullAdder, rippleAdd, rippleGateCount, toBits, bitString, priorityEncoder4, shiftRegister, ticks, srLatch,
  resonance, seriesQ, bandwidth, seriesImpedance, rcCorner, rcLowPass, dB,
  diodeVoltage, voltsPerDecade, thermalVoltage, rectifier,
  invertingGain, nonInvertingGain, closedLoopBandwidth, tiaOutput,
} from '../../lib/lab/electronics.js'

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

const LESSON = 'electronics_for_quantum'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const to = (v, d) => Number(v.toFixed(d))
const sig = (v, d = 3) => Number(v.toPrecision(d))
const L = 10e-6
const C = 1e-9

describe('ElectronicsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<ElectronicsChapter page={i} />)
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
      const { container, unmount } = render(<ElectronicsChapter page={i} />)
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

  it('puts the cover on the first page and the exit panel, pointing on to the quantum experiments, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<ElectronicsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<ElectronicsChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/experiments_showing_quantum"]')).not.toBeNull()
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
    expect(json.chapter).toMatch(/ElectronicsChapter\.jsx/)
    expect(json.simulation.type).toBe('electronics_bench_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the electronics module', () => {
    expect(fullAdder(1, 1, 1)).toEqual({ sum: 1, carry: 1 })
    expect(bitString(shiftRegister([1, 1, 0]).at(-1))).toBe('0110')
    expect(sig(resonance(L, C) / 1e6)).toBe(1.59)
    expect(7e9 / 1e6).toBe(7000)
    expect(to(dB(rcLowPass(1, 1).gain), 2)).toBe(-3.01)
    expect(to(voltsPerDecade() * 1e3, 1)).toBe(59.5)
    expect(closedLoopBandwidth(10e6, 99e3, 1e3)).toBeCloseTo(1e5, 6)
    expect(nonInvertingGain(99e3, 1e3)).toBe(100)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: a 20 ns pulse is 5 ticks of 250 MHz and 20 samples at 1 GS/s', () => {
    expect(1e9 / 250e6).toBe(4)
    expect(Math.round(ticks(20e-9, 250e6))).toBe(5)
    expect(Math.round(ticks(20e-9, 1e9))).toBe(20)
  })

  it('part 02: 3 + 2 = 101 = 5 with 7 gates; 3 + 3 = 110; 1 + 1 + 1 is sum 1 carry 1', () => {
    const r = rippleAdd(toBits(3, 2), toBits(2, 2))
    expect(r.sum[0]).toBe(1)
    expect(r.carries[1]).toBe(0)
    expect(r.sum[1]).toBe(0)
    expect(r.carry).toBe(1)
    expect(bitString([...r.sum, r.carry])).toBe('101')
    expect(r.value).toBe(5)
    expect(rippleGateCount(2)).toBe(7)
    const s = rippleAdd(toBits(3, 2), toBits(3, 2))
    expect(bitString([...s.sum, s.carry])).toBe('110')
    expect(fullAdder(1, 1, 1)).toEqual({ sum: 1, carry: 1 })
  })

  it('part 03: 0110 encodes to 10; 1, 0, 1, 1 gives 0001, 0010, 0101, 1011; two 0s more give 0110 and 1100; S = R = 1 is invalid', () => {
    const e = priorityEncoder4([0, 1, 1, 0])
    expect(bitString(e.code)).toBe('10')
    expect(e.valid).toBe(1)
    expect(shiftRegister([1, 0, 1, 1]).slice(1).map(bitString)).toEqual(['0001', '0010', '0101', '1011'])
    expect(shiftRegister([0, 0], 4, [1, 1, 0, 1]).slice(1).map(bitString)).toEqual(['0110', '1100'])
    expect(srLatch(1, 1, 0).invalid).toBe(true)
  })

  it('part 04: 1.59 MHz, Q 10, 159 kHz, Z = 10 Ω; 20 Ω gives Q 5; 50 Ω gives Q 2; 1 Ω gives 15.9 kHz; 7 GHz at Q 7,000 is 1 MHz', () => {
    const f0 = resonance(L, C)
    expect(Math.sqrt(L * C)).toBeCloseTo(1e-7, 15)
    expect(sig(f0 / 1e6)).toBe(1.59)
    expect(to(seriesQ(10, L, C), 6)).toBe(10)
    expect(to(seriesQ(20, L, C), 6)).toBe(5)
    expect(to(seriesQ(50, L, C), 6)).toBe(2)
    expect(sig(bandwidth(f0, 10) / 1e3)).toBe(159)
    expect(to(seriesImpedance(10, L, C, f0).mag, 6)).toBe(10)
    expect(to(seriesQ(1, L, C), 6)).toBe(100)
    expect(sig(bandwidth(f0, 100) / 1e3)).toBe(15.9)
    expect(7e9 / 7000).toBe(1e6)
  })

  it('part 05: 1.59 kHz, −3.01 dB and −45° at fc, −20.0 dB and −84.3° at 15.9 kHz; the 2 kHz design', () => {
    const fc = rcCorner(1e3, 100e-9)
    expect(sig(fc / 1e3)).toBe(1.59)
    expect(to(dB(rcLowPass(fc, fc).gain), 2)).toBe(-3.01)
    expect(to(rcLowPass(fc, fc).phaseDeg, 1)).toBe(-45)
    expect(to(rcLowPass(10 * fc, fc).gain, 4)).toBe(0.0995)
    expect(to(dB(rcLowPass(10 * fc, fc).gain), 1)).toBe(-20)
    expect(to(rcLowPass(10 * fc, fc).phaseDeg, 1)).toBe(-84.3)
    expect(to(dB(rcLowPass(100e3, 2e3).gain), 0)).toBe(-34)
    expect(to(rcLowPass(1e3, 2e3).gain, 2)).toBe(0.89)
    expect(to(dB(rcLowPass(1e3, 2e3).gain), 0)).toBe(-1)
  })

  it('part 06: VT 25.85 mV, 0.655 V at 1 mA, 0.714 V at 10 mA, 59.5 mV per decade; 9.3 V, 9.3 mA, 0.186 V ripple, 1.86 V at 100 µF, 3,720 µF for 0.05 V', () => {
    expect(to(thermalVoltage(300) * 1e3, 2)).toBe(25.85)
    expect(to(diodeVoltage(1e-3), 3)).toBe(0.655)
    expect(to(diodeVoltage(1e-2), 3)).toBe(0.714)
    expect(to(voltsPerDecade() * 1e3, 1)).toBe(59.5)
    const r = rectifier({ vPeak: 10, freq: 50, rLoad: 1e3, c: 1000e-6 })
    expect(to(r.vOut, 3)).toBe(9.3)
    expect(to(r.iLoad * 1e3, 3)).toBe(9.3)
    expect(to(r.ripple, 3)).toBe(0.186)
    expect(to(rectifier({ vPeak: 10, freq: 50, rLoad: 1e3, c: 100e-6 }).ripple, 2)).toBe(1.86)
    expect(to((r.iLoad / (50 * 0.05)) * 1e6, 0)).toBe(3720)
  })

  it('part 07: −10 gives 909 kHz, 100 gives 99.0 kHz, 1,000 gives 9.99 kHz; non-inverting 10 gives 1 MHz; TIA −0.1 V; two stages about 0.6 MHz', () => {
    expect(invertingGain(10e3, 1e3)).toBe(-10)
    expect(sig(closedLoopBandwidth(10e6, 10e3, 1e3) / 1e3)).toBe(909)
    expect(sig(closedLoopBandwidth(10e6, 100e3, 1e3) / 1e3)).toBe(99)
    expect(sig(closedLoopBandwidth(10e6, 1e6, 1e3) / 1e3)).toBe(9.99)
    expect(nonInvertingGain(9e3, 1e3)).toBe(10)
    expect(closedLoopBandwidth(10e6, 9e3, 1e3)).toBeCloseTo(1e6, 6)
    expect(to(tiaOutput(1e-6, 1e5), 6)).toBe(-0.1)
    // Two identical single-pole stages: the −3 dB point falls by √(√2 − 1).
    const two = closedLoopBandwidth(10e6, 10e3, 1e3) * Math.sqrt(Math.SQRT2 - 1)
    expect(to(two / 1e6, 1)).toBe(0.6)
    expect(to(20 * Math.log10(10), 0)).toBe(20)
  })
})
