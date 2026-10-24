/**
 * Light / dark mode persistence.
 *
 * The site's palette lives in `index.css` as one `:root` block plus a
 * `:root[data-theme="dark"]` block that overrides the surface, border, text
 * and accent tokens. Choosing a mode means writing `data-theme` on `<html>`;
 * nothing else changes.
 *
 * The initial attribute is set by a short inline bootstrap in `index.html`,
 * before React mounts, so the first paint is in the right palette and the
 * reader never sees a flash of the opposite theme. That script is covered by
 * `securityHeaders.test.js`: its sha256 is in the CSP `script-src`, computed
 * over LF line endings.
 *
 * Storage key `qcb-theme` holds `'light' | 'dark'`. An unset key falls through
 * to the system preference, so a new reader on a dark-mode OS lands in dark.
 */

const KEY = 'qcb-theme'

/** Read the saved preference, or null if the reader hasn't chosen yet. */
export function readStoredMode() {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null
  }
}

/** Current system preference, or 'light' outside the browser. */
export function readSystemMode() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Mode currently applied to <html>, falling back to the computed default. */
export function currentMode() {
  if (typeof document === 'undefined') return 'light'
  const attr = document.documentElement.getAttribute('data-theme')
  if (attr === 'light' || attr === 'dark') return attr
  return readStoredMode() || readSystemMode()
}

/**
 * Apply a mode to <html> and remember it. Passing `null` clears the saved
 * preference and falls back to the system choice; the attribute still gets
 * written so CSS has something to match.
 */
export function setMode(mode) {
  const next = mode === 'dark' ? 'dark' : mode === 'light' ? 'light' : null
  try {
    if (next) localStorage.setItem(KEY, next)
    else localStorage.removeItem(KEY)
  } catch {
    /* storage may be blocked; the attribute still applies for this session */
  }
  const applied = next || readSystemMode()
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', applied)
    // Keeps the mobile browser chrome bar in step with the page floor.
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', applied === 'dark' ? '#0F0F10' : '#F7F8FA')
    window.dispatchEvent(new CustomEvent('qcb-theme-change', { detail: applied }))
  }
  return applied
}

/** Flip between light and dark, saving the new choice. */
export function toggleMode() {
  return setMode(currentMode() === 'dark' ? 'light' : 'dark')
}

/**
 * Subscribe to mode changes made anywhere in the app, so the toggle button
 * stays in step with other callers (and with the system preference while the
 * reader hasn't chosen).
 */
export function subscribeMode(cb) {
  if (typeof window === 'undefined') return () => {}
  const onApp = (e) => cb(e.detail)
  window.addEventListener('qcb-theme-change', onApp)

  let mq
  const onSystem = () => {
    if (!readStoredMode()) cb(setMode(null))
  }
  if (window.matchMedia) {
    mq = window.matchMedia('(prefers-color-scheme: dark)')
    try { mq.addEventListener('change', onSystem) } catch { mq.addListener(onSystem) }
  }

  return () => {
    window.removeEventListener('qcb-theme-change', onApp)
    if (mq) {
      try { mq.removeEventListener('change', onSystem) } catch { mq.removeListener(onSystem) }
    }
  }
}
