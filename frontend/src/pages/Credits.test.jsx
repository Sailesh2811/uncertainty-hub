/**
 * @vitest-environment jsdom
 */
import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, cleanup, act, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const state = {
  credits: {
    balance: 120,
    perks: [
      { key: 'daily-ten', cost: 300, owned: false },
      { key: 'badge-contender', cost: 50, owned: true },
    ],
    ledger: [
      { created_at: '2026-11-05T10:00:00Z', reason: 'review_reward', ref_id: 'review-20261105', amount: 18 },
      { created_at: '2026-11-04T10:00:00Z', reason: 'contest_payout', ref_id: 'weekly-2026-44', amount: 100 },
      { created_at: '2026-11-03T10:00:00Z', reason: 'unlock', ref_id: 'badge-contender', amount: -50 },
    ],
  },
}

vi.mock('../lib/credits.js', async (orig) => ({
  ...(await orig()),
  getCredits: vi.fn(async () => state.credits),
  unlockPerk: vi.fn(),
}))
vi.mock('../lib/entitlements.js', () => ({
  getEntitlements: vi.fn(async () => ({ paywall: false, prices: {} })),
}))
vi.mock('../lib/contests.js', () => ({ fetchMyContests: vi.fn(async () => ({ contests: [] })) }))
vi.mock('../lib/reviewDialog.js', () => ({ openReview: vi.fn() }))
vi.mock('../lib/seo.js', () => ({ PROJECT_SEO: {} }))

const { default: Credits } = await import('./Credits.jsx')

async function draw() {
  const view = render(<MemoryRouter><Credits /></MemoryRouter>)
  await act(async () => {})
  return view
}

describe('Credits', () => {
  beforeEach(() => cleanup())

  it('bills the balance and totals the history', async () => {
    const { container } = await draw()
    expect(container.querySelector('.cr-wallet-num').textContent).toMatch(/^120credits$/)
    const stats = [...container.querySelectorAll('.cr-wallet-stats dd')].map((d) => d.textContent)
    expect(stats).toEqual(['+118', '−50'])
  })

  it('shows progress toward a perk it cannot afford, and Yours on one it owns', async () => {
    const { container, getByRole } = await draw()
    const bar = getByRole('progressbar', { name: /Daily Ten/ })
    expect(bar.getAttribute('aria-valuenow')).toBe('120')
    expect(container.textContent).toMatch(/180 more needed/)
    expect(container.querySelector('.cr-card.is-owned').textContent).toMatch(/Yours/)
  })

  it('filters the history to what was earned or spent', async () => {
    const { container, getByRole } = await draw()
    const rows = () => container.querySelectorAll('.cr-history-row').length
    expect(rows()).toBe(3)
    fireEvent.click(getByRole('button', { name: 'Earned' }))
    expect(rows()).toBe(2)
    fireEvent.click(getByRole('button', { name: 'Spent' }))
    expect(rows()).toBe(1)
    fireEvent.click(getByRole('button', { name: 'All' }))
    expect(rows()).toBe(3)
  })
})
