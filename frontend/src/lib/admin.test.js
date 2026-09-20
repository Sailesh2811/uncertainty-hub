import { describe, expect, it } from 'vitest'
import {
  count,
  groupByLevel,
  idToTitle,
  initialsOf,
  percent,
  rate,
  slugToTitle,
  stalledProjects,
  strugglingLessons,
  timeAgo,
} from './admin.js'

/**
 * The arithmetic the admin screens present as fact.
 *
 * The tests worth having here are the ones about *absence*. Every screen in
 * the portal turns a database count into a sentence an operator acts on, and
 * the way that goes wrong is not a rounding error — it is a missing
 * denominator rendered as a zero, so "nobody has attempted this lesson" and
 * "everybody failed this lesson" print identically.
 */

describe('rate', () => {
  it('is the fraction when there is something to divide', () => {
    expect(rate(3, 4)).toBe(0.75)
    expect(rate(0, 4)).toBe(0)
  })

  it('is null and never zero when the denominator is empty', () => {
    // The whole point. A lesson nobody attempted has zero passes, and so does
    // a lesson everybody failed; only the denominator tells them apart, and
    // collapsing both to 0 hands the operator the wrong story.
    expect(rate(0, 0)).toBeNull()
    expect(rate(5, 0)).toBeNull()
    expect(rate(undefined, 10)).toBeNull()
    expect(rate(3, null)).toBeNull()
  })

  it('clamps a nonsensical pair rather than reporting over 100%', () => {
    expect(rate(7, 4)).toBe(1)
    expect(rate(-2, 4)).toBe(0)
  })
})

describe('percent', () => {
  it('renders a fraction as a percentage', () => {
    expect(percent(0.756)).toBe('76%')
    expect(percent(0.756, 1)).toBe('75.6%')
    expect(percent(0)).toBe('0%')
  })

  it('renders a dash for nothing to divide', () => {
    expect(percent(null)).toBe('·')
    expect(percent(undefined)).toBe('·')
    expect(percent(Number.NaN)).toBe('·')
  })
})

describe('count', () => {
  it('separates thousands and keeps zero as a number', () => {
    expect(count(0)).toBe('0')
    expect(count(1234)).toBe('1,234')
  })

  it('renders a dash for a value that never arrived', () => {
    expect(count(null)).toBe('·')
    expect(count(undefined)).toBe('·')
  })
})

describe('groupByLevel', () => {
  const levels = ['beginner', 'intermediate', 'advance', 'research']

  it('keeps every declared level, including the empty ones', () => {
    // A track with no lessons must still get a bucket: an absent heading reads
    // as a track that does not exist rather than one that is empty.
    const groups = groupByLevel([{ lesson_id: 'a', level: 'beginner' }], levels)
    expect(groups.map(g => g.level)).toEqual(levels)
    expect(groups[0].lessons).toHaveLength(1)
    expect(groups[3].lessons).toHaveLength(0)
  })

  it('gives a lesson with an unknown level a bucket of its own at the end', () => {
    // Dropping it would hide exactly the lesson whose metadata is wrong.
    const groups = groupByLevel([{ lesson_id: 'x', level: 'made-up' }], levels)
    expect(groups.at(-1)).toEqual({ level: 'made-up', lessons: [{ lesson_id: 'x', level: 'made-up' }] })
  })

  it('survives a missing level field', () => {
    const groups = groupByLevel([{ lesson_id: 'x' }], levels)
    expect(groups.at(-1).level).toBe('unknown')
  })
})

describe('strugglingLessons', () => {
  const lessons = [
    { lesson_id: 'hard', quiz_attempts: 40, quiz_passes: 8 },    // 20%
    { lesson_id: 'medium', quiz_attempts: 20, quiz_passes: 12 }, // 60%
    { lesson_id: 'easy', quiz_attempts: 30, quiz_passes: 29 },   // 97%
    { lesson_id: 'noisy', quiz_attempts: 2, quiz_passes: 0 },    // 0%, 2 attempts
    { lesson_id: 'research', quiz_attempts: 0, quiz_passes: 0 },
  ]

  it('ranks the worst pass rate first', () => {
    expect(strugglingLessons(lessons).map(l => l.lesson_id)).toEqual(['hard', 'medium', 'easy'])
  })

  it('ignores a lesson with too few attempts to mean anything', () => {
    // Without the floor, one learner failing twice tops this list forever and
    // the panel stops being about the curriculum.
    expect(strugglingLessons(lessons).some(l => l.lesson_id === 'noisy')).toBe(false)
  })

  it('excludes a lesson with no quiz rather than ranking it at zero', () => {
    // The research track completes by reading; it has no pass rate to be bad.
    expect(strugglingLessons(lessons).some(l => l.lesson_id === 'research')).toBe(false)
  })

  it('honours the limit and a lowered floor', () => {
    expect(strugglingLessons(lessons, { limit: 1 })).toHaveLength(1)
    expect(strugglingLessons(lessons, { minAttempts: 1 }).map(l => l.lesson_id))
      .toEqual(['noisy', 'hard', 'medium', 'easy'])
  })

  it('is safe on nothing at all', () => {
    expect(strugglingLessons(undefined)).toEqual([])
  })
})

describe('stalledProjects', () => {
  it('lists only projects with a stalled learner, most first', () => {
    const projects = [
      { project_slug: 'a', stalled: 1 },
      { project_slug: 'b', stalled: 9 },
      { project_slug: 'c', stalled: 0 },
    ]
    expect(stalledProjects(projects).map(p => p.project_slug)).toEqual(['b', 'a'])
  })

  it('is safe on nothing at all', () => {
    expect(stalledProjects(null)).toEqual([])
  })
})

describe('slugToTitle and idToTitle', () => {
  it('reads a project slug as a title', () => {
    expect(slugToTitle('qaoa-maxcut-network-partitioning')).toBe('Qaoa maxcut network partitioning')
  })

  it('reads an underscored lesson id as a title', () => {
    // Lesson ids are file names and use underscores; project slugs are route
    // segments and use hyphens. Both reach these screens.
    expect(idToTitle('qubits_states')).toBe('Qubits states')
  })

  it('is empty for an empty id rather than throwing', () => {
    expect(slugToTitle('')).toBe('')
    expect(slugToTitle(null)).toBe('')
  })
})

describe('initialsOf', () => {
  it('takes one letter from each of the first two words', () => {
    expect(initialsOf('Ada Lovelace')).toBe('AL')
  })

  it('falls back to the email local part when there is no name', () => {
    expect(initialsOf('', 'ada.lovelace@example.com')).toBe('AL')
  })

  it('takes two letters from a single word', () => {
    expect(initialsOf('Ada')).toBe('AD')
  })

  it('never renders empty for an account with neither', () => {
    expect(initialsOf(null, null)).toBe('?')
  })
})

describe('timeAgo', () => {
  const now = Date.parse('2026-09-10T12:00:00Z')
  const ago = (ms) => timeAgo(new Date(now - ms).toISOString(), now)

  it('describes recent instants in the coarsest unit that fits', () => {
    expect(ago(30 * 1000)).toBe('just now')
    expect(ago(5 * 60 * 1000)).toBe('5m ago')
    expect(ago(3 * 3600 * 1000)).toBe('3h ago')
    expect(ago(4 * 86400 * 1000)).toBe('4d ago')
    expect(ago(75 * 86400 * 1000)).toBe('3mo ago')
    expect(ago(800 * 86400 * 1000)).toBe('2y ago')
  })

  it('renders a dash for a missing or unparseable timestamp', () => {
    // Every "last activity" column can be null: it means nobody has done the
    // thing yet, which must not print as 1970.
    expect(timeAgo(null)).toBe('·')
    expect(timeAgo('not a date')).toBe('·')
  })
})
