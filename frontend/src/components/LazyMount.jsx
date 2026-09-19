import { useEffect, useRef, useState } from 'react'

/**
 * Render `children` only once the slot comes within `margin` of the viewport;
 * until then render `fallback`. For heavy below-the-fold content, chiefly the
 * three.js scenes: `lazy()` alone splits the chunk but still fetches it on
 * mount, so a scene far down the page cost every visitor ~230 kB gzipped of
 * WebGL plus a GPU context while the first screen was still painting.
 *
 * Mounting is one-way. A scene scrolled back out of view stays mounted and is
 * expected to pause itself (frameloop 'never'), which keeps its state and
 * avoids re-creating the GL context on every pass.
 *
 * `fallback` must hold the same size as the content, or the page jumps when it
 * swaps in; the existing Suspense placeholders already do.
 */
export default function LazyMount({ children, fallback = null, margin = '600px 0px' }) {
  const ref = useRef(null)
  // No observer (old browser, test environment): mount straight away rather
  // than never.
  const [show, setShow] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    if (show) return undefined
    const el = ref.current
    if (!el) return undefined
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShow(true)
          io.disconnect()
        }
      },
      { rootMargin: margin },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [show, margin])

  if (show) return children
  // A real box, not `display: contents`: an element with no box of its own
  // never intersects anything, so the observer would never fire. Full width
  // and centring so a percentage-sized fallback inside a centring flex parent
  // keeps the size it has without the wrapper.
  return (
    <div ref={ref} style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
      {fallback}
    </div>
  )
}
