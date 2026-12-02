import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { COURSES, SECTIONS, INSTITUTION_COURSES, coursesIn } from '../lib/courses.js'
import './contentsDrawer.css'

/**
 * The curriculum as a jump menu, reached from a three-line button. It is the
 * same control the Learn page carries, made standalone so a lesson (or any
 * route) can summon it without pulling in a whole page's stylesheet.
 *
 * A section title scrolls the Learn grid to that semester when it is on the
 * page, and otherwise goes to Learn. A course opens its dialog through the
 * `?course=` link the Learn page already reads. The drawer closes on a pick,
 * on Escape or on the scrim.
 *
 * `currentId`, when given, marks the lesson the reader is on so the menu shows
 * where they are in the course.
 */
const courseTag = (course) => (course.code === 'Elective' ? course.short : course.code)

export default function CurriculumContents({ currentId }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const close = () => setOpen(false)

  const scrollTo = (key) => {
    const el = document.getElementById(`sec-${key}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    else navigate('/learn')
    close()
  }

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [open])

  // Which course holds the lesson being read, so its row can be highlighted.
  const currentCourse = currentId
    ? COURSES.find((c) => c.lessons.includes(currentId))?.key
    : null

  return (
    <>
      <button
        type="button"
        className="cd-toggle"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Open the contents"
      >
        <Menu size={18} aria-hidden="true" />
        <span>Contents</span>
      </button>

      {open && createPortal(
        <div
          className="cd-scrim"
          onMouseDown={(e) => e.target === e.currentTarget && close()}
        >
          <aside className="cd-drawer" role="dialog" aria-modal="true" aria-label="Course contents">
            <div className="cd-head">
              <span className="cd-cap">Contents</span>
              <button type="button" className="cd-close" onClick={close} aria-label="Close contents">
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <nav className="cd-nav">
              {SECTIONS.map((section) => {
                const courses = coursesIn(section.key)
                const institution = INSTITUTION_COURSES.filter((c) => c.semester === section.key)
                if (!courses.length && !institution.length) return null
                return (
                  <div key={section.key} className="cd-group">
                    <button type="button" className="cd-section" onClick={() => scrollTo(section.key)}>
                      {section.title}
                    </button>
                    <ul className="cd-list">
                      {courses.map((c) => (
                        <li key={c.key}>
                          <Link
                            className={`cd-item${c.key === currentCourse ? ' is-current' : ''}`}
                            to={`/learn?course=${c.key}`}
                            onClick={close}
                          >
                            <span className="cd-code">{courseTag(c)}</span>
                            <span className="cd-name">{c.short || c.title}</span>
                          </Link>
                        </li>
                      ))}
                      {institution.map((c) => (
                        <li key={c.code}>
                          <Link
                            className="cd-item is-institution"
                            to="/learn"
                            onClick={close}
                          >
                            <span className="cd-code">{c.code}</span>
                            <span className="cd-name">{c.title}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </nav>
          </aside>
        </div>,
        document.body,
      )}
    </>
  )
}
