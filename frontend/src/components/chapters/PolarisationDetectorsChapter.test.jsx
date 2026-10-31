/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Polarisation Optics and Detectors.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/qcomm/polarisation.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PolarisationDetectorsChapter from './PolarisationDetectorsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  STATES, bloch, linearAt, measureIn, through, nameOf, extinctionError, passiveReceiver,
  misalignment, angleForError, beatGain, beatTerm, quadratureSnr, dB, DETECTORS, darkPerGate,
  measuredRate, jitterSpill, afterpulseError, etaTotal, bb84Clicks, lossForQber, clickProbability,
  GYS, transmittance,
} from '../../lib/qcomm/polarisation.js'
import { triple } from './figures/poShared.js'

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

const LESSON = 'polarisation_optics_and_detectors'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)
const pct = (v, d = 2) => (100 * v).toFixed(d)

let cached = null
function allText() {
  if (cached) return cached
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<PolarisationDetectorsChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  cached = text
  return text
}
// Self check answers render only after "Show the answer", so the source is
// searched as well as the rendered pages.
const SOURCE = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'PolarisationDetectorsChapter.jsx'), 'utf8')
const has = (s) => expect(`${allText()} ${SOURCE}`).toContain(s)

const ING = DETECTORS.ingaas
const SN = DETECTORS.snspd
const link = (det, loss, ap = det.ap) => bb84Clicks({ mu: 0.5, eta: etaTotal(loss, det.eta), y0: darkPerGate(det), ed: 0.01, ap })

describe('PolarisationDetectorsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<PolarisationDetectorsChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  }, 30000)

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<PolarisationDetectorsChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  }, 30000)

  it('puts the cover first and the exit on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<PolarisationDetectorsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    for (const id of ['optical_bench', 'qubits_states', 'quantum_photodetection']) {
      expect(first.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    first.unmount()

    const last = render(<PolarisationDetectorsChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('Further reading')
    for (const id of ['quantum_key_distribution', 'qkd_in_practice']) {
      expect(last.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(10)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/PolarisationDetectorsChapter\.jsx/)
    expect(json.simulation.type).toBe('polarisation_qubit_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 02: D, R and linear at 30°; R is unbiased in H/V', () => {
    expect(triple(bloch(STATES.D))).toBe('(1.00, 0.00, 0.00)')
    expect(triple(bloch(STATES.R))).toBe('(0.00, 1.00, 0.00)')
    expect(triple(bloch(linearAt(30)))).toBe('(0.87, 0.00, 0.50)')
    expect(fix(measureIn(linearAt(30), 'HV'), 2)).toBe('0.75')
    expect(fix(Math.cos(Math.PI / 6), 3)).toBe('0.866')
    expect(fix(measureIn(STATES.R, 'HV'), 1)).toBe('0.5')
    for (const s of ['D is (1.00, 0.00, 0.00) and R is (0.00, 1.00, 0.00)', 'Linear at 30° is (0.87, 0.00, 0.50)',
      'probability 0.75', 'α = cos 30° = 0.866', 'Bloch vector (0.87, 0.00, 0.50)']) has(s)
  })

  it('part 03: plates, the R/L measurement and the extinction ratio', () => {
    expect(nameOf(through(STATES.H, [{ type: 'hwp', angle: 22.5 }]))).toBe('D')
    expect(nameOf(through(STATES.H, [{ type: 'hwp', angle: 45 }]))).toBe('V')
    expect(nameOf(through(STATES.H, [{ type: 'qwp', angle: -45 }]))).toBe('R')
    expect(nameOf(through(STATES.D, [{ type: 'qwp', angle: 0 }]))).toBe('R')
    expect(nameOf(through(STATES.R, [{ type: 'qwp', angle: 45 }]))).toBe('H')
    expect(nameOf(through(STATES.L, [{ type: 'qwp', angle: 45 }]))).toBe('V')
    expect(fix(measureIn(STATES.H, 'RL'), 1)).toBe('0.5')
    expect(nameOf(through(STATES.H, [{ type: 'hwp', angle: 45 }, { type: 'hwp', angle: 22.5 }]))).toBe('A')
    expect(pct(extinctionError(30), 4)).toBe('0.0999')
    expect(pct(extinctionError(20))).toBe('0.99')
    for (const s of ['half wave plate at 22.5° turns H into D', 'half wave plate at 45° turns H into V', 'quarter wave plate at −45° turns H into R',
      'one at 0° turns D into R', '0.0999% at 30 dB', '0.99% at 20 dB', 'splits 0.50 : 0.50', '2 × 22.5° − 90° = −45°']) has(s)
  })

  it('part 04: the passive receiver for H, D and R', () => {
    const h = passiveReceiver(STATES.H)
    expect([h.H, h.V, h.D, h.A].map((x) => fix(x, 2))).toEqual(['0.50', '0.00', '0.25', '0.25'])
    const d = passiveReceiver(STATES.D)
    expect([d.H, d.V, d.D, d.A].map((x) => fix(x, 2))).toEqual(['0.25', '0.25', '0.50', '0.00'])
    const r = passiveReceiver(STATES.R)
    expect([r.H, r.V, r.D, r.A].every((x) => fix(x, 2) === '0.25')).toBe(true)
    for (const s of ['0.50, 0, 0.25 and 0.25', 'H 0.50, V 0, D 0.25, A 0.25', 'H 0.25, V 0.25, D 0.50, A 0', 'probability 0.25']) has(s)
  })

  it('part 05: drift errors and the angles they allow', () => {
    expect(pct(misalignment(20))).toBe('3.02')
    expect(pct(misalignment(90), 0)).toBe('50')
    expect(fix(angleForError(0.033), 1)).toBe('20.9')
    expect(fix(angleForError(0.033) / 2, 1)).toBe('10.5')
    expect(fix(angleForError(0.01), 1)).toBe('11.5')
    expect(fix((Math.asin(0.1) * 180) / Math.PI, 2)).toBe('5.74')
    for (const s of ['A turn of 20° gives 3.02%', 'turn of 20.9°', 'or 10.5°', '50% at 90°', 'Δ = 11.5° on the sphere', 'asin(0.1) = 5.74°', 'turned by 5.7°']) has(s)
  })

  it('part 06: the beat term and its gain', () => {
    expect(beatTerm(1e-9, 1e-3).toExponential(2)).toBe('2.00e-6')
    expect(Math.round(beatGain(1e-9, 1e-3))).toBe(2000)
    expect(fix(dB(beatGain(1e-9, 1e-3)), 1)).toBe('33.0')
    for (const s of ['±2.00 × 10⁻⁶ W', '2,000 times', '33.0 dB', '= 2.00 × 10⁻⁶ W']) has(s)
  })

  it('part 07: homodyne 40 (16.0 dB), heterodyne 20 (13.0 dB)', () => {
    const s = quadratureSnr(10)
    expect([Math.round(s.homodyne), Math.round(s.heterodyne)]).toEqual([40, 20])
    expect([fix(dB(s.homodyne), 1), fix(dB(s.heterodyne), 1)]).toEqual(['16.0', '13.0'])
    for (const s2 of ['SNR 40 (16.0 dB)', 'heterodyne 20 (13.0 dB)', '16.0 − 13.0 = 3.0 dB', '20/0.5 = 40']) has(s2)
  })

  it('part 08: detector numbers, dead time, jitter and afterpulses', () => {
    expect([DETECTORS.pmt.eta, DETECTORS.si.eta, ING.eta, SN.eta]).toEqual([0.25, 0.65, 0.10, 0.90])
    expect(darkPerGate(ING).toExponential(2)).toBe('1.00e-6')
    expect(darkPerGate(SN).toExponential(0)).toBe('1e-8')
    expect(measuredRate(1e5, ING.dead).toExponential(2)).toBe('5.00e+4')
    expect(pct(jitterSpill(ING.jitter, 1e-9))).toBe('1.24')
    expect(pct(jitterSpill(DETECTORS.si.jitter, 1e-9), 1)).toBe('15.3')
    expect(pct(afterpulseError(0.05))).toBe('2.38')
    for (const s of ['(0.25)', '(0.65)', '(0.10)', '(0.90)', '5.00 × 10⁴', '1.24%', '15.3%', '2.38%', '10⁻⁸ dark clicks per gate', '10 µs dead time']) has(s)
  })

  it('part 09: the click model, the 20 dB link and the reach', () => {
    const g = bb84Clicks({ mu: 0.5, eta: transmittance(50), y0: GYS.y0, ed: GYS.ed })
    expect(g.Q.toExponential(2)).toBe('2.01e-3')
    expect(pct(g.E)).toBe('3.34')
    const a = link(ING, 20)
    expect(a.signal.toExponential(2)).toBe('5.00e-4')
    expect(a.Q.toExponential(2)).toBe('5.26e-4')
    expect(pct(a.E)).toBe('3.43')
    expect(pct(link(ING, 20, 0).E)).toBe('1.10')
    const c = link(SN, 20)
    expect(pct(c.E)).toBe('1.00')
    expect(Math.round(c.signal / a.signal)).toBe(9)
    expect(pct(link(ING, 0).E)).toBe('3.33')
    expect(pct(link(SN, 50).E)).toBe('1.11')
    expect(fix(lossForQber(ING), 1)).toBe('39.9')
    expect(fix(lossForQber(SN), 1)).toBe('70.6')
    expect(pct(clickProbability(0.5, 0.1, 1e-6))).toBe('4.88')
    for (const s of ['Q = 2.01 × 10⁻³', '3.34%', '5.00 × 10⁻⁴', 'Q = 5.26 × 10⁻⁴', 'QBER = 3.43%', '1.10%', 'QBER = 1.00%',
      'starts at 3.33%', '1.11% at 50 dB', '39.9 dB', '70.6 dB', 'about 200 km', 'about 353 km', '4.88%', 'nearly nine times']) has(s)
  })

  it('the quiz keys agree with the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[0].answer).toBe(fix(measureIn(linearAt(30), 'HV'), 2))
    const h = passiveReceiver(STATES.H)
    expect(quiz[2].answer).toBe(`${fix(h.H, 2)}, 0, ${fix(h.D, 2)}, ${fix(h.A, 2)}`)
    expect(quiz[3].answer).toBe(`${pct(misalignment(20.9), 1)}%`)
    expect(quiz[5].answer).toContain(`Homodyne ${Math.round(quadratureSnr(10).homodyne)}`)
    expect(measuredRate(1e5, ING.dead)).toBeCloseTo(5e4, 6)
  })
})
