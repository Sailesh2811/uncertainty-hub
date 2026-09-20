/**
 * The badge catalogue — titles, icons and copy.
 *
 * The other half lives in backend/app/services/achievements.py, which holds the
 * *rules*: predicates over one row of the derived user_stats view. The split is
 * deliberate and documented on both sides — a rule is the security model and
 * has to run where the numbers are, a title is content and ships with the code
 * that renders it.
 *
 * Two consequences the backend states and this file has to honour:
 *
 *   * A key can outlive the badge naming it. `describeBadge` therefore returns
 *     null for an unknown key, and the caller renders nothing rather than an
 *     empty card.
 *   * Never rename a key. The key is what is stored, so a rename silently
 *     un-awards the badge for everyone holding it. Retire one by deleting the
 *     rule and leaving these rows alone.
 *
 * `hint` is written for the locked state: it says what to do, in the present
 * tense, not what the badge means once held.
 */

import {
  Award, BookOpen, Coins, Compass, Flame, GraduationCap, Hammer,
  Library, Medal, Notebook, Rocket, Sparkles, Telescope, Trophy, Wrench,
} from 'lucide-react'

/** Ordered as they are earned, which is the order they are shown in. */
export const BADGES = [
  // ── getting started ──
  { key: 'first-lesson',     icon: Sparkles,      title: 'First light',      hint: 'Complete one lesson.' },
  { key: 'first-project',    icon: Hammer,        title: 'First build',      hint: 'Finish one project.' },
  { key: 'first-note',       icon: Notebook,      title: 'First note',       hint: 'Write one research note.' },

  // ── depth ──
  { key: 'five-lessons',     icon: BookOpen,      title: 'Five down',        hint: 'Complete five lessons.' },
  { key: 'fifteen-lessons',  icon: Library,       title: 'Well read',        hint: 'Complete fifteen lessons.' },
  { key: 'every-lesson',     icon: GraduationCap, title: 'Whole syllabus',   hint: 'Complete every lesson in the course.' },
  { key: 'five-projects',    icon: Wrench,        title: 'Bench time',       hint: 'Finish five projects.' },
  { key: 'every-project',    icon: Trophy,        title: 'Whole workshop',   hint: 'Finish every project.' },

  // ── the research track ──
  { key: 'first-research',   icon: Telescope,     title: 'Frontier',         hint: 'Read one research lesson to the end.' },
  { key: 'research-track',   icon: Compass,       title: 'Full frontier',    hint: 'Read all six research lessons.' },

  // ── bought with contest credits (unlock_perk, 0012) ──
  { key: 'credits-contender', icon: Coins,         title: 'Contender',        hint: 'Place in a contest and spend the winnings.' },

  // ── habit ──
  { key: 'three-day-streak', icon: Flame,         title: 'Three days',       hint: 'Study three days in a row.' },
  { key: 'week-streak',      icon: Medal,         title: 'Seven days',       hint: 'Study seven days in a row.' },
  { key: 'month-streak',     icon: Award,         title: 'Thirty days',      hint: 'Study thirty days in a row.' },

  // ── the workbench ──
  { key: 'ten-notes',        icon: Rocket,        title: 'Ten notes',        hint: 'Write ten research notes.' },
]

const BY_KEY = new Map(BADGES.map((badge) => [badge.key, badge]))

/** The badge for a stored key, or null if this build does not know it. */
export function describeBadge(key) {
  return BY_KEY.get(key) ?? null
}

/**
 * The whole catalogue, each entry tagged with whether it is held and when.
 *
 * Rows whose key this build does not recognise are dropped rather than
 * rendered, which is the contract the backend asks for. The order is the
 * catalogue's, not the award order: a wall of badges that reshuffles itself
 * every time one is earned is unreadable.
 */
export function badgeWall(earnedRows = []) {
  const held = new Map(
    earnedRows.map((row) => [row.achievement_key, row.earned_at ?? null]),
  )
  return BADGES.map((badge) => ({
    ...badge,
    earned: held.has(badge.key),
    earnedAt: held.get(badge.key) ?? null,
  }))
}
