/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at B92, COW and DPS.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, captions, the recap and the quiz quote, on the same
 * lib/qcomm/protocols.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MoreQkdProtocolsChapter from './MoreQkdProtocolsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  overlap, usdSuccess, b92Conclusive, b92Outcomes, b92Qber, usdThreshold, fibre, coherentB92,
  simulateB92, simulateCOW, simulateDPS, dpsBits, dpsAttackQber, rateAt, reach,
} from '../../lib/qcomm/protocols.js'
import { transmittance } from '../../lib/quantum/qkdPipeline.js'
import { cowFigure, LAB, pct, rateText } from './figures/bcdShared.js'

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

const LESSON = 'more_qkd_protocols'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)

let cached = null
function allText() {
  if (cached) return cached
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<MoreQkdProtocolsChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  cached = text
  return text
}
// Self check answers and worked steps render only after a click, so the
// source is searched as well as the rendered pages.
const SOURCE = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'MoreQkdProtocolsChapter.jsx'), 'utf8')
const has = (s) => expect(`${allText()} ${SOURCE}`).toContain(s)
const json = () => JSON.parse(readFileSync(contentPath(), 'utf8'))

describe('MoreQkdProtocolsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(3)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<MoreQkdProtocolsChapter page={i} />)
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
      const { container, unmount } = render(<MoreQkdProtocolsChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5])
  }, 30000)

  it('puts the cover first and the exit on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<MoreQkdProtocolsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    for (const id of ['quantum_key_distribution', 'entanglement_based_qkd', 'states_of_light']) {
      expect(first.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    first.unmount()

    const last = render(<MoreQkdProtocolsChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('Further reading')
    for (const id of ['qkd_in_practice', 'quantum_repeaters']) {
      expect(last.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(9)
    for (const id of declared) expect(SOURCE).toContain(`show('${id}')`)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const j = JSON.parse(raw)
    expect(j.id).toBe(LESSON)
    expect(j.level).toBe('advance')
    expect(j.chapter).toMatch(/MoreQkdProtocolsChapter\.jsx/)
    expect(j.simulation.type).toBe('qkd_protocols_lab')
    expect(j.guided_experiments).toHaveLength(3)
    expect(j.quiz).toHaveLength(7)
    for (const q of j.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(j[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 02: overlap 0.707, conclusive 0.25 against 0.5, QBER 6.2% and 16.3%', () => {
    expect(fix(overlap(45), 3)).toBe('0.707')
    expect(b92Conclusive(45)).toBeCloseTo(0.25, 12)
    const o = b92Outcomes(45, LAB.b92.ed)
    expect([fix(o.right, 3), fix(o.wrong, 4)]).toEqual(['0.250', '0.0165'])
    expect(pct(b92Qber(45, 0.033))).toBe('6.2%')
    expect(pct(b92Qber(22.5, 0.033))).toBe('16.3%')
    for (const s of ['which is 0.707 at θ = 45°', '0.25 at θ = 45°. BB84 keeps 0.5', 'QBER = 0.0165 / (0.250 + 0.0165) = 0.062',
      'At θ = 22.5° the QBER is 16.3%', 'conclusive 0.250, QBER 6.2%', '0.5 × 0.967 + 0.5 × 0.033']) has(s)
  })

  it('part 03: USD 0.293, 5.33 dB, 25.4 km; 53.3 km at 22.5°; the photon counts', () => {
    const t = usdThreshold(45)
    expect([fix(usdSuccess(overlap(45)), 3), fix(t.db, 2), fix(t.km, 1)]).toEqual(['0.293', '5.33', '25.4'])
    expect(fix(usdThreshold(22.5).km, 1)).toBe('53.3')
    expect(pct(b92Conclusive(22.5))).toBe('7.3%')
    expect([fix(fibre(20), 3), fix(fibre(30), 3)]).toEqual(['0.380', '0.234'])
    expect([Math.round(1e4 * fibre(20)), Math.round(1e4 * fibre(30)), Math.round(1e4 * usdSuccess(overlap(45)))]).toEqual([3802, 2344, 2929])
    const c = coherentB92(0.1, 1)
    expect([pct(c.eve), pct(c.bob)]).toEqual(['18.1%', '9.5%'])
    for (const s of ['0.293 at θ = 45°', 'that is 5.33 dB, or 25.4 km', 'the limit is 53.3', 'only 7.3% of received photons',
      'Bob expects 3,802 photons', 'so Bob expects 2,344', 'about 2,929', 'succeeds 18.1% of the time', 'at most 9.5% of the time',
      '0.293, 5.33 dB, 25.4 km', 'Eve can deliver only 2,929 of the 3,802']) has(s)
  })

  it('part 04: three monitored pairs, two across a boundary', () => {
    const fig = cowFigure()
    expect([fig.pairs.length, fig.boundary]).toEqual([3, 2])
    expect(cowFigure(3).broken).toBe(1)
    for (const s of ['There are 3, and 2 of them cross a bit boundary', 'Three pairs, two across a bit boundary', '10 01 10 11 01 10']) has(s)
  })

  it('part 05: the COW lab, data QBER near 1% and visibility falling', () => {
    const rows = [0, 0.25, 0.5, 1].map((attack) => simulateCOW({ ...LAB.cow, attack }))
    expect([rows[0].dataClicks, rows[3].dataClicks]).toEqual([23232, 9384])
    expect(pct(rows[0].qber, 2)).toBe('0.93%')
    expect(rows.map((r) => fix(r.visibility, 3))).toEqual(['0.970', '0.767', '0.562', '0.024'])
    for (const s of ['300,000 slots at μ = 0.5 with total', 'transmittance 0.2', '23,232 clicks', 'QBER of 0.93%', 'V = 0.970', 'V falls to 0.767',
      'to 0.562', 'to 0.024', 'from 23,232 to', '9,384', 'visibility of 0.98', 'from 0.970 to 0.024']) has(s)
  }, 20000)

  it('part 06: DPS bits, the 25% attack and the lab run', () => {
    const P = Math.PI
    expect(dpsBits([0, P, P, 0, 0, P, 0, 0]).join(' ')).toBe('1 0 1 0 1 1 0')
    expect([pct(dpsAttackQber(0.5, 0.01)), pct(dpsAttackQber(1, 0.01))]).toEqual(['13.3%', '25.5%'])
    const rows = [0, 0.5, 1].map((attack) => simulateDPS({ ...LAB.dps, attack }))
    expect(rows.map((r) => pct(r.qber, 2))).toEqual(['0.98%', '13.75%', '24.47%'])
    for (const s of ['0 π π 0 0 π 0 0', '1 0 1 0 1 1 0', 'a QBER of 25% from the attack alone', '0.005 + 0.25 = 0.255',
      '13.3% at a = ½ and 25.5% at a = 1', '0.98%, 13.75% and 24.47%', 'about 4,000 clicks', 'μ near 0.14']) has(s)
  }, 20000)

  it('part 07: rates at 50 km and reaches', () => {
    expect(['bb84', 'dps', 'cow', 'b92'].map((k) => rateText(rateAt(k, 50).rate)))
      .toEqual(['2.23 × 10⁻⁴', '7.38 × 10⁻⁵', '3.06 × 10⁻⁴', 'no key'])
    expect(['bb84', 'dps', 'cow', 'b92'].map((k) => fix(reach(k), 0))).toEqual(['142', '95', '160', '25'])
    expect(fix(rateAt('bb84', 50).mu, 2)).toBe('0.48')
    expect(fix(rateAt('dps', 50).mu, 2)).toBe('0.14')
    expect(fix(transmittance(50), 4)).toBe('0.0040')
    for (const s of ['about 0.48', 'about 0.14', 'f = 1.22', 'μ = 0.5', 'decoy BB84 2.23', '142 km, 95 km, 160 km and 25 km', 'η is 0.0040',
      'about 250 times smaller', '1.7 × 10', 'of 3.3%', 'efficiency 4.5%', '0.21 dB/km']) has(s)
  }, 30000)

  it('the B92 lab run the quiz and steps quote', () => {
    const honest = simulateB92({ ...LAB.b92, eta: fibre(20) })
    const eve = simulateB92({ ...LAB.b92, eve: true })
    expect([honest.received, honest.conclusive, pct(honest.qber)]).toEqual([3842, 1042, '5.2%'])
    expect([eve.received, eve.conclusive, pct(eve.qber), eve.eveKnows]).toEqual([2915, 802, '6.2%', 802])
  })

  it('quiz: the numbers the explanations use', () => {
    const quiz = json().quiz
    const text = quiz.map((q) => `${q.question} ${q.explanation}`).join(' ')
    for (const s of ['½ × 0.5 = 0.25', 'For s = 0.707 that is 0.293', '1 − s = 0.293 (5.33 dB, 25.4 km)', '0.0165 per photon and right ones 0.250, giving 6.2%',
      'falls from 0.970 to 0.024']) expect(text).toContain(s)
    expect(dpsBits([0, Math.PI, Math.PI, 0])).toEqual([1, 0, 1])
  })
})
