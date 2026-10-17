import { describe, expect, it, vi } from 'vitest'

vi.mock('../../lib/billing.js', () => ({ getCatalogue: vi.fn(), getMyBilling: vi.fn() }))

const { describeAllowance } = await import('./useRunAllowance.js')

const METER = { tool: 'code-run', free_per_day: 10, free_per_day_pro: 25, cost: 1 }

describe('describeAllowance', () => {
  it('counts the free runs left today', () => {
    const a = describeAllowance(METER, { pro: false, balance: 0, usage: { 'code-run': 3 } })
    expect(a.text).toBe('7 of 10 free runs left today')
    expect(a.freeLeft).toBe(7)
  })

  it('uses the Pro allowance for a Pro reader', () => {
    expect(describeAllowance(METER, { pro: true, usage: {} }).text).toBe('25 of 25 free runs left today')
  })

  it('says Pro is not counted when the meter has no Pro limit', () => {
    const a = describeAllowance({ ...METER, free_per_day_pro: null }, { pro: true, usage: { 'code-run': 99 } })
    expect(a.text).toMatch(/not counted/)
  })

  it('names the credit price once the free runs are gone, and the shortfall', () => {
    expect(describeAllowance(METER, { pro: false, balance: 40, usage: { 'code-run': 10 } }).text)
      .toBe('Free runs used today. Each run costs 1 credit (balance 40).')
    const broke = describeAllowance({ ...METER, cost: 2 }, { pro: false, balance: 1, usage: { 'code-run': 12 } })
    expect(broke.text).toBe('Free runs used today. A run costs 2 credits and you have 1.')
    expect(broke.tone).toBe('danger')
  })

  it('returns nothing without data', () => {
    expect(describeAllowance(null, {})).toBeNull()
    expect(describeAllowance(METER, null)).toBeNull()
  })
})
