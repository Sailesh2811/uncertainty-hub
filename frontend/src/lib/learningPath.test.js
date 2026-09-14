import { describe, it, expect } from 'vitest'
import { TRACKS, LESSON_TITLES } from './lessons.js'
import { LEVELS, LESSON_BLURBS } from './learningPath.js'

describe('learning path copy', () => {
  it('describes every level in the roster, in order', () => {
    expect(Object.keys(LEVELS).sort()).toEqual(TRACKS.map((t) => t.key).sort())
    TRACKS.forEach((t, i) => expect(LEVELS[t.key].part).toBe(i + 1))
  })

  it('has one line for every lesson and none for a lesson that does not exist', () => {
    expect(Object.keys(LESSON_BLURBS).sort()).toEqual(Object.keys(LESSON_TITLES).sort())
  })

  it('keeps the content voice: no em dash, and lines short enough for one row', () => {
    const copy = [
      ...Object.values(LEVELS).flatMap((l) => [l.name, l.title, l.intro, l.needs, l.after]),
      ...Object.values(LESSON_BLURBS),
    ]
    for (const text of copy) {
      expect(text).not.toMatch(/—/)
      expect(text.trim().length).toBeGreaterThan(0)
    }
    for (const blurb of Object.values(LESSON_BLURBS)) expect(blurb.length).toBeLessThanOrEqual(100)
  })
})
