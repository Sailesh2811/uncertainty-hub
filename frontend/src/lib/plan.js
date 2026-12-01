// The account's plan, read off its profile (migration 0020).
//
// profiles.plan is 'free' or 'pro' and is a mirror of the subscriptions
// table, written only by the database's sync trigger. A Pro plan carries
// plan_until, the end of the paid period, and there is no timer that flips
// the row back to 'free' when that passes, so the lapse rule is applied on
// read here, exactly as public.effective_plan() applies it in SQL.
//
// This is for display: what the dashboard and the admin portal print. What a
// reader may open is still /api/entitlements, where the server decides.

/**
 * 'pro' | 'free' for a loaded profile, or null when there is no profile to
 * read (still loading, or the read failed), so a caller can draw nothing
 * rather than a wrong plan.
 */
export function effectivePlan(profile, now = Date.now()) {
  if (!profile || typeof profile !== 'object') return null
  if (profile.plan !== 'pro') return 'free'
  if (!profile.plan_until) return 'pro'
  const until = new Date(profile.plan_until).getTime()
  if (Number.isNaN(until)) return 'free'
  return until > now ? 'pro' : 'free'
}

/** The date a Pro plan runs to, as "12 December 2026", or null when it has no end. */
export function planUntilLabel(profile, locale = undefined) {
  if (effectivePlan(profile) !== 'pro' || !profile.plan_until) return null
  const d = new Date(profile.plan_until)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })
}
