/**
 * Lenis-backed smooth scrolling for the app shell.
 *
 * The app does not scroll the window: `<main class="app-shell-content-scroll">`
 * is the scroller (Layout.jsx), so Lenis is given that element as its wrapper
 * and the inner content div as its content. Everything else about the shell —
 * the topbar reveal on '/', `scrollTop` reads, `scrollTo` calls — keeps working,
 * because Lenis drives the real scrollTop rather than transforming the page.
 *
 * Nested scrollers (Monaco, the notebook body, overflowing code blocks, modals)
 * must keep their native wheel behaviour. Rather than tagging each one by hand
 * and missing the next one someone adds, `prevent` detects them: any ancestor
 * between the wheel target and the wrapper that is itself scrollable opts out.
 * `data-lenis-prevent` stays available as a manual override.
 */
import Lenis from 'lenis'

let instance = null

/** The live Lenis instance, or null when smooth scroll is off. */
export function getLenis() {
  return instance
}

function isNativeScroller(node) {
  if (node.hasAttribute?.('data-lenis-prevent')) return true
  if (node.nodeType !== 1) return false
  // ponytail: getComputedStyle per ancestor per wheel event. Only a handful of
  // ancestors are walked before the wrapper stops it; cache per node if a
  // profile ever shows it.
  const overflowY = getComputedStyle(node).overflowY
  if (overflowY !== 'auto' && overflowY !== 'scroll') return false
  return node.scrollHeight > node.clientHeight
}

/**
 * Start smooth scrolling on `wrapper`/`content`. Returns a teardown function.
 * A no-op (returning a no-op) when the reader has asked for reduced motion.
 */
export function startSmoothScroll(wrapper, content) {
  if (!wrapper || !content) return () => {}
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}

  instance = new Lenis({
    wrapper,
    content,
    // Interpolation factor per frame. 0.1 is Lenis's default glide; a touch
    // higher keeps long lesson pages from feeling like they lag the wheel.
    lerp: 0.12,
    wheelMultiplier: 1,
    // Touch devices already have native momentum that feels better than any
    // interpolation we would add on top.
    syncTouch: false,
    prevent: (node) => node !== wrapper && isNativeScroller(node),
    autoRaf: true,
  })

  // Lenis re-measures the page only when a ResizeObserver on the wrapper or
  // the content fires. The content box here is pinned to the viewport height
  // by the shell's grid row, so it never changes size when a lesson's lab and
  // quiz mount a moment after load; Lenis kept the height from first paint
  // and the wheel stopped dead partway down every long page. Compare the
  // real scroll height on every wheel or touch input and re-measure when it
  // moved: one property read per input, and the page can always be reached.
  instance.on('virtual-scroll', () => {
    if (instance && wrapper.scrollHeight !== instance.dimensions.scrollHeight) instance.resize()
  })

  return () => {
    instance?.destroy()
    instance = null
  }
}
