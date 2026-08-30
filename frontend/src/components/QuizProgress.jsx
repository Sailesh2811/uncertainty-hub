import { useEffect, useState } from 'react'

/**
 * The quiz's live progress ring, and the number under it.
 *
 * Before submission it fills as questions get answered; after, it fills to the
 * score and takes the colour of the outcome. Both are the same ring, because
 * they are the same quantity seen twice — how much of this check you have
 * dealt with — and swapping one widget for another at submit time loses the
 * continuity that makes the result feel earned.
 *
 * The score counts up rather than appearing. On a six-question quiz that is
 * about half a second, and it is the difference between being told a number
 * and watching one arrive.
 */

const R = 26
const CIRCUMFERENCE = 2 * Math.PI * R

/**
 * A 0→1 ramp that runs once whenever `active` turns on.
 *
 * State is only ever written from inside the animation frame, never from the
 * effect body: a synchronous setState there is a cascading render, and the
 * still value is better derived at render time anyway — which is exactly what
 * the caller does when the ramp is not running.
 */
function useRamp(active, duration = 520) {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (!active) return undefined

    let frame = 0
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      // Ease-out cubic: the count decelerates into its final value rather than
      // stopping dead, which is what makes it read as landing.
      setProgress(1 - (1 - t) ** 3)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [active, duration])

  return progress
}

export default function QuizProgress({ total, answered, submitted, score, passed }) {
  // Read once, at mount. A preference that changes mid-quiz is not worth an
  // extra subscription here — the ring is decoration over a number that is
  // always legible.
  const [animates] = useState(
    () => typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches !== true,
  )

  const running = submitted && animates
  const ramp = useRamp(running)

  const target = submitted ? score : answered
  const shown = running ? target * ramp : target
  const fraction = total > 0 ? Math.min(1, shown / total) : 0

  const tone = !submitted ? 'is-open' : passed ? 'is-pass' : 'is-fail'

  return (
    <div
      className={`quiz-ring ${tone}`}
      role="img"
      aria-label={submitted ? `Scored ${score} of ${total}` : `${answered} of ${total} answered`}
    >
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle className="quiz-ring-track" cx="32" cy="32" r={R} />
        <circle
          className="quiz-ring-fill"
          cx="32"
          cy="32"
          r={R}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
        />
      </svg>
      <span className="quiz-ring-copy" aria-hidden="true">
        <b>{Math.round(shown)}</b>
        <i>/{total}</i>
      </span>
    </div>
  )
}
