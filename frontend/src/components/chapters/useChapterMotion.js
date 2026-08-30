import { useEffect, useRef, useState } from 'react'

/**
 * Motion helpers shared by the chapter figures.
 *
 * Every continuous animation in a chapter is decorative in the strict sense:
 * the figure has to be readable from a still frame, because a reader with
 * reduced motion turned on will only ever see one. So each loop below both
 * stops on request *and* leaves the figure in a meaningful pose rather than
 * wherever the clock happened to be.
 */

/** True when the visitor has asked for reduced motion, live-updating. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
  )

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setReduced(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return reduced
}

/**
 * A clock that only runs while the element is on screen.
 *
 * A chapter holds eight animated figures. Left running, the ones three screens
 * away still burn a rAF callback each per frame for a picture nobody is
 * looking at — on a long page that is most of the frame budget spent off
 * screen. This starts the loop on intersection and stops it on the way out.
 *
 * Returns `[ref, t]` where `t` is seconds since the loop started. Callers get
 * a number, not a spring: these figures are periodic (waves, phasors), and
 * elapsed time is what they are actually functions of.
 */
export function useVisibleClock({ paused = false } = {}) {
  const ref = useRef(null)
  const [t, setT] = useState(0)
  const visible = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined

    const io = new IntersectionObserver(
      ([entry]) => { visible.current = entry.isIntersecting },
      { rootMargin: '80px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (paused) return undefined

    let frame = 0
    let start = 0
    const tick = (now) => {
      if (!start) start = now
      if (visible.current) setT((now - start) / 1000)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [paused])

  return [ref, t]
}

/**
 * Which of a list of elements is the current one, by the same rule
 * SectionRail uses: the last whose top has crossed a line at 45% of the
 * viewport. Measuring rather than observing keeps the boundary identical in
 * both scroll directions, so a sticky figure does not step forward at one
 * scroll position and back at a different one.
 */
export function useScrollStep(count) {
  const refs = useRef([])
  const [active, setActive] = useState(0)

  const setRef = (i) => (el) => { refs.current[i] = el }

  useEffect(() => {
    const root = document.querySelector('.app-shell-content-scroll')
    const target = root || window

    let frame = 0
    const read = () => {
      const line = window.innerHeight * 0.45
      let next = 0
      for (let i = 0; i < count; i += 1) {
        const el = refs.current[i]
        if (el && el.getBoundingClientRect().top <= line) next = i
      }
      setActive(next)
    }
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => { frame = 0; read() })
    }

    read()
    target.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      target.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [count])

  return [active, setRef]
}
