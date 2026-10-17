import { describe, expect, it } from 'vitest'
import {
  clockAnnouncement, clockTone, formatClock, formatDuration, isAnswered, parseEmailList,
  participantState, resultsOut, secondsLeft, slugify, toWire,
} from './contests.js'

describe('toWire', () => {
  it('sends a code answer as its program only, never the browser\'s verdict', () => {
    const wire = toWire({ q1: { code: 'print(1)', hasRun: true, correct: true, stdout: '1' } })
    expect(wire).toEqual({ q1: { code: 'print(1)' } })
  })

  it('passes mcq and circuit answers through untouched', () => {
    const circuit = { numQubits: 1, gates: [{ type: 'H' }], inits: ['|0>'] }
    expect(toWire({ a: 'b', c: circuit })).toEqual({ a: 'b', c: circuit })
  })
})

describe('isAnswered', () => {
  const code = { type: 'code', starterCode: 'x = 1\n' }

  it('counts a code answer once it differs from the starter, without needing a run', () => {
    expect(isAnswered(code, { code: 'x = 1\n' })).toBe(false)
    expect(isAnswered(code, { code: 'x = 1\nprint(x)' })).toBe(true)
  })

  it('needs at least one gate for a circuit and a string for an mcq', () => {
    expect(isAnswered({ type: 'circuit' }, { gates: [] })).toBe(false)
    expect(isAnswered({ type: 'circuit' }, { gates: [{}] })).toBe(true)
    expect(isAnswered({ type: 'mcq' }, 'a')).toBe(true)
    expect(isAnswered({ type: 'mcq' }, undefined)).toBe(false)
  })
})

describe('the clock', () => {
  it('counts down from the server\'s figure on a monotonic clock', () => {
    const anchor = { seconds: 600, at: 1000 }
    expect(secondsLeft(anchor, 1000)).toBe(600)
    expect(secondsLeft(anchor, 1000 + 90_500)).toBe(509)
    expect(secondsLeft(anchor, 1000 + 999_000)).toBe(0)
  })

  it('formats with hours only when there are any', () => {
    expect(formatClock(125)).toBe('02:05')
    expect(formatClock(3725)).toBe('1:02:05')
    expect(formatClock(-4)).toBe('00:00')
  })

  it('goes amber at five minutes and red at one, whatever the paper length', () => {
    expect(clockTone(301)).toBe('calm')
    expect(clockTone(300)).toBe('warning')
    expect(clockTone(60)).toBe('critical')
  })
})

describe('participantState', () => {
  const now = Date.parse('2026-05-01T12:00:00Z')

  it('reads the attempt before the contest', () => {
    expect(participantState({ phase: 'closed', session: { status: 'submitted' } }, now)).toBe('submitted')
    expect(participantState({
      phase: 'open', session: { status: 'active', expires_at: '2026-05-01T12:10:00Z' },
    }, now)).toBe('running')
  })

  it('tells an expired attempt from a missed contest', () => {
    expect(participantState({
      phase: 'open', session: { status: 'active', expires_at: '2026-05-01T11:59:00Z' },
    }, now)).toBe('expired')
    expect(participantState({ phase: 'closed', session: { status: 'none' } }, now)).toBe('missed')
  })

  it('is open or upcoming before an attempt exists', () => {
    expect(participantState({ phase: 'open', session: { status: 'none' } }, now)).toBe('open')
    expect(participantState({ phase: 'scheduled', session: { status: 'none' } }, now)).toBe('upcoming')
  })
})

describe('parseEmailList', () => {
  it('splits whatever an admin pastes, and de-duplicates case-insensitively', () => {
    const pasted = 'Ada@Example.com, bob@example.com;\ncarol@example.com  ada@example.com\n<dan@example.com>'
    expect(parseEmailList(pasted)).toEqual([
      'ada@example.com', 'bob@example.com', 'carol@example.com', 'dan@example.com',
    ])
  })

  it('drops fragments with no @ rather than inventing an address', () => {
    expect(parseEmailList('Ada Lovelace ada@example.com')).toEqual(['ada@example.com'])
  })
})

describe('formatting', () => {
  it('slugifies a title into the shape the database accepts', () => {
    expect(slugify('  Spring Quantum Cup — Round 1! ')).toBe('spring-quantum-cup-round-1')
  })

  it('formats a duration for the results table', () => {
    expect(formatDuration(null)).toBe('·')
    expect(formatDuration(42)).toBe('42s')
    expect(formatDuration(754)).toBe('12m 34s')
    expect(formatDuration(3725)).toBe('1h 02m')
  })
})

describe('resultsOut', () => {
  const now = Date.parse('2026-09-20T12:00:00Z')
  it('is true once an admin releases, whatever the visibility', () => {
    expect(resultsOut({ visibility: 'invite', results_released_at: '2026-09-20T11:00:00Z' }, now)).toBe(true)
  })
  it('opens a public contest on its own when the window closes, and not before', () => {
    expect(resultsOut({ visibility: 'public', ends_at: '2026-09-20T11:59:00Z' }, now)).toBe(true)
    expect(resultsOut({ visibility: 'public', ends_at: '2026-09-20T12:01:00Z' }, now)).toBe(false)
  })
  it('never opens an invite contest by the clock alone', () => {
    expect(resultsOut({ visibility: 'invite', ends_at: '2026-09-20T11:00:00Z' }, now)).toBe(false)
  })
})

describe('clockAnnouncement', () => {
  it('speaks only when a threshold is crossed', () => {
    expect(clockAnnouncement(601, 600)).toBe('10 minutes left.')
    expect(clockAnnouncement(600, 599)).toBeNull()
    expect(clockAnnouncement(301, 300)).toBe('5 minutes left.')
    expect(clockAnnouncement(61, 60)).toBe('1 minute left.')
    expect(clockAnnouncement(31, 30)).toBe('30 seconds left.')
    expect(clockAnnouncement(500, 499)).toBeNull()
  })

  it('names the nearest threshold when a jump crosses several', () => {
    expect(clockAnnouncement(700, 45)).toBe('1 minute left.')
  })

  it('says nothing when time goes up or is unknown', () => {
    expect(clockAnnouncement(30, 60)).toBeNull()
    expect(clockAnnouncement(undefined, 30)).toBeNull()
  })
})
