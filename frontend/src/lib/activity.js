/**
 * Daily activity — the days the user opened the app.
 *
 * Only login days come from the server. The calendar's other layer, lessons
 * completed, is read from the progress rows that already carry `completed_at`;
 * duplicating them into an activity table would let the two disagree about the
 * same event.
 *
 * Like progress.js and unlike savedCode.js, nothing here rejects: a calendar
 * that fails to load is a missing decoration, not lost work, and it must never
 * take the dashboard down with it. Every failure warns.
 */

import axios from 'axios'
import { authHeaders } from './auth.js'

const PING_KEY = 'qlearn-last-ping'

function warn(what, err) {
  console.warn(`[activity] ${what} failed:`, err?.message || err)
}

/** Today as YYYY-MM-DD in UTC, matching how the server stores a day. */
export function todayUTC() {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Record that the user was here today.
 *
 * The server upsert is idempotent, so calling this twice is harmless — but the
 * localStorage guard means a user clicking around all day sends one request
 * instead of one per mount. The guard stores the UTC day, so it releases on
 * its own when the day rolls over and cannot wedge the ping permanently.
 */
export async function pingActivity() {
  const today = todayUTC()
  try {
    if (localStorage.getItem(PING_KEY) === today) return false
  } catch {
    // Storage unavailable (private browsing). Fall through and ping: a
    // duplicate request is cheaper than never recording the day at all.
  }

  try {
    await axios.post('/api/activity/ping', {}, { headers: await authHeaders() })
    try { localStorage.setItem(PING_KEY, today) } catch { /* not worth reporting */ }
    return true
  } catch (err) {
    warn('activity ping', err)
    return false
  }
}

/** The user's login days (YYYY-MM-DD strings) within the last `days` days. */
export async function getActivityDays(days = 365) {
  try {
    const res = await axios.get('/api/activity', {
      params: { days },
      headers: await authHeaders(),
    })
    return res.data.days || []
  } catch (err) {
    // null, not []: an empty list means "no days yet", and the dashboard
    // must not tell a reader with a long streak that they have none because
    // the request failed.
    warn('activity fetch', err)
    return null
  }
}

/**
 * Current and longest run of consecutive days, computed from the day list.
 *
 * A streak survives today being absent — the user may simply not have opened
 * the app yet — but breaks if yesterday is also missing. Counting from today
 * unconditionally would show a streak of 0 all morning and then jump.
 */
export function streaks(days) {
  const set = new Set(days)
  if (set.size === 0) return { current: 0, longest: 0 }

  const dayMs = 86_400_000
  const asDate = d => new Date(`${d}T00:00:00Z`).getTime()
  const key = ms => new Date(ms).toISOString().slice(0, 10)

  const todayMs = asDate(todayUTC())
  let cursor = set.has(key(todayMs)) ? todayMs : todayMs - dayMs
  let current = 0
  while (set.has(key(cursor))) {
    current += 1
    cursor -= dayMs
  }

  const sorted = [...set].sort()
  let longest = 0
  let run = 0
  let previous = null
  for (const day of sorted) {
    run = previous !== null && asDate(day) - asDate(previous) === dayMs ? run + 1 : 1
    longest = Math.max(longest, run)
    previous = day
  }

  return { current, longest }
}
