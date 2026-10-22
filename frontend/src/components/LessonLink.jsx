import { Link } from 'react-router-dom'
import { LESSON_TITLES } from '../lib/lessons.js'

/**
 * A link to another lesson, named by the lesson's title from the roster.
 *
 * Chapters used to refer to each other by number ("Chapter 9 built this"),
 * and the numbers matched nothing: not the course order, not the cover, not
 * the lesson bar. A name cannot point at the wrong lesson, and a link lets the
 * reader go back and look. Children override the text when the sentence needs
 * a different phrasing ("the teleportation lesson").
 */
export default function LessonLink({ id, children }) {
  const title = LESSON_TITLES[id]
  if (!title) {
    if (import.meta.env?.DEV) console.warn(`[LessonLink] unknown lesson id "${id}"`)
    return children ?? null
  }
  return (
    <Link to={`/lesson/${id}`} className="lesson-link">
      {children ?? title}
    </Link>
  )
}
