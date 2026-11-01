import { describe, expect, it } from 'vitest'
import { QPATH_CHAPTERS, QPATH_UNITS, QPATH_TRACKS, chapterById, nextChapter, chapterLabel, trackOf } from './qpathChapters'
import { COURSES } from './courses'
import {
  applyGate,
  applyH,
  applyX,
  applyZ,
  bitPatterns,
  gateLabel,
  measure,
  normalize,
  probOne,
  probZero,
  rotate,
  runProgram,
  sameArrow,
  sample,
} from './qpathQubit'
import { STEPS } from '../components/qpath/chapters/WhatIsAQubit'

describe('Q-Path chapter 1 maths', () => {
  it('folds every angle onto one representative in (-90, 90]', () => {
    expect(normalize(0)).toBe(0)
    expect(normalize(90)).toBe(90)
    expect(normalize(-90)).toBe(90)
    expect(normalize(105)).toBe(-75)
    expect(normalize(180)).toBe(0)
    expect(normalize(-135)).toBe(45)
  })

  it('gives chances that are the squared shadows and add to one', () => {
    expect(probZero(0)).toBeCloseTo(1)
    expect(probZero(90)).toBeCloseTo(0)
    expect(probZero(45)).toBeCloseTo(0.5)
    expect(probOne(60)).toBeCloseTo(0.75) // the step 7 goal
    for (const phi of [-80, -33, 0, 17, 61, 90]) expect(probZero(phi) + probOne(phi)).toBeCloseTo(1)
  })

  it('makes H the reflection the chapter claims', () => {
    expect(applyH(0)).toBeCloseTo(45)
    expect(applyH(90)).toBeCloseTo(-45)
    expect(applyH(45)).toBeCloseTo(0) // arrow A always gives 0
    expect(applyH(-45)).toBeCloseTo(90) // arrow B, and the puzzle's answer
    for (const phi of [-70, -10, 30, 80]) expect(applyH(applyH(phi))).toBeCloseTo(phi)
  })

  it('agrees with the matrix H on real states, up to a global sign', () => {
    const rad = Math.PI / 180
    for (const phi of [-60, -20, 10, 50, 85]) {
      const a = Math.cos(phi * rad)
      const b = Math.sin(phi * rad)
      const out = [(a + b) / Math.SQRT2, (a - b) / Math.SQRT2]
      const h = applyH(phi) * rad
      const overlap = Math.abs(out[0] * Math.cos(h) + out[1] * Math.sin(h))
      expect(overlap).toBeCloseTo(1)
    }
  })

  it('moves the arrow onto the answer it measured', () => {
    expect(measure(60, () => 0.1)).toEqual({ outcome: 0, after: 0 })
    expect(measure(60, () => 0.9)).toEqual({ outcome: 1, after: 90 })
    expect(measure(0, () => 0.999).outcome).toBe(0)
  })

  it('counts every shot', () => {
    const { zeros, ones } = sample(45, 100)
    expect(zeros + ones).toBe(100)
  })

  it('lists every pattern of n switches', () => {
    expect(bitPatterns(3)).toEqual(['000', '001', '010', '011', '100', '101', '110', '111'])
  })
})

describe('Q-Path chapter 2 maths', () => {
  const rad = Math.PI / 180
  // The overlap of the half-circle arrow at `phi` with a real state vector,
  // ignoring a global sign.
  const overlap = (phi, v) => Math.abs(v[0] * Math.cos(phi * rad) + v[1] * Math.sin(phi * rad))

  it('makes X the bit flip and the mirror at 45, agreeing with the matrix', () => {
    expect(applyX(0)).toBe(90)
    expect(applyX(90)).toBe(0)
    expect(applyX(45)).toBe(45) // the arrow X leaves alone, step 2
    for (const phi of [-60, -20, 10, 50, 85]) {
      const v = [Math.sin(phi * rad), Math.cos(phi * rad)] // X swaps the amplitudes
      expect(overlap(applyX(phi), v)).toBeCloseTo(1)
      expect(applyX(applyX(phi))).toBeCloseTo(phi)
    }
    expect(probOne(applyX(Math.acos(Math.sqrt(0.2)) / rad))).toBeCloseTo(0.2) // step 3
  })

  it('makes Z the sign flip that moves no odds and fixes both poles', () => {
    expect(applyZ(0)).toBe(0)
    expect(applyZ(90)).toBe(90) // minus |1> is |1>
    expect(applyZ(45)).toBe(-45) // arrow A becomes arrow B
    for (const phi of [-60, -20, 10, 50, 85]) {
      const v = [Math.cos(phi * rad), -Math.sin(phi * rad)]
      expect(overlap(applyZ(phi), v)).toBeCloseTo(1)
      expect(probZero(applyZ(phi))).toBeCloseTo(probZero(phi))
      expect(applyZ(applyZ(phi))).toBeCloseTo(phi)
    }
  })

  it('makes a turn the RY rotation, undone by the opposite turn', () => {
    expect(rotate(0, 60)).toBe(60)
    expect(probOne(rotate(0, 60))).toBeCloseTo(0.75)
    expect(rotate(80, 30)).toBe(-70) // over the top is the same arrow
    for (const phi of [-60, 10, 50]) for (const theta of [-35, 20, 90]) {
      const v = [Math.cos((phi + theta) * rad), Math.sin((phi + theta) * rad)]
      expect(overlap(rotate(phi, theta), v)).toBeCloseTo(1)
      expect(sameArrow(rotate(rotate(phi, theta), -theta), phi)).toBe(true)
    }
  })

  it('runs the programs the chapter asks for', () => {
    const X = { kind: 'X' }
    const Z = { kind: 'Z' }
    const H = { kind: 'H' }
    expect(runProgram(0, [H, Z]).at(-1)).toBe(-45) // step 8, route one
    expect(runProgram(0, [X, H]).at(-1)).toBe(-45) // step 8, route two
    expect(runProgram(0, [H, X]).at(-1)).toBe(45) // step 9: order matters
    expect(runProgram(90, [H, Z]).at(-1)).toBe(45) // step 12
    expect(runProgram(90, [X, H]).at(-1)).toBe(45)
    expect(runProgram(0, [H, Z, H])).toEqual([0, 45, -45, 90]) // step 13: H Z H is X
    expect(runProgram(0, [{ kind: 'RY', theta: 30 }, { kind: 'RY', theta: 30 }]).at(-1)).toBe(60)
    expect(() => applyGate(0, { kind: 'Y' })).toThrow()
  })

  it('labels chips and compares arrows across the seam', () => {
    expect(gateLabel({ kind: 'H' })).toBe('H')
    expect(gateLabel({ kind: 'RY', theta: 30 })).toBe('Turn +30°')
    expect(gateLabel({ kind: 'RY', theta: -15 })).toBe('Turn -15°')
    expect(sameArrow(90, -90)).toBe(true)
    expect(sameArrow(89.8, 90)).toBe(true)
    expect(sameArrow(44, 45)).toBe(false)
    expect(sameArrow(44, 45, 2)).toBe(true)
  })
})

describe('Q-Path roster', () => {
  it('numbers chapters from 1 with unique ids and opens chapter 1', () => {
    expect(QPATH_CHAPTERS.map((c) => c.number)).toEqual(QPATH_CHAPTERS.map((_, i) => i + 1))
    expect(new Set(QPATH_CHAPTERS.map((c) => c.id)).size).toBe(QPATH_CHAPTERS.length)
    expect(chapterById('what-is-a-qubit')?.status).toBe('open')
    expect(chapterById('gates-turn-the-arrow')?.status).toBe('open')
    // Units 1 and 2 are written; the rest of the spine is still to come.
    for (const c of QPATH_CHAPTERS) expect(c.status).toBe(c.unit === 'one-qubit' || c.unit === 'whole-arrow' ? 'open' : 'soon')
  })

  it('files every spine chapter under a unit, in unit order, and every unit has chapters', () => {
    const unitIds = QPATH_UNITS.map((u) => u.id)
    expect(QPATH_UNITS.map((u) => u.number)).toEqual(QPATH_UNITS.map((_, i) => i + 1))
    const seen = QPATH_CHAPTERS.map((c) => unitIds.indexOf(c.unit))
    expect(seen.every((i) => i >= 0)).toBe(true)
    expect(seen).toEqual([...seen].sort((x, y) => x - y))
    expect(new Set(seen).size).toBe(QPATH_UNITS.length)
  })

  it('keeps one id namespace across the spine and the tracks, and numbers each track from 1', () => {
    const ids = [...QPATH_CHAPTERS, ...QPATH_TRACKS.flatMap((t) => t.chapters)].map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(QPATH_TRACKS.map((t) => t.id)).size).toBe(QPATH_TRACKS.length)
    for (const t of QPATH_TRACKS) {
      expect(t.chapters.length).toBeGreaterThanOrEqual(3)
      expect(t.chapters.map((c) => c.number)).toEqual(t.chapters.map((_, i) => i + 1))
      expect(COURSES.some((c) => c.key === t.leadsTo)).toBe(true)
    }
  })

  it('gives every chapter a title, a blurb, minutes and a status', () => {
    for (const c of [...QPATH_CHAPTERS, ...QPATH_TRACKS.flatMap((t) => t.chapters)]) {
      expect(c.title).toBeTruthy()
      expect(c.blurb).toBeTruthy()
      expect(c.minutes).toBeGreaterThan(0)
      expect(['open', 'soon']).toContain(c.status)
    }
  })

  it('steps to the next chapter inside the spine or inside the track', () => {
    expect(nextChapter(chapterById('what-is-a-qubit'))?.id).toBe('gates-turn-the-arrow')
    expect(nextChapter(QPATH_CHAPTERS.at(-1))).toBeNull()
    const track = QPATH_TRACKS[0]
    expect(nextChapter(track.chapters[0])).toBe(track.chapters[1])
    expect(nextChapter(track.chapters.at(-1))).toBeNull()
    expect(trackOf(chapterById('what-is-a-qubit'))).toBeNull()
    expect(trackOf(track.chapters[0])).toBe(track)
    expect(chapterLabel(chapterById('what-is-a-qubit'))).toBe('Chapter 1')
    expect(chapterLabel(track.chapters[1])).toBe(`${track.title}, chapter 2`)
  })

  it('gives every chapter 1 step an id, a title and something to do', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
  })
})
