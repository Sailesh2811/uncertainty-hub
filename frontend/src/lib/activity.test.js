/**
 * @vitest-environment jsdom
 *
 * Daily activity and streaks.
 *
 * The streak is the one number on the dashboard a user will notice being
 * wrong, and every way of getting it wrong is a boundary: the day rolling over
 * in UTC while it is still yesterday locally, a gap of exactly one day, a run
 * that ends today versus one that ended yesterday. Those are what this covers.
 */

import axios from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('axios', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))
vi.mock('./auth.js', () => ({
  authHeaders: vi.fn(async () => ({ Authorization: 'Bearer test-token' })),
}))

const { getActivityDays, pingActivity, streaks, todayUTC } = await import('./activity.js')

/** Freeze the clock so "today" is not a moving target. */
const NOW = new Date('2026-08-19T12:00:00Z')

/** `n` days before the frozen today, as YYYY-MM-DD. */
function daysAgo(n) {
  return new Date(NOW.getTime() - n * 86_400_000).toISOString().slice(0, 10)
}

let warnSpy

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
  vi.clearAllMocks()
  localStorage.clear()
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  warnSpy.mockRestore()
})

describe('todayUTC', () => {
  it('is a UTC calendar day, matching how the server stores one', () => {
    expect(todayUTC()).toBe('2026-08-19')
  })

  it('does not shift with the local timezone', () => {
    // 23:30 UTC is already tomorrow in UTC+13. Using local time here would put
    // the visit on the wrong calendar square for half the world.
    vi.setSystemTime(new Date('2026-08-19T23:30:00Z'))
    expect(todayUTC()).toBe('2026-08-19')
  })
})

describe('pingActivity', () => {
  it('records the day and remembers that it did', async () => {
    axios.post.mockResolvedValue({ data: { status: 'ok' } })

    await expect(pingActivity()).resolves.toBe(true)
    expect(axios.post).toHaveBeenCalledWith(
      '/api/activity/ping', {}, { headers: { Authorization: 'Bearer test-token' } },
    )
  })

  it('does not ping twice in one day', async () => {
    axios.post.mockResolvedValue({ data: { status: 'ok' } })

    await pingActivity()
    await expect(pingActivity()).resolves.toBe(false)
    expect(axios.post).toHaveBeenCalledTimes(1)
  })

  it('pings again once the UTC day rolls over', async () => {
    axios.post.mockResolvedValue({ data: { status: 'ok' } })
    await pingActivity()

    vi.setSystemTime(new Date('2026-08-20T00:05:00Z'))
    await expect(pingActivity()).resolves.toBe(true)
    expect(axios.post).toHaveBeenCalledTimes(2)
  })

  it('does not remember the day when the request failed', async () => {
    // Otherwise one failed ping would suppress every retry until midnight and
    // the day would be lost.
    axios.post.mockRejectedValueOnce(new Error('Network Error'))
    await expect(pingActivity()).resolves.toBe(false)
    expect(warnSpy).toHaveBeenCalled()

    axios.post.mockResolvedValue({ data: { status: 'ok' } })
    await expect(pingActivity()).resolves.toBe(true)
  })

  it('still pings when localStorage is unavailable', async () => {
    // Private browsing throws on read. A duplicate request is cheaper than
    // never recording the day at all.
    const getItem = vi.spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => { throw new Error('SecurityError') })
    axios.post.mockResolvedValue({ data: { status: 'ok' } })

    await expect(pingActivity()).resolves.toBe(true)
    getItem.mockRestore()
  })
})

describe('getActivityDays', () => {
  it('requests a bounded window and returns the days', async () => {
    axios.get.mockResolvedValue({ data: { days: ['2026-08-19', '2026-08-18'] } })

    await expect(getActivityDays(30)).resolves.toEqual(['2026-08-19', '2026-08-18'])
    expect(axios.get).toHaveBeenCalledWith('/api/activity', {
      params: { days: 30 },
      headers: { Authorization: 'Bearer test-token' },
    })
  })

  it('returns null on failure, so a failed read never passes for no activity', async () => {
    axios.get.mockRejectedValue(new Error('Network Error'))

    await expect(getActivityDays()).resolves.toBeNull()
    expect(warnSpy).toHaveBeenCalled()
  })
})

describe('streaks', () => {
  it('is zero for no activity', () => {
    expect(streaks([])).toEqual({ current: 0, longest: 0 })
  })

  it('counts a run ending today', () => {
    expect(streaks([daysAgo(0), daysAgo(1), daysAgo(2)]).current).toBe(3)
  })

  it('keeps the streak alive before the user has opened the app today', () => {
    // The contract that matters most: counting strictly from today would show
    // 0 all morning and then jump, which reads as a lost streak.
    expect(streaks([daysAgo(1), daysAgo(2), daysAgo(3)]).current).toBe(3)
  })

  it('breaks the streak once yesterday is missing too', () => {
    expect(streaks([daysAgo(2), daysAgo(3)]).current).toBe(0)
  })

  it('does not jump a one-day gap', () => {
    expect(streaks([daysAgo(0), daysAgo(1), daysAgo(3), daysAgo(4)]).current).toBe(2)
  })

  it('reports the longest run anywhere in the history', () => {
    const days = [daysAgo(0), daysAgo(10), daysAgo(11), daysAgo(12), daysAgo(13)]
    expect(streaks(days)).toEqual({ current: 1, longest: 4 })
  })

  it('is not confused by duplicates or unsorted input', () => {
    const days = [daysAgo(2), daysAgo(0), daysAgo(1), daysAgo(0), daysAgo(2)]
    expect(streaks(days)).toEqual({ current: 3, longest: 3 })
  })

  it('counts a single day as a streak of one', () => {
    expect(streaks([daysAgo(0)])).toEqual({ current: 1, longest: 1 })
  })

  it('crosses a month boundary', () => {
    // 1 Sept back through 30, 29 Aug — string comparison alone would not
    // recognise these as consecutive.
    vi.setSystemTime(new Date('2026-09-01T09:00:00Z'))
    expect(streaks(['2026-09-01', '2026-08-31', '2026-08-30']).current).toBe(3)
  })

  it('crosses a leap day', () => {
    vi.setSystemTime(new Date('2028-03-01T09:00:00Z'))
    expect(streaks(['2028-03-01', '2028-02-29', '2028-02-28']).current).toBe(3)
  })
})
