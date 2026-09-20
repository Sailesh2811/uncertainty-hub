import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { BADGES, badgeWall, describeBadge } from './badges.js'
import { rankFromXp, RANKS } from './engagement.js'

const here = dirname(fileURLToPath(import.meta.url))
const rulesFile = join(
  here, '..', '..', '..', 'backend', 'app', 'services', 'achievements.py',
)

/**
 * The badge catalogue is split across the stack on purpose: the rules are
 * Python predicates over the stats view, the copy is here. A split like that
 * drifts silently — a rule added server-side awards a key nothing renders — so
 * the keys are checked against the file that owns them.
 */
function backendKeys() {
  const src = readFileSync(rulesFile, 'utf-8')
  const body = src.slice(src.indexOf('RULES = {'), src.indexOf('\ndef evaluate_achievements'))
  const rules = [...body.matchAll(/^\s*"([a-z0-9_-]+)":\s*lambda/gm)].map((m) => m[1])
  // Keys the database awards directly (unlock_perk, 0012) are listed beside the rules.
  const unlocked = [...(src.match(/UNLOCKED_KEYS = \(([^)]*)\)/)?.[1] || '').matchAll(/"([a-z0-9_-]+)"/g)].map((m) => m[1])
  return [...rules, ...unlocked]
}

describe('badge catalogue', () => {
  it('names every rule the backend can award', () => {
    const keys = backendKeys()
    expect(keys.length).toBeGreaterThan(0)
    for (const key of keys) {
      expect(describeBadge(key), `no badge copy for rule "${key}"`).not.toBeNull()
    }
  })

  it('has no badge for a rule that no longer exists', () => {
    const keys = new Set(backendKeys())
    for (const badge of BADGES) {
      expect(keys.has(badge.key), `badge "${badge.key}" has no backend rule`).toBe(true)
    }
  })

  it('renders nothing for a key this build does not know', () => {
    // The backend states this consequence explicitly: a stored key can outlive
    // the badge naming it, and an unknown one must not become an empty card.
    expect(describeBadge('retired-badge-from-2019')).toBeNull()
    const wall = badgeWall([{ achievement_key: 'retired-badge-from-2019' }])
    expect(wall.some((b) => b.key === 'retired-badge-from-2019')).toBe(false)
  })

  it('keeps catalogue order regardless of award order', () => {
    const wall = badgeWall([
      { achievement_key: 'week-streak', earned_at: '2026-01-02' },
      { achievement_key: 'first-lesson', earned_at: '2026-01-01' },
    ])
    expect(wall.map((b) => b.key)).toEqual(BADGES.map((b) => b.key))
    expect(wall.filter((b) => b.earned).map((b) => b.key))
      .toEqual(['first-lesson', 'week-streak'])
  })
})

describe('rankFromXp', () => {
  it('starts everyone on the first rank', () => {
    expect(rankFromXp(0).name).toBe(RANKS[0].name)
    expect(rankFromXp(0).level).toBe(1)
  })

  it('treats missing or nonsense XP as zero rather than throwing', () => {
    for (const value of [undefined, null, NaN, -50, 'lots']) {
      expect(rankFromXp(value).xp).toBe(0)
    }
  })

  it('promotes exactly on the threshold', () => {
    const second = RANKS[1]
    expect(rankFromXp(second.at - 1).level).toBe(1)
    expect(rankFromXp(second.at).level).toBe(2)
  })

  it('measures progress through the current rank, not toward the top', () => {
    const midpoint = RANKS[0].at + (RANKS[1].at - RANKS[0].at) / 2
    expect(rankFromXp(midpoint).pct).toBe(50)
  })

  it('reports a full bar and no next rank at the top', () => {
    const top = rankFromXp(RANKS[RANKS.length - 1].at + 10_000)
    expect(top.next).toBeNull()
    expect(top.pct).toBe(100)
    expect(top.toNext).toBe(0)
  })
})
