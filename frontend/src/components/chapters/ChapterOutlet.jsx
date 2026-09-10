import { Suspense, createElement } from 'react'
import { chapterFor } from './chapterRegistry.js'

/**
 * Renders the chapter for a lesson, or nothing.
 *
 * A component rather than a `chapterFor(id)` getter the page calls itself:
 * looking a component type up during another component's render is the shape
 * that `react-hooks/static-components` warns about, and while these particular
 * types are module-level constants and so never actually change identity, the
 * rule is right that the pattern is a foot-gun. Doing the lookup inside a
 * component declared here keeps it in one place and keeps the page free of it.
 */
export default function ChapterOutlet({ lessonId, page = 0, fallback = null }) {
  const chapter = chapterFor(lessonId)
  if (!chapter) return null
  // `page` is the index of the chapter page to render (see chapterPages.js).
  // A chapter that is not paginated ignores it.
  return <Suspense fallback={fallback}>{createElement(chapter, { page })}</Suspense>
}
