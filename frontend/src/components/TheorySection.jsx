import { useMemo, lazy, Suspense } from 'react'
import { buildLessonTheorySource } from '../lib/lessonContent.js'
import StatusMessage from './ui/StatusMessage.jsx'

// The renderer pulls in the runtime MDX compiler (@mdx-js/mdx + remark/rehype),
// which is heavy; code-split it so the lesson shell paints before it arrives.
const LessonContentRenderer = lazy(() => import('./LessonContentRenderer'))

export default function TheorySection({ lesson, theory, examples }) {
  // Building the MDX source walks the entire lesson JSON; it's deterministic per
  // lesson, so memoize it to avoid redoing that work on unrelated re-renders.
  const source = useMemo(
    () => buildLessonTheorySource(lesson ?? { theory, examples }),
    [lesson, theory, examples],
  )

  if (!source) return null

  return (
    <Suspense fallback={<StatusMessage kind="loading">Loading the lesson text.</StatusMessage>}>
      <LessonContentRenderer source={source} />
    </Suspense>
  )
}
