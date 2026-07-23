import { PRODUCT_NAME } from './branding.js'
import { LESSON_TITLES, findLessonContext } from './lessons.js'

// Derive the page header (eyebrow / title / next-link) from the current path.
// Lives in lib/ rather than Header.jsx so the component file only exports a
// component (keeps React Fast Refresh working) and so pages can import it too.
export function resolveHeaderState(pathname) {
  const parts = pathname.split('/').filter(Boolean)

  if (pathname === '/') {
    return { eyebrow: 'Home', title: PRODUCT_NAME, nextLabel: 'Start Learning', nextPath: '/lesson/qubits_states' }
  }

  if (parts[0] === 'lesson' && parts[1]) {
    const ctx = findLessonContext(parts[1])
    if (ctx) {
      const nextLesson = ctx.track.lessons[ctx.index + 1]
      const prevLesson = ctx.track.lessons[ctx.index - 1]
      const suffix = ctx.track.suffix || ''
      return {
        eyebrow: 'Now Reading',
        title: ctx.lesson.label,
        nextLabel: nextLesson ? nextLesson.label : 'Choose Track',
        nextPath: nextLesson ? `/lesson/${nextLesson.id}${suffix}` : '/',
        prevLabel: prevLesson ? prevLesson.label : null,
        prevPath: prevLesson ? `/lesson/${prevLesson.id}${suffix}` : null,
      }
    }
    return {
      eyebrow: 'Now Reading',
      title: LESSON_TITLES[parts[1]] ?? 'Lesson',
      nextLabel: 'Choose Track',
      nextPath: '/',
      prevLabel: null,
      prevPath: null,
    }
  }

  return { eyebrow: 'Workspace', title: PRODUCT_NAME, nextLabel: 'Home', nextPath: '/' }
}
