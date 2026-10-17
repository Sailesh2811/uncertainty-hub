// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest'
import { railKeyDown } from './labRail.js'

function rail(disabled = []) {
  const nav = document.createElement('nav')
  nav.setAttribute('role', 'tablist')
  const clicks = []
  for (const id of ['a', 'b', 'c', 'd']) {
    const b = document.createElement('button')
    b.setAttribute('role', 'tab')
    b.id = id
    b.disabled = disabled.includes(id)
    b.addEventListener('click', () => clicks.push(id))
    nav.appendChild(b)
  }
  document.body.replaceChildren(nav)
  return { nav, clicks }
}

const press = (nav, key) => {
  const e = { key, currentTarget: nav, preventDefault: vi.fn() }
  railKeyDown(e)
  return e
}

describe('railKeyDown', () => {
  it('moves to the next enabled tab, opens it and wraps', () => {
    const { nav, clicks } = rail(['c'])
    document.getElementById('b').focus()
    press(nav, 'ArrowRight')
    expect(document.activeElement.id).toBe('d')
    press(nav, 'ArrowRight')
    expect(document.activeElement.id).toBe('a')
    expect(clicks).toEqual(['d', 'a'])
  })

  it('goes back with ArrowLeft and jumps with Home and End', () => {
    const { nav } = rail()
    document.getElementById('a').focus()
    press(nav, 'ArrowLeft')
    expect(document.activeElement.id).toBe('d')
    press(nav, 'Home')
    expect(document.activeElement.id).toBe('a')
    press(nav, 'End')
    expect(document.activeElement.id).toBe('d')
  })

  it('leaves every other key alone', () => {
    const { nav, clicks } = rail()
    document.getElementById('a').focus()
    const e = press(nav, 'Tab')
    expect(e.preventDefault).not.toHaveBeenCalled()
    expect(clicks).toEqual([])
  })
})
