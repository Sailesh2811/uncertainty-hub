import { useMemo } from 'react'
import { chapterPagesFor, partIdsOnPage, RESEARCH_CHAPTER_IDS } from './chapterPages.js'
import { courseFor } from '../../lib/courses.js'
import { findLessonContext } from '../../lib/lessons.js'
import { LEVELS } from '../../lib/learningPath.js'
import { READING_MINUTES } from '../../lib/lessonMeta.js'

/**
 * Which page of a chapter is on screen, and what that means for the parts,
 * the rail and the exit panel. Every chapter used to carry its own copy of
 * these thirty lines, which is how the copies drifted.
 *
 *   current      the page object from chapterPages.js
 *   show(id)     whether a part is on this page
 *   isFirstPage  the cover is shown
 *   isLastPage   the practice page: the exit panel, the lab and the check
 *   rail         this page's section list for <SectionRail>, memoised
 *
 * The rail lists this page's parts, plus the lab and the check where they
 * actually are. A rail offering to jump to a section that is pages away and
 * scrolling nowhere is worse than a shorter rail.
 */
export function useChapterPage(lessonId, page = 0) {
  return useMemo(() => {
    const pages = chapterPagesFor(lessonId)
    const index = Math.min(Math.max(page, 0), pages.length - 1)
    const current = pages[index]
    const onPage = partIdsOnPage(current)
    const isFirstPage = index === 0
    const isLastPage = index === pages.length - 1
    const finale = RESEARCH_CHAPTER_IDS.has(lessonId)
      ? [{ id: 'simulation', label: 'Lab' }, { id: 'open-questions', label: 'Open questions' }]
      : [{ id: 'simulation', label: 'Lab' }, { id: 'quiz', label: 'Check' }]
    const rail = [
      { id: isFirstPage ? 'chapter-open' : 'chapter-page-open', label: isFirstPage ? 'Open' : 'Start' },
      ...current.parts,
      ...(isLastPage ? [{ id: 'chapter-exit', label: 'Summary' }, ...finale] : []),
    ]
    return {
      pages,
      index,
      current,
      show: (id) => onPage.has(id),
      isFirstPage,
      isLastPage,
      rail,
    }
  }, [lessonId, page])
}

const NUMBER_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

/**
 * Where a lesson sits, said the same way everywhere it is said: the course it
 * is in, its place in that course, and its difficulty level. Covers used to
 * hand-write "Advanced · Chapter 1", which four chapters claimed at once and
 * which matched neither the course order nor the lesson bar.
 */
export function lessonPlace(lessonId) {
  const course = courseFor(lessonId)
  const level = LEVELS[findLessonContext(lessonId)?.track.key]?.part
  return [
    course ? (course.code === 'Elective' ? course.short : course.code) : null,
    course ? `Lesson ${course.lessons.indexOf(lessonId) + 1} of ${course.lessons.length}` : null,
    level ? `Level ${level}` : null,
  ].filter(Boolean).join(' · ')
}

/** "Five short pages, about 35 minutes, then practice", from the page list and lessonMeta.js. */
export function readingRow(lessonId) {
  const pages = chapterPagesFor(lessonId)
  if (!pages) return null
  const n = pages.filter((p) => !p.practice).length
  const minutes = READING_MINUTES[lessonId]
  const count = NUMBER_WORDS[n] ?? String(n)
  return `${count} short ${n === 1 ? 'page' : 'pages'}${minutes ? `, about ${minutes} minutes` : ''}, then a practice page with the lab`
}
