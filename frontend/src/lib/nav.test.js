import { describe, expect, it } from 'vitest'
import { PUBLIC_TABS, TABS, activeTab, tabsFor } from './nav.js'

describe('navigation tabs', () => {
  it('lets a signed-out visitor browse every section, plus the plans', () => {
    // The index pages are public; opening a lesson or a tool asks for sign-in.
    expect(tabsFor(null)).toBe(PUBLIC_TABS)
    expect(PUBLIC_TABS.map((t) => t.path)).toEqual([...TABS.map((t) => t.path), '/pricing'])
  })

  it('shows the course tabs once signed in', () => {
    expect(tabsFor({ id: 'u1' })).toBe(TABS)
  })

  it('marks Pricing active on its page and nothing on the home page', () => {
    expect(activeTab('/pricing', PUBLIC_TABS)?.label).toBe('Pricing')
    expect(activeTab('/', PUBLIC_TABS)).toBeNull()
    expect(activeTab('/login', PUBLIC_TABS)).toBeNull()
  })

  it('still places a lesson under Learn', () => {
    expect(activeTab('/lesson/qubits_states')?.label).toBe('Learn')
  })
})
