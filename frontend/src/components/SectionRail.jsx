import { useEffect, useState } from 'react'

/**
 * SectionRail — a column of short horizontal rules parked in the left gutter,
 * one per section of a long page.
 *
 * Reading position is a progress bar, not a pointer: every bar the reader has
 * already passed stays lit, the section they are in is the brightest, and
 * scrolling back up unlights them again. The rail is also a jump list — a bar
 * is a real button that scrolls its section into view.
 *
 * Sections are addressed by DOM id so the page owning them stays a plain list
 * of <section id="…"> elements with no ref plumbing.
 *
 * @param {{ items: { id: string, label: string }[], scrollRoot?: Element }} props
 */
export default function SectionRail({ items, scrollRoot }) {
  const [active, setActive] = useState(0)

  useEffect(() => {
    // The active section is the last one whose top has crossed the reading
    // line (a little above the middle of the viewport). Measuring positions on
    // scroll rather than using IntersectionObserver keeps the rule identical
    // in both directions, so the rail unlights on the way up at exactly the
    // boundary where it lit on the way down.
    const root = scrollRoot || document.querySelector('.app-shell-content-scroll')
    const target = root || window

    let frame = 0
    const read = () => {
      const line = window.innerHeight * 0.4
      let next = 0
      items.forEach((item, i) => {
        const el = document.getElementById(item.id)
        if (el && el.getBoundingClientRect().top <= line) next = i
      })
      setActive(next)
    }
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => { frame = 0; read() })
    }

    read()
    target.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      target.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [items, scrollRoot])

  return (
    <nav className="section-rail" aria-label="Page sections">
      {items.map((item, i) => (
        <button
          key={item.id}
          type="button"
          className={`section-rail-bar${i <= active ? ' is-passed' : ''}${i === active ? ' is-active' : ''}`}
          aria-current={i === active ? 'location' : undefined}
          onClick={() => {
            const target = document.getElementById(item.id)
            if (!target) return
            const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
            target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
            // Move focus with the view, so the next Tab continues from the
            // section the reader jumped to rather than from the rail.
            if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
            target.focus({ preventScroll: true })
          }}
        >
          <span className="section-rail-rule" aria-hidden="true" />
          <span className="section-rail-label">{item.label}</span>
        </button>
      ))}
    </nav>
  )
}
