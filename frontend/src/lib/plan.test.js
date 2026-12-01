import { describe, it, expect } from 'vitest'
import { effectivePlan, planUntilLabel } from './plan.js'

const NOW = Date.parse('2026-11-01T12:00:00Z')

describe('effectivePlan', () => {
  it('is null with no profile to read, so nothing is drawn', () => {
    expect(effectivePlan(null)).toBeNull()
    expect(effectivePlan(undefined)).toBeNull()
  })

  it('reads a free profile as free, whatever plan_until says', () => {
    expect(effectivePlan({ plan: 'free', plan_until: null }, NOW)).toBe('free')
    expect(effectivePlan({ plan: 'free', plan_until: '2027-01-01T00:00:00Z' }, NOW)).toBe('free')
  })

  it('reads pro while the paid period is running', () => {
    expect(effectivePlan({ plan: 'pro', plan_until: '2026-11-30T00:00:00Z' }, NOW)).toBe('pro')
    expect(effectivePlan({ plan: 'pro', plan_until: null }, NOW)).toBe('pro')
  })

  it('reads a lapsed pro plan as free, the rule public.effective_plan() applies', () => {
    expect(effectivePlan({ plan: 'pro', plan_until: '2026-10-01T00:00:00Z' }, NOW)).toBe('free')
    expect(effectivePlan({ plan: 'pro', plan_until: 'not a date' }, NOW)).toBe('free')
  })

  it('treats an older profile row with no plan column as free', () => {
    expect(effectivePlan({ full_name: 'Ada' }, NOW)).toBe('free')
  })
})

describe('planUntilLabel', () => {
  it('names the end of a running Pro period and nothing otherwise', () => {
    expect(planUntilLabel({ plan: 'pro', plan_until: '2026-12-12T12:00:00Z' }, 'en-GB')).toBe('12 December 2026')
    expect(planUntilLabel({ plan: 'pro', plan_until: null })).toBeNull()
    expect(planUntilLabel({ plan: 'free', plan_until: null })).toBeNull()
  })
})
