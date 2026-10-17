/**
 * Derived stats, badges and project progress — the three surfaces over
 * supabase/migrations/0006_engagement.sql that had tables, routes and tests but
 * no client until the dashboard needed them.
 *
 * Error policy is progress.js's, not savedCode.js's, and deliberately so: every
 * number here is *derived* from work the database already recorded elsewhere.
 * A failed read loses nothing — the lesson is still completed, the badge is
 * still held — so a panel that cannot load must degrade to "not shown" rather
 * than take the dashboard down with it. Every fallback warns, because a silent
 * one is indistinguishable from working.
 *
 * Nothing here takes a user argument. The API resolves the caller from the
 * bearer token and keys every row by auth uid; passing an id would be
 * decorative at best and a second, disagreeing identity at worst.
 */

import axios from 'axios'
import { authHeaders } from './auth.js'

function warn(what, err) {
  console.warn(`[engagement] ${what} failed:`, err?.message || err)
}

/**
 * One row of public.user_stats, or null.
 *
 * Null means "could not be read", which the caller must render as absence.
 * The API answers `{ stats: null }` for an account whose signup trigger did not
 * fire, and that case is the same instruction: show nothing rather than a
 * confident zero.
 */
export async function getStats() {
  try {
    const res = await axios.get('/api/stats', { headers: await authHeaders() })
    return res.data?.stats ?? null
  } catch (err) {
    warn('loading stats', err)
    return null
  }
}

/**
 * The badge keys this user holds, newest first, or null when they could not
 * be read. Null, not [], because an empty list would draw "0 earned" for an
 * account that holds badges.
 */
export async function getAchievements() {
  try {
    const res = await axios.get('/api/achievements', { headers: await authHeaders() })
    return res.data?.achievements || []
  } catch (err) {
    warn('loading achievements', err)
    return null
  }
}

/**
 * Ask the server to award anything newly earned.
 *
 * Takes no argument on purpose — the client does not name a badge, it asks the
 * server to look, and the server derives every rule from the stats view. See
 * the note on /achievements/sync. Idempotent, so calling it on every dashboard
 * open is the whole scheduling strategy.
 *
 * Returns the keys awarded *by this call*, which is what lets the page say
 * "new" without keeping a record of what it showed last time.
 */
export async function syncAchievements() {
  try {
    const res = await axios.post('/api/achievements/sync', {}, { headers: await authHeaders() })
    return res.data?.awarded || []
  } catch (err) {
    warn('syncing achievements', err)
    return []
  }
}

/**
 * Every project the user has opened, newest first, or null when the list
 * could not be read. No editor buffers. For callers that state a count (the
 * dashboard), where "0 done" over a failed read would be a false fact.
 */
export async function loadProjectProgress() {
  try {
    const res = await axios.get('/api/projects/progress', { headers: await authHeaders() })
    return res.data?.projects || []
  } catch (err) {
    warn('loading project progress', err)
    return null
  }
}

/**
 * The same list, with a failure read as empty. For callers that only decorate
 * (the project cards draw no state without a row), where absence is honest.
 */
export async function getProjectProgress() {
  return (await loadProjectProgress()) ?? []
}

/* ── Rank ──────────────────────────────────────────────────────────────────
   XP is computed by the database and only by the database (see the formula in
   0006_engagement.sql). What a given XP total is *called* is presentation, so
   it lives here with the rest of the content — the same split the badge
   catalogue uses, and for the same reason: a copy change should not touch the
   server.

   Thresholds are spaced so the first two ranks land inside a first sitting and
   the last needs most of the curriculum. The whole course is worth roughly
   9,350 XP (26 lessons, 24 projects, 14 badges), so the top rank sits below
   that: a rank nobody reaches is a rank that says nothing. */

export const RANKS = [
  { at: 0,    name: 'Observer'   },
  { at: 300,  name: 'Apprentice' },
  { at: 800,  name: 'Operator'   },
  { at: 1600, name: 'Engineer'   },
  { at: 3000, name: 'Architect'  },
  { at: 5000, name: 'Researcher' },
  { at: 8000, name: 'Fellow'     },
]

/**
 * Where an XP total sits on the ladder.
 *
 * `pct` is progress *through the current rank*, not toward the top, because
 * that is the only bar that moves visibly for a reader in the middle of the
 * course. At the top rank there is nothing left to fill, so it reports 100 and
 * a null `next` — the caller says "highest rank" rather than drawing a bar
 * that can never complete.
 */
export function rankFromXp(xp) {
  const points = Number.isFinite(xp) && xp > 0 ? Math.floor(xp) : 0

  let index = 0
  for (let i = 0; i < RANKS.length; i += 1) {
    if (points >= RANKS[i].at) index = i
  }

  const rank = RANKS[index]
  const next = RANKS[index + 1] ?? null

  return {
    index,
    level: index + 1,
    name: rank.name,
    xp: points,
    floor: rank.at,
    next,
    toNext: next ? next.at - points : 0,
    pct: next
      ? Math.round(((points - rank.at) / (next.at - rank.at)) * 100)
      : 100,
  }
}
