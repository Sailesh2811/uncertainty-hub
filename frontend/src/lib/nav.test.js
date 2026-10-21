import { describe, expect, it } from 'vitest'
import { PUBLIC_TABS, TABS, activeTab, tabsFor } from './nav.js'

describe('navigation tabs', () => {
  it('shows a signed-out visitor only pages they can open', () => {
    // Every course tab is behind RequireAuth, so offering them signed out
    // was five detours to /login.
    expect(tabsFor(null)).toBe(PUBLIC_TABS)
    expect(PUBLIC_TABS.map((t) => t.path)).toEqual(['/', '/pricing'])
  })

  it('shows the course tabs once signed in', () => {
    expect(tabsFor({ id: 'u1' })).toBe(TABS)
  })

  it('marks the overview active only on the home page', () => {
    expect(activeTab('/', PUBLIC_TABS)?.label).toBe('Overview')
    expect(activeTab('/pricing', PUBLIC_TABS)?.label).toBe('Pricing')
    expect(activeTab('/login', PUBLIC_TABS)).toBeNull()
  })

  it('still places a lesson under Learn', () => {
    expect(activeTab('/lesson/qubits_states')?.label).toBe('Learn')
  })
})
