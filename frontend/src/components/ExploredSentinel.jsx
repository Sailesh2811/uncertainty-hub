import { useEffect, useRef, useState } from 'react'
import { AlertCircle, BookOpenCheck, CheckCircle2 } from 'lucide-react'
import { markCompletedLocal, markLessonExplored } from '../lib/progress.js'
import { getUser } from '../lib/auth.js'

/**
 * Completion marker for the research track.
 *
 * Research lessons deliberately have no knowledge check — they render
 * `open_questions` instead of a quiz (see CLAUDE.md) — so there is no score to
 * pass and the completion signal has to be reading. This watches for the end
 * of the lesson being on screen and holds it there for a moment before
 * counting it.
 *
 * The dwell is the whole design. A bare "scrolled into view" fires on a flick
 * to the bottom of the page, which is exactly the gesture someone uses to skip
 * a lesson; requiring the end to stay visible means the reader at least
 * stopped there. It is not proof of reading and is not meant to be — it is the
 * honest signal available without pretending a timer measures comprehension.
 *
 * Mount this with `key={lessonId}`. Navigating between two research lessons
 * has to start the observation over, and remounting is how that state is
 * reset — resetting it from an effect would cascade a render on every visit.
 */

const DWELL_MS = 3000

export default function ExploredSentinel({ lessonId, onCompleted }) {
  const ref = useRef(null)
  const [done, setDone] = useState(false)
  const [failed, setFailed] = useState(false)
  const [retrying, setRetrying] = useState(false)

  function retry() {
    setRetrying(true)
    markLessonExplored(lessonId).then((ok) => {
      setRetrying(false)
      setFailed(!ok)
      if (ok) onCompleted?.(lessonId)
    })
  }
  // Survives re-renders so a completion is never sent twice for one visit.
  const sent = useRef(false)

  useEffect(() => {
    const node = ref.current
    if (!node || sent.current) return

    // Without IntersectionObserver there is no reliable way to know the reader
    // reached the end, and inventing one would complete lessons nobody read.
    // Leaving the lesson incomplete is the safer failure.
    if (typeof IntersectionObserver === 'undefined') return

    let timer = null
    let cancelled = false

    function complete() {
      if (sent.current || cancelled) return
      sent.current = true
      setDone(true)
      // Recorded locally either way, so a signed-out reader still sees the
      // lesson as done on this device.
      markCompletedLocal(lessonId, 'explored')
      if (getUser()) {
        markLessonExplored(lessonId).then((ok) => {
          if (cancelled) return
          // A failed save must not read as a completion on the account.
          if (!ok) { setFailed(true); return }
          onCompleted?.(lessonId)
        })
      } else {
        onCompleted?.(lessonId)
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        // Restarting on every re-entry is deliberate: the dwell must be
        // continuous, not a total accumulated across several glances.
        if (timer === null) timer = setTimeout(complete, DWELL_MS)
      } else if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
    }, { threshold: 0.6 })

    observer.observe(node)
    return () => {
      cancelled = true
      if (timer !== null) clearTimeout(timer)
      observer.disconnect()
    }
  }, [lessonId, onCompleted])

  return (
    <div ref={ref} className={`lesson-explored${done && !failed ? ' is-done' : ''}${failed ? ' is-failed' : ''}`} aria-live="polite">
      {done && failed ? (
        <>
          <AlertCircle size={18} className="lesson-explored-icon" aria-hidden="true" />
          <div>
            <p className="lesson-explored-title">Not saved yet</p>
            <p className="lesson-explored-note">
              You reached the end, but saving to your account failed, so this
              lesson is not marked complete yet.
            </p>
            <button type="button" className="btn-secondary btn-sm lesson-explored-retry" onClick={retry} disabled={retrying}>
              {retrying ? 'Saving' : 'Save again'}
            </button>
          </div>
        </>
      ) : done ? (
        <>
          <CheckCircle2 size={18} className="lesson-explored-icon" aria-hidden="true" />
          <div>
            <p className="lesson-explored-title">Lesson complete</p>
            <p className="lesson-explored-note">
              Research lessons are marked complete when you read to the end.
            </p>
          </div>
        </>
      ) : (
        <>
          <BookOpenCheck size={18} className="lesson-explored-icon" aria-hidden="true" />
          <div>
            <p className="lesson-explored-title">End of the lesson</p>
            <p className="lesson-explored-note">
              Research lessons have open questions instead of a quiz. Keep this
              note on screen for a few seconds and the lesson is marked complete.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
