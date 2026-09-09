import { describe, it, expect } from 'vitest'
import { TRACKS } from './lessons.js'
import { isLessonFree } from './access.js'
import { curriculumProgress, reachableLessons } from './curriculum.js'

const ALL = TRACKS.flatMap((t) => t.lessons.map((l) => l.id))
const FREE = ALL.filter(isLessonFree)

describe('reachableLessons', () => {
  it('is the whole roster, in curriculum order, when signed in', () => {
    expect(reachableLessons({ signedIn: true }).map((l) => l.id)).toEqual(ALL)
  })

  it('is only the free head of each track when signed out', () => {
    expect(reachableLessons({ signedIn: false }).map((l) => l.id)).toEqual(FREE)
  })

  it('tags every lesson with the track it belongs to', () => {
    for (const lesson of reachableLessons({ signedIn: true })) {
      expect(lesson.track.lessons).toContainEqual(
        expect.objectContaining({ id: lesson.id })
      )
    }
  })
})

describe('curriculumProgress', () => {
  it('starts on the first lesson of the first track', () => {
    const p = curriculumProgress(new Set(), { signedIn: true })
    expect(p.done).toBe(0)
    expect(p.next.id).toBe(ALL[0])
    expect(p.total).toBe(ALL.length)
    expect(p.lockedAhead).toBe(0)
  })

  it('resumes on the first unread lesson, not the one after the last read', () => {
    // Skipping ahead is allowed, so "read 1 and 3" resumes on 2 rather than 4.
    const p = curriculumProgress(new Set([ALL[0], ALL[2]]), { signedIn: true })
    expect(p.done).toBe(2)
    expect(p.next.id).toBe(ALL[1])
  })

  it('crosses into the next track once one is finished', () => {
    const first = TRACKS[0].lessons.map((l) => l.id)
    const p = curriculumProgress(new Set(first), { signedIn: true })
    expect(p.next.id).toBe(TRACKS[1].lessons[0].id)
    expect(p.next.track.key).toBe(TRACKS[1].key)
  })

  it('has no next lesson once everything is read', () => {
    const p = curriculumProgress(new Set(ALL), { signedIn: true })
    expect(p.next).toBe(null)
    expect(p.done).toBe(p.total)
    expect(p.lockedAhead).toBe(0)
  })

  it('counts only what a signed-out reader can open', () => {
    const p = curriculumProgress(new Set(), { signedIn: false })
    expect(p.reachable).toBe(FREE.length)
    expect(p.total).toBe(ALL.length)
    expect(p.lockedAhead).toBe(ALL.length - FREE.length)
  })

  it('stops at the paywall rather than naming a locked lesson', () => {
    // A signed-out reader who has read the whole free tier is finished with
    // what they can reach; the honest next step is signing in, not the lesson
    // behind the padlock.
    const p = curriculumProgress(new Set(FREE), { signedIn: false })
    expect(p.next).toBe(null)
    expect(p.done).toBe(FREE.length)
    expect(p.lockedAhead).toBeGreaterThan(0)
  })

  it('ignores completions for lessons the reader cannot reach', () => {
    const locked = ALL.find((id) => !isLessonFree(id))
    const p = curriculumProgress(new Set([locked]), { signedIn: false })
    expect(p.done).toBe(0)
    expect(p.next.id).toBe(FREE[0])
  })
})
