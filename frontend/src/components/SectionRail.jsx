import { useEffect, useRef, useState } from 'react'

function jumpTo(id) {
  const target = document.getElementById(id)
  if (!target) return
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  // Move focus with the view, so the next Tab continues from the
  // section the reader jumped to rather than from the rail.
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: true })
}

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
 * The rail needs a gutter, so it only shows from 1280px. With `outline`, a
 * page also gets the same list as a collapsed "On this page" disclosure where
 * it renders the rail, shown only below that width, so a reader on a laptop
 * or a phone keeps the jump list. Chapters pass it; the overview does not,
 * since its sections are a short scroll, not a document.
 *
 * @param {{ items: { id: string, label: string }[], scrollRoot?: Element, outline?: boolean }} props
 */
export default function SectionRail({ items, scrollRoot, outline = false }) {
  const outlineRef = useRef(null)
  const [active, setActive] = useState(0)
  // Callers build `items` inline, so the array is new on every render of the
  // page that owns it. The listener only needs the ids, so it is keyed on
  // them and subscribes once per set of sections rather than once per render.
  const itemsKey = items.map((item) => item.id).join('|')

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
      itemsKey.split('|').forEach((id, i) => {
        const el = document.getElementById(id)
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
  }, [itemsKey, scrollRoot])

  // Two entries (the page opening and one part) is not a list worth a rail:
  // it offers to jump to the top of what is already on screen.
  if (items.length < 3) return null

  return (
    <>
    {outline && (
      <details className="section-outline" ref={outlineRef}>
        <summary className="section-outline-summary">On this page</summary>
        <nav aria-label="On this page">
          <ol className="section-outline-list">
            {items.map((item, i) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`section-outline-item${i === active ? ' is-active' : ''}`}
                  aria-current={i === active ? 'location' : undefined}
                  onClick={() => {
                    if (outlineRef.current) outlineRef.current.open = false
                    jumpTo(item.id)
                  }}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </details>
    )}
    <nav className="section-rail" aria-label="Page sections">
      {items.map((item, i) => (
        <button
          key={item.id}
          type="button"
          className={`section-rail-bar${i <= active ? ' is-passed' : ''}${i === active ? ' is-active' : ''}`}
          aria-current={i === active ? 'location' : undefined}
          onClick={() => jumpTo(item.id)}
        >
          <span className="section-rail-rule" aria-hidden="true" />
          <span className="section-rail-label">{item.label}</span>
        </button>
      ))}
    </nav>
    </>
  )
}
