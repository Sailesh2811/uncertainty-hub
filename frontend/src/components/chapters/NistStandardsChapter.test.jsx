/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at NIST Standards in Use.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, captions, the recap and the quiz quote, on the same
 * lib/pqc/standards.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import NistStandardsChapter from './NistStandardsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  schemeById, kemExchangeBytes, TIMELINE, CATEGORIES, sieveLog2, betaFor, quantumOf, AES_GATES_LOG2, FAILURE_LOG2,
  KEX, authBytes, handshake, INITIAL_WINDOW, timingAttack, bruteForce, SECRET, NOISE, migrationPlan, lateAt, mosca,
  handshakeBytes,
} from '../../lib/pqc/standards.js'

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

const LESSON = 'nist_standards_and_attacks'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const n = (v) => v.toLocaleString('en-US')

describe('NistStandardsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<NistStandardsChapter page={i} />)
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
      const { container, unmount } = render(<NistStandardsChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  }, 30000)

  it('puts the cover first and the exit, which ends the elective and points to QKD, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<NistStandardsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<NistStandardsChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.textContent).toContain('so does the Post-Quantum Cryptography elective')
    expect(last.container.querySelector('a[href="/lesson/quantum_key_distribution"]')).not.toBeNull()
    expect(last.container.querySelector('a[href="/lesson/qkd_in_practice"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Further reading')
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
    expect(json.chapter).toMatch(/NistStandardsChapter\.jsx/)
    expect(json.simulation.type).toBe('pqc_deployment_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the module', () => {
    const q = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(schemeById('mlkem768').kind).toBe('kem')
    expect(q[0].answer).toMatch(/ML-KEM/)
    expect(q[1].answer).toBe(CATEGORIES[2].like)
    expect(q[2].answer).toBe(`2${String(Math.round(quantumOf(150))).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`)
    expect(q[4].answer).toBe(n(handshakeBytes('hybrid')))
    expect(q[4].options).toContain(n(handshakeBytes('mlkem768')))
    expect(q[5].answer).toBe(n(authBytes('mldsa44')))
    expect(q[5].options).toContain(n(authBytes('mldsa44', { scts: false })))
    expect(mosca({ x: 10, y: 4, z: 12 }).margin).toBe(-2)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 69, 26, 15, then 4 and 3; 3/69 is about 4%', () => {
    expect(TIMELINE.filter((t) => t.count).map((t) => t.count)).toEqual([69, 26, 15, 4, 3])
    expect(Math.round((3 / 69) * 100)).toBe(4)
  })

  it('part 02: ML-KEM exchanges of 1,568, 2,272 and 3,136 bytes', () => {
    expect(kemExchangeBytes(schemeById('mlkem512'))).toBe(1568)
    expect(kemExchangeBytes(schemeById('mlkem768'))).toBe(2272)
    expect(kemExchangeBytes(schemeById('mlkem1024'))).toBe(3136)
    expect(schemeById('mldsa44').category).toBe(2)
    expect(schemeById('mldsa87').category).toBe(5)
  })

  it('part 03: 2¹⁴⁶ and 2¹³³ at β = 500; β 514 for 2¹⁵⁰; 490 and 540 for category 1', () => {
    expect(Math.round(sieveLog2(500))).toBe(146)
    expect(Math.round(sieveLog2(500, 'quantum'))).toBe(133)
    expect(betaFor(150)).toBeCloseTo(513.7, 1)
    expect(quantumOf(150)).toBeCloseTo(136.1, 1)
    expect(Math.round(betaFor(AES_GATES_LOG2[1]))).toBe(490)
    expect(Math.round(betaFor(AES_GATES_LOG2[1], 'quantum'))).toBe(540)
    expect(AES_GATES_LOG2).toEqual({ 1: 143, 3: 207, 5: 272 })
    // "about 10% larger" block size for the same cost
    expect(0.292 / 0.265).toBeCloseTo(1.10, 2)
  })

  it('part 04: the attack picks 3 at 100 samples but not at 1 or 10, and 8,013 against 8,388,608', () => {
    expect(SECRET).toBe('3f9a1c')
    expect(NOISE).toBe(3)
    expect(timingAttack({ samples: 100, seed: 1 }).steps[0].chosen).toBe('3')
    expect(timingAttack({ samples: 10, seed: 1 }).steps[0].chosen).not.toBe('3')
    expect(timingAttack({ samples: 1, seed: 1 }).steps[0].chosen).not.toBe('3')
    expect(timingAttack({ samples: 100, seed: 1 }).queries).toBe(8013)
    expect(bruteForce()).toEqual({ all: 16777216, expected: 8388608 })
    expect(Math.round(bruteForce().expected / 8013)).toBeGreaterThan(1000)
    expect(3 / Math.sqrt(100)).toBeCloseTo(0.3, 9)
    expect(3 / Math.sqrt(10)).toBeCloseTo(0.95, 2)
    expect(6 / Math.sqrt(400)).toBeCloseTo(0.3, 9)
    expect(FAILURE_LOG2.mlkem512).toBeLessThan(-138)
  })

  it('part 05: 1,216 out, 1,120 back, 2,336 in all; flights of 480 and 1,568', () => {
    const k = KEX.find((x) => x.id === 'hybrid768')
    expect([k.client, k.server, k.client + k.server]).toEqual([1216, 1120, 2336])
    expect(handshake({ kex: 'x25519', sig: 'ecdsa-p256' }).server).toBe(480)
    expect(handshake({ kex: 'hybrid768', sig: 'ecdsa-p256' }).server).toBe(1568)
    expect(authBytes('ecdsa-p256')).toBe(448)
    expect(INITIAL_WINDOW).toBe(14600)
    expect(handshakeBytes('hybrid') - handshakeBytes('x25519')).toBe(2272)
  })

  it('part 06: 14,724 and a 15,844-byte flight; FN-DSA 5,124 and 6,244', () => {
    expect(authBytes('mldsa44')).toBe(14724)
    expect(handshake({ kex: 'hybrid768', sig: 'mldsa44' })).toMatchObject({ server: 15844, extraRoundTrip: true })
    expect(authBytes('fndsa512')).toBe(5124)
    expect(handshake({ kex: 'hybrid768', sig: 'fndsa512' })).toMatchObject({ server: 6244, extraRoundTrip: false })
    expect(schemeById('slh128s')).toMatchObject({ pk: 32, sig: 7856 })
  })

  it('part 07: at z = 15 three late; archive late by 15, VPN margin 2, late by 3 at z = 10; web shop late below 3', () => {
    expect(lateAt(15).map((s) => s.id)).toEqual(['records', 'rootca', 'meters'])
    const at15 = Object.fromEntries(migrationPlan(15).map((s) => [s.id, s]))
    expect(at15.records.margin).toBe(-15)
    expect(at15.vpn.margin).toBe(2)
    expect(Object.fromEntries(migrationPlan(10).map((s) => [s.id, s.margin])).vpn).toBe(-3)
    expect(lateAt(10).map((s) => s.id)).toEqual(['records', 'rootca', 'meters', 'vpn', 'terminals'])
    expect(lateAt(30)).toEqual([])
    expect(mosca({ x: 1, y: 2, z: 2 }).late).toBe(true)
    expect(mosca({ x: 1, y: 2, z: 3 }).late).toBe(false)
  })
})
