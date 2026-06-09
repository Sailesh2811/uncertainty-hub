import { useMemo } from 'react'
import LessonContentRenderer from './LessonContentRenderer'
import { buildLessonTheorySource } from '../lib/lessonContent.js'

export default function TheorySection({ lesson, theory, examples }) {
  // Building the MDX source walks the entire lesson JSON; it's deterministic per
  // lesson, so memoize it to avoid redoing that work on unrelated re-renders.
  const source = useMemo(
    () => buildLessonTheorySource(lesson ?? { theory, examples }),
    [lesson, theory, examples],
  )

  if (!source) return null

  return <LessonContentRenderer source={source} />
}
