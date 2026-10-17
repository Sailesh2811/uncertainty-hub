import { useCompleted } from './useCompleted.js'
import { getLastRead } from './lastRead.js'
import { curriculumProgress } from './curriculum.js'
import { courseFor } from './courses.js'
import { findLessonContext } from './lessons.js'
import { opensLesson, useEntitlements } from './entitlements.js'
import { chapterPagesFor, chapterPagePath } from '../components/chapters/chapterPages.js'

/**
 * What the reader's next step is: start, resume, or build.
 *
 *   { kind: 'loading' }                     signed in, server not answered yet
 *   { kind: 'start',  lesson }              nothing read and nothing completed
 *   { kind: 'resume', lesson, page, ... }   a returning reader
 *   { kind: 'locked', lesson, course }      everything the plan opens is done,
 *                                           and the next lesson needs an unlock
 *   { kind: 'done' }                        every lesson complete
 *
 * "Returning" means either a completed lesson or a chapter page opened on this
 * device (lib/lastRead.js), so a signed-out visitor who read two pages last
 * week is also offered their place back. The page resumed is the last one
 * open if that lesson is still unfinished; otherwise the next lesson in
 * course order, from the top, which is the rule /learn and the dashboard use.
 *
 * The paywall (lib/entitlements.js) goes into that rule the way Learn.jsx and
 * Dashboard.jsx pass it: a lesson the plan does not open is skipped, so
 * "Resume" never points at an unlock card, and a last-read page in a lesson
 * the reader can no longer open (Pro lapsed) is not offered either. While the
 * plan is loading, or its read failed, nothing counts as locked: the lesson
 * route is the one that refuses, and a lock that vanishes a moment later on
 * a Pro account is the worse flash. When every open lesson is done and some
 * are locked, the answer is 'locked': the next lesson, named as an unlock.
 */
export function useResume(user) {
  const userId = user?.id
  const completed = useCompleted(userId)
  const { ent } = useEntitlements(user ?? null)
  if (!completed) return { kind: 'loading' }

  const canOpen = user ? (lessonId) => opensLesson(ent, lessonId) !== false : undefined
  const progress = curriculumProgress(completed, { signedIn: Boolean(userId), canOpen })
  const last = getLastRead()
  const lastOpen = last
    && !completed.has(last.lessonId)
    && findLessonContext(last.lessonId)
    && (!canOpen || canOpen(last.lessonId))
  const id = lastOpen ? last.lessonId : progress.next?.id
  if (!id) {
    if (canOpen && progress.lockedAhead > 0) {
      const ahead = curriculumProgress(completed, { signedIn: true }).next
      const aheadCtx = ahead && findLessonContext(ahead.id)
      if (aheadCtx) {
        return {
          kind: 'locked',
          lesson: { id: ahead.id, label: aheadCtx.lesson.label, path: `/lesson/${ahead.id}${aheadCtx.track.suffix || ''}` },
          course: courseFor(ahead.id),
        }
      }
    }
    return { kind: 'done' }
  }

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
  // Every completion counts here, open or not: a reader whose Pro lapsed has
  // started the course, even if none of their finished lessons is open now.
  if (!lastOpen && completed.size === 0) return { kind: 'start', lesson }

  return {
    kind: 'resume',
    lesson,
    page: page ? { number: pageIndex + 1, of: pages.length, title: page.title } : null,
    course: course
      ? { title: course.title, number: course.lessons.indexOf(id) + 1, of: course.lessons.length }
      : null,
  }
}
