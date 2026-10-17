// Keyboard support for a lab's module rail (`.qrng-rail`, role="tablist").
//
// The rails follow the ARIA tabs pattern: one tab stop (the selected tab has
// tabIndex 0, the rest -1), and the arrow keys, Home and End move between the
// enabled tabs and open the one they land on. Every lab and studio draws its
// own rail, so this is a plain handler they attach to the tablist rather than
// a component that would own their markup.

const KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'])

export function railKeyDown(e) {
  if (!KEYS.has(e.key)) return
  const tabs = [...e.currentTarget.querySelectorAll('[role="tab"]')]
    .filter((t) => !t.disabled && t.getAttribute('aria-disabled') !== 'true')
  if (!tabs.length) return
  const at = tabs.indexOf(document.activeElement)
  let next
  if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = tabs.length - 1
  else {
    const step = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1
    next = ((at < 0 ? 0 : at) + step + tabs.length) % tabs.length
  }
  e.preventDefault()
  tabs[next].focus()
  tabs[next].click()
}
