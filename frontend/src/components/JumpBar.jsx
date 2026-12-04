import { useEffect, useState } from 'react'
import './JumpBar.css'

/**
 * The contents of a long index page as one row: a pill per section on
 * the left, the page's search box (children) on the right. It replaced the
 * left contents rails on Learn and Projects (2026-12-04), which repeated
 * every card on the page as a second list.
 *
 * A pill scrolls to its section; the one in view is inverted, the app's mark
 * for "active". `onBeforeJump` lets the page undo a filter first, so the
 * target is on the page when the scroll happens.
 *
 * items: [{ id, label, count? }], where id is the section element's id. Keep
 * the array stable (a module constant or a memo). `watchKey` changes when the
 * page remounts its sections (a search clearing), so they are observed again.
 */
export default function JumpBar({ label, items, onBeforeJump, watchKey, children }) {
  const [active, setActive] = useState(null)

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined
    const seen = new Map()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting)
        // The first section, in page order, crossing the band under the bar.
        const hit = items.find((item) => seen.get(item.id))
        if (hit) setActive(hit.id)
      },
      { rootMargin: '-15% 0px -70% 0px' },
    )
    for (const item of items) {
      const el = document.getElementById(item.id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [items, watchKey])

  function jump(id) {
    onBeforeJump?.()
    setActive(id)
    requestAnimationFrame(() => {
      const el = document.getElementById(id)
      if (!el?.scrollIntoView) return
      const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      el.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' })
    })
  }

  return (
    <div className="jumpbar">
      <nav className="jumpbar-nav" aria-label={label}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`jumpbar-pill${active === item.id ? ' is-active' : ''}`}
            aria-current={active === item.id ? 'true' : undefined}
            onClick={() => jump(item.id)}
          >
            {item.label}
            {item.count != null && <span className="jumpbar-count">{item.count}</span>}
          </button>
        ))}
      </nav>
      {children && <div className="jumpbar-tools">{children}</div>}
    </div>
  )
}
