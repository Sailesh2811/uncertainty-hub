import { useEffect, useRef, useState } from 'react'

function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

const ease = (t) => 1 - (1 - t) ** 3

/**
 * The angle to draw for an arrow whose state is `target`. A jump (a
 * measurement, a gate) turns the arrow over `ms`; `instant` (a drag) or
 * reduced motion draws the target at once. State is only ever set from an
 * animation frame, never synchronously in the effect.
 */
export function useAngleTween(target, { instant = false, ms = 520 } = {}) {
  const [shown, setShown] = useState(target)
  const shownRef = useRef(target)
  const frame = useRef(0)

  useEffect(() => {
    cancelAnimationFrame(frame.current)
    const from = shownRef.current
    // Straight interpolation, not the shortest turn: both ends lie on the
    // drawn half circle, so every frame between them does too.
    const delta = target - from
    if (instant || Math.abs(delta) < 0.5 || prefersReducedMotion()) {
      shownRef.current = target
      frame.current = requestAnimationFrame(() => setShown(target))
      return () => cancelAnimationFrame(frame.current)
    }
    const start = performance.now()
    const step = (now) => {
      const t = Math.min(1, (now - start) / ms)
      const value = t < 1 ? from + delta * ease(t) : target
      shownRef.current = value
      setShown(value)
      if (t < 1) frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame.current)
  }, [target, instant, ms])

  return instant ? target : shown
}
