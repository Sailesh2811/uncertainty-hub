import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { chapterPagePath } from './chapterPages.js'
import { courseFor } from '../../lib/courses.js'
import { LESSON_TITLES } from '../../lib/lessons.js'

/**
 * The lesson bar at the top of a paginated chapter: where you are, at three
 * scales, in one strip that stays in view.
 *
 *   course    which course this lesson belongs to, and a way back to it
 *   lesson    this lesson's name and place in that course ("Lesson 1 of 5"),
 *             because on page three nothing else still in view names it
 *   page      the chapter's pages as a jump list, ending on the practice page
 *             (lab and check), and a line that fills as you read this page
 *
 * One word per scale, used the same way everywhere: a course holds lessons,
 * a lesson holds pages. Pages already read are not marked: nothing here is
 * tracked, and a mark claiming "done" for a page someone skimmed would be a
 * progress indicator that lies. Completion is the knowledge check, on the
 * practice page, and that chip is labelled at every width so a reader knows
 * from page one that the check is coming. The reading line is only a scroll
 * position over the chapter itself, and is drawn as one: the lab and the
 * check below the reading are not part of it.
 */
export default function ChapterPageNav({ lessonId, pages, index }) {
  const fillRef = useRef(null)

  useEffect(() => {
    const scroller = document.querySelector('.app-shell-content-scroll')
    const fill = fillRef.current
    if (!scroller || !fill) return undefined
    let frame = 0
    const draw = () => {
      frame = 0
      const article = scroller.querySelector('article.chapter')
      let f = 0
      if (article) {
        const top = article.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
        const span = article.offsetHeight - scroller.clientHeight
        f = span > 0 ? (scroller.scrollTop - top) / span : 1
      } else {
        const max = scroller.scrollHeight - scroller.clientHeight
        f = max > 0 ? scroller.scrollTop / max : 0
      }
      fill.style.transform = `scaleX(${Math.min(1, Math.max(0, f))})`
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(draw) }
    draw()
    scroller.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      scroller.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [lessonId, index])

  if (!pages || pages.length < 2) return null

  const course = courseFor(lessonId)
  const lessonNo = course ? course.lessons.indexOf(lessonId) + 1 : null
  const title = LESSON_TITLES[lessonId]

  return (
    <nav className="lesson-bar" aria-label="Where you are">
      <div className="lesson-bar-row">
        <p className="lesson-bar-where">
          {course && (
            <>
              <Link to={`/learn?course=${course.key}`} className="lesson-bar-course">
                {course.title}
              </Link>
              <span className="lesson-bar-sep" aria-hidden="true">/</span>
              <span className="lesson-bar-lesson-no">Lesson {lessonNo} of {course.lessons.length}</span>
              <span className="lesson-bar-sep" aria-hidden="true">/</span>
            </>
          )}
          {title && <span className="lesson-bar-title">{title}</span>}
        </p>
        <ol className="lesson-bar-pages" aria-label={`Page ${index + 1} of ${pages.length}`}>
          {pages.map((page, i) => (
            <li key={page.slug} className={page.practice ? 'is-practice' : undefined}>
              <Link
                to={chapterPagePath(lessonId, page)}
                className={`lesson-bar-page${i === index ? ' is-current' : ''}${page.practice ? ' is-practice' : ''}`}
                aria-current={i === index ? 'page' : undefined}
                title={page.title}
              >
                {!page.practice && <span className="lesson-bar-page-num">{i + 1}</span>}
                <span className="lesson-bar-page-label">{page.label}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
      <div className="lesson-bar-track" aria-hidden="true">
        <div className="lesson-bar-fill" ref={fillRef} />
      </div>
    </nav>
  )
}
