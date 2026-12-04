/**
 * The browser half of a proctored contest (migration 0024): what counts as
 * leaving the paper, and the one filter that keeps a single switch from being
 * counted twice.
 *
 * Switching tabs fires `blur` on the window and `visibilitychange` on the
 * document within a few milliseconds, and leaving fullscreen with Escape can
 * blur too. Without a filter one glance away is recorded as two or three
 * events and the organiser reads a nervous participant as a cheating one. So
 * the "away" kinds share one window: the first is reported, the rest inside
 * `windowMs` are not. Copy, paste and the context menu are deliberate acts
 * and are always reported.
 *
 * Nothing here decides anything. The server stores what is reported and the
 * organiser reads it; a grade never moves because of it.
 */

export const AWAY_KINDS = ['hidden', 'blur', 'fullscreen_exit']
export const BLOCKED_KINDS = ['copy', 'paste', 'context_menu']

export const KIND_LABEL = {
  hidden: 'Switched tab or minimised',
  blur: 'Window lost focus',
  fullscreen_exit: 'Left fullscreen',
  copy: 'Tried to copy',
  paste: 'Tried to paste',
  context_menu: 'Opened the right-click menu',
}

/** `(kind, nowMs) => boolean`: whether this event should be reported. */
export function createLeaveFilter(windowMs = 1500) {
  let lastAway = -Infinity
  return (kind, nowMs) => {
    if (!AWAY_KINDS.includes(kind)) return BLOCKED_KINDS.includes(kind)
    if (nowMs - lastAway < windowMs) return false
    lastAway = nowMs
    return true
  }
}

/** Fullscreen as the browser reports it, with the WebKit spelling Safari still uses. */
export function isFullscreen(doc = document) {
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement)
}

export function requestFullscreen(el = document.documentElement) {
  const fn = el.requestFullscreen || el.webkitRequestFullscreen
  if (!fn) return Promise.reject(new Error('This browser cannot go fullscreen.'))
  return Promise.resolve(fn.call(el))
}

export function fullscreenSupported(doc = document) {
  return Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled)
}

/**
 * Attach the listeners and return a function that removes them.
 * `onEvent(kind)` is called for every event the filter lets through.
 * Copy, paste and the context menu are also blocked, which is the lockdown.
 */
export function watchLeaves(onEvent, { win = window, doc = document, now = () => performance.now() } = {}) {
  const allow = createLeaveFilter()
  const report = kind => { if (allow(kind, now())) onEvent(kind) }
  const block = kind => e => { e.preventDefault(); report(kind) }

  const onVisibility = () => { if (doc.visibilityState === 'hidden') report('hidden') }
  const onBlur = () => report('blur')
  const onFullscreen = () => { if (!isFullscreen(doc)) report('fullscreen_exit') }
  const onCopy = block('copy')
  const onCut = block('copy')
  const onPaste = block('paste')
  const onMenu = block('context_menu')

  doc.addEventListener('visibilitychange', onVisibility)
  win.addEventListener('blur', onBlur)
  doc.addEventListener('fullscreenchange', onFullscreen)
  doc.addEventListener('webkitfullscreenchange', onFullscreen)
  // Capture, so an editor that handles paste itself (Monaco) never sees it.
  doc.addEventListener('copy', onCopy, true)
  doc.addEventListener('cut', onCut, true)
  doc.addEventListener('paste', onPaste, true)
  doc.addEventListener('contextmenu', onMenu, true)

  return () => {
    doc.removeEventListener('visibilitychange', onVisibility)
    win.removeEventListener('blur', onBlur)
    doc.removeEventListener('fullscreenchange', onFullscreen)
    doc.removeEventListener('webkitfullscreenchange', onFullscreen)
    doc.removeEventListener('copy', onCopy, true)
    doc.removeEventListener('cut', onCut, true)
    doc.removeEventListener('paste', onPaste, true)
    doc.removeEventListener('contextmenu', onMenu, true)
  }
}
