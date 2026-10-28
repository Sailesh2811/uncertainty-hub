/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Shots, Readout Mitigation, a Real Run.
 *
 * The first group pins every number the prose and the worked examples quote,
 * on lib/quantum/readoutMitigation.js and the trimmed snapshot the figures and
 * the lab draw from. The second is the ordinary chapter invariants.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import RunningOnHardwareChapter from './RunningOnHardwareChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  standardError, shotsForError, expectationWithError, confusion, matVec, mitigateP0, mitigateCounts,
  tvd, expectedShotTvd, countBand, CIRCUITS, predictRun, simulateRun, deviceSetup,
} from '../../lib/quantum/readoutMitigation.js'
import { snapshotDevice } from '../../lib/quantum/deviceSnapshot.js'
import { seededRng } from '../../lib/quantum/densityMatrix.js'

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

const LESSON = 'running_on_hardware'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'hardware', `${LESSON}.json`,
)

describe('RunningOnHardwareChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<RunningOnHardwareChapter page={i} />)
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
      const { container, unmount } = render(<RunningOnHardwareChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('puts the cover on the first page and the exit panel, with the 3D links, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<RunningOnHardwareChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<RunningOnHardwareChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href*="/labs/superconducting"]')).not.toBeNull()
    last.unmount()
  })

  it('links the Sandbox and the capstone on the real-run page', () => {
    const { container, unmount } = render(<RunningOnHardwareChapter page={3} />)
    expect(container.querySelector('a[href="/sandbox"]')).not.toBeNull()
    expect(container.querySelector('a[href="/projects/transpile-and-run-on-ibm"]')).not.toBeNull()
    unmount()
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
    expect(json.chapter).toMatch(/RunningOnHardwareChapter\.jsx/)
    expect(json.simulation.type).toBe('real_run_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  const torino = snapshotDevice('ibm_torino')
  const fez = snapshotDevice('ibm_fez')

  it('part 01: ±0.0158 at 1,000 shots, half at 4,000, 2,500 and 900 shots for ±0.01; two runs differ by ±0.022', () => {
    expect(standardError(0.5, 1000)).toBeCloseTo(0.0158, 4)
    expect(standardError(0.5, 4000)).toBeCloseTo(0.0079, 4)
    expect(shotsForError(0.5, 0.01)).toBe(2500)
    expect(shotsForError(0.1, 0.01)).toBe(900)
    expect(shotsForError(0.5, 0.005)).toBe(10000)
    expect(Math.SQRT2 * standardError(0.5, 1000)).toBeCloseTo(0.022, 3)
  })

  it('part 02: ⟨Z⟩ = 0.760 ± 0.021, ⟨ZZ⟩ = 0.850 ± 0.017, and the ⟨Z⟩ = 0 error is 0.032', () => {
    const z = expectationWithError({ 0: 880, 1: 120 })
    expect(z.value).toBeCloseTo(0.76, 9)
    expect(z.error).toBeCloseTo(0.021, 3)
    const zz = expectationWithError({ '00': 470, '11': 455, '01': 40, '10': 35 }, [0, 1])
    expect(zz.value).toBeCloseTo(0.85, 9)
    expect(zz.error).toBeCloseTo(0.017, 3)
    expect((1 - zz.value) / zz.error).toBeCloseTo(9, 0)
    expect(expectationWithError({ 0: 500, 1: 500 }).error).toBeCloseTo(0.032, 3)
  })

  it('part 03: 0.515 and 0.485; torino medians and q15; 00 read correctly 98.18%', () => {
    const m = matVec(confusion(0.02, 0.05), [0.5, 0.5])
    expect(m[0]).toBeCloseTo(0.515, 9)
    expect(torino.summary.readout).toBe(0.0139)
    expect(torino.summary.worstReadout).toBe(0.1744)
    expect(torino.chains[1]).toEqual([15])
    expect(torino.qubit_props[15].readout_error).toBe(0.0029)
    expect(torino.chains[2]).toEqual([130, 131])
    expect(torino.qubit_props[130].readout_error).toBe(0.0069)
    expect(torino.qubit_props[131].readout_error).toBe(0.0114)
    expect(deviceSetup(torino, 2).M[0][0]).toBeCloseTo(0.9818, 4)
    expect(torino.calibration_at.slice(0, 10)).toBe('2026-09-19')
  })

  it('part 04: 0.5914 ± 0.0167 from 600; 1.0054 and −0.0054 from 985, clipped to (1, 0); 11% and 4%', () => {
    expect(mitigateP0(0.6, 0.02, 0.05)).toBeCloseTo(0.5914, 4)
    const a = mitigateCounts({ 0: 600, 1: 400 }, confusion(0.02, 0.05))
    expect(a.rawError[0]).toBeCloseTo(0.0155, 4)
    expect(a.mitigatedError[0]).toBeCloseTo(0.0167, 4)
    const b = mitigateCounts({ 0: 985, 1: 15 }, confusion(0.02, 0.05))
    expect(b.mitigated[0]).toBeCloseTo(1.0054, 4)
    expect(b.mitigated[1]).toBeCloseTo(-0.0054, 4)
    expect(b.clipped).toEqual([1, 0])
    expect(1 / 0.9).toBeCloseTo(1.11, 2)
    expect(1 / 0.96).toBeCloseTo(1.04, 2)
    expect(2 ** 40).toBeGreaterThan(1e12)
  })

  it('part 05: medians, the fez chain with q96 at 2.71%, and 96.2% against 97.2%', () => {
    for (const name of ['ibm_brisbane', 'ibm_torino', 'ibm_fez']) {
      const s = snapshotDevice(name).summary
      expect(s.worstReadout).toBeGreaterThan(0.1)
      expect(s.t1).toBeGreaterThan(190)
      expect(s.t1).toBeLessThan(215)
      expect(s.twoQubit).toBeGreaterThanOrEqual(0.0049)
      expect(s.twoQubit).toBeLessThanOrEqual(0.008)
      expect(s.sx).toBeCloseTo(0.0004, 4)
      expect(s.readout).toBeCloseTo(0.014, 2)
    }
    expect(fez.chains[3]).toEqual([95, 96, 97])
    expect(fez.qubit_props[96].readout_error).toBe(0.0271)
    expect(fez.summary.readout).toBe(0.0153)
    const fezOk = deviceSetup(fez, 3).M[0][0]
    const torOk = deviceSetup(torino, 3).M[0][0]
    expect(fezOk).toBeCloseTo(0.962, 3)
    expect(torOk).toBeCloseTo(0.972, 3)
  })

  it('part 06: the torino Bell prediction 0.4905 and 0.0095, TVD 0.0189 then 0.0008; readout adds 0.0091', () => {
    const r = predictRun(CIRCUITS.bell, torino)
    expect(r.predicted[0]).toBeCloseTo(0.4905, 4)
    expect(r.predicted[1]).toBeCloseTo(0.0095, 4)
    expect(r.beforeReadout[1]).toBeCloseTo(0.0004, 4)
    expect(r.beforeReadout[0]).toBeCloseTo(0.4996, 4)
    expect(r.mitigated[0]).toBeCloseTo(0.4996, 4)
    const before = tvd(r.predicted, r.ideal)
    const after = tvd(r.mitigated, r.ideal)
    expect(before).toBeCloseTo(0.0189, 4)
    expect(after).toBeCloseTo(0.0008, 4)
    expect(1 - after / before).toBeCloseTo(0.96, 2)
    expect(0.0069 * (1 - 0.0114)).toBeCloseTo(0.0068, 4)
    expect(0.0114 * (1 - 0.0069)).toBeCloseTo(0.0113, 4)
    expect(r.beforeReadout[0] * (0.0069 * (1 - 0.0114) + 0.0114 * (1 - 0.0069))).toBeCloseTo(0.0091, 4)
  })

  it('part 07: band 470 to 534, run 1 has 492 and is 0.0137 away against 0.0149', () => {
    const r = predictRun(CIRCUITS.bell, torino)
    const band = countBand(r.predicted[0], 1024)
    expect(band.mean).toBeCloseTo(502.3, 1)
    expect(band.sd).toBeCloseTo(16.0, 1)
    expect(Math.round(band.low)).toBe(470)
    expect(Math.round(band.high)).toBe(534)
    const run = simulateRun(CIRCUITS.bell, torino, 1024, seededRng(1))
    expect(run.counts['00']).toBe(492)
    expect(tvd(run.raw, r.predicted)).toBeCloseTo(0.0137, 4)
    expect(expectedShotTvd(r.predicted, 1024)).toBeCloseTo(0.0149, 4)
    expect((band.mean - 440) / band.sd).toBeGreaterThan(3.8)
  })
})
