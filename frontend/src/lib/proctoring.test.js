/** @vitest-environment jsdom */
import { describe, expect, it, vi } from 'vitest'
import { createLeaveFilter, KIND_LABEL, watchLeaves } from './proctoring.js'

describe('createLeaveFilter', () => {
  it('counts one tab switch once, though blur and hidden both fire', () => {
    const allow = createLeaveFilter(1500)
    expect(allow('blur', 1000)).toBe(true)
    expect(allow('hidden', 1005)).toBe(false)
    expect(allow('fullscreen_exit', 1200)).toBe(false)
    expect(allow('hidden', 3000)).toBe(true)
  })

  it('always reports copy, paste and the menu, and nothing it does not know', () => {
    const allow = createLeaveFilter(1500)
    allow('blur', 0)
    expect(allow('paste', 1)).toBe(true)
    expect(allow('paste', 2)).toBe(true)
    expect(allow('copy', 3)).toBe(true)
    expect(allow('context_menu', 4)).toBe(true)
    expect(allow('looked-away', 5000)).toBe(false)
  })

  it('labels every kind the server accepts', () => {
    // Held equal to PROCTOR_KINDS in routes/contests.py and 0024's CHECK.
    expect(Object.keys(KIND_LABEL).sort()).toEqual(
      ['blur', 'context_menu', 'copy', 'fullscreen_exit', 'hidden', 'paste'],
    )
  })
})

describe('watchLeaves', () => {
  it('reports and blocks a paste, and stops when removed', () => {
    let t = 0
    const seen = []
    const stop = watchLeaves(kind => seen.push(kind), { now: () => (t += 2000) })

    const paste = new Event('paste', { cancelable: true, bubbles: true })
    document.body.dispatchEvent(paste)
    expect(paste.defaultPrevented).toBe(true)

    window.dispatchEvent(new Event('blur'))
    expect(seen).toEqual(['paste', 'blur'])

    stop()
    const after = new Event('paste', { cancelable: true, bubbles: true })
    document.body.dispatchEvent(after)
    expect(after.defaultPrevented).toBe(false)
    expect(seen).toHaveLength(2)
  })

  it('reports leaving fullscreen, not entering it', () => {
    const onEvent = vi.fn()
    const stop = watchLeaves(onEvent, { now: () => 0 })
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(onEvent).toHaveBeenCalledWith('fullscreen_exit')
    stop()
  })
})
