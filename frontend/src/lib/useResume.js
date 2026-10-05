import { useCompleted } from './useCompleted.js'
import { getLastRead } from './lastRead.js'
import { curriculumProgress } from './curriculum.js'
import { courseFor } from './courses.js'
import { findLessonContext } from './lessons.js'
import { chapterPagesFor, chapterPagePath } from '../components/chapters/chapterPages.js'

/**
 * What the reader's next step is: start, resume, or build.
 *
 *   { kind: 'loading' }                     signed in, server not answered yet
 *   { kind: 'start',  lesson }              nothing read and nothing completed
 *   { kind: 'resume', lesson, page, ... }   a returning reader
 *   { kind: 'done' }                        every lesson complete
 *
 * "Returning" means either a completed lesson or a chapter page opened on this
 * device (lib/lastRead.js), so a signed-out visitor who read two pages last
 * week is also offered their place back. The page resumed is the last one
 * open if that lesson is still unfinished; otherwise the next lesson in
 * course order, from the top, which is the rule /learn and the dashboard use.
 */
export function useResume(userId) {
  const completed = useCompleted(userId)
  if (!completed) return { kind: 'loading' }

  const progress = curriculumProgress(completed, { signedIn: Boolean(userId) })
  const last = getLastRead()
  const lastOpen = last && !completed.has(last.lessonId) && findLessonContext(last.lessonId)
  const id = lastOpen ? last.lessonId : progress.next?.id
  if (!id) return { kind: 'done' }

  const ctx = findLessonContext(id)
  const pages = chapterPagesFor(id)
  const pageIndex = lastOpen && pages ? Math.min(last.pageIndex, pages.length - 1) : 0
  const page = pages?.[pageIndex] ?? null
  const course = courseFor(id)
  const lesson = {
    id,
    label: ctx.lesson.label,
    path: page && pageIndex > 0 ? chapterPagePath(id, page) : `/lesson/${id}${ctx.track.suffix || ''}`,
  }

  if (!lastOpen && progress.done === 0) return { kind: 'start', lesson }

  return {
    kind: 'resume',
    lesson,
    page: page ? { number: pageIndex + 1, of: pages.length, title: page.title } : null,
    course: course
      ? { title: course.title, number: course.lessons.indexOf(id) + 1, of: course.lessons.length }
      : null,
  }
}
