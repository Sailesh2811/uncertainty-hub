/**
 * Theme mode — which of the two palettes is active.
 *
 *   light  "Quantum Clear"  paper + royal blue   (default)
 *   dark   "Quantum Deep"   deep space + cyan
 *
 * The palettes themselves live in index.css as two blocks of CSS custom
 * properties (`:root` and `:root[data-theme='dark']`). This module owns only
 * the *switch* — which block wins — and nothing about colour values. If you
 * find yourself wanting a hex code here, it belongs in index.css instead.
 *
 * The first resolution happens in the inline <head> script in index.html, not
 * here, so the page never paints with the wrong palette. Keep
 * resolveInitialTheme() below in sync with that script.
 */

export const THEME_STORAGE_KEY = 'qualium-theme'

const THEMES = ['light', 'dark']

/** Colour of the browser chrome / mobile status bar per theme. Mirrors
 *  --bg-primary; the one place a literal is unavoidable, since <meta> cannot
 *  read a CSS variable. */
const THEME_COLOR = {
  light: '#F4F7FB',
  dark: '#0B0F19',
}

function storedTheme() {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY)
    return THEMES.includes(value) ? value : null
  } catch {
    // Private mode / blocked storage. Not being able to remember the choice is
    // survivable; throwing on every read is not.
    return null
  }
}

/** Whether the OS asks for dark. Guarded because matchMedia is absent in SSR
 *  and in some test environments. */
function prefersDark() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-color-scheme: dark)').matches
}

/**
 * The theme to start in: an explicit past choice, otherwise the OS preference.
 * Must stay in sync with the inline bootstrap in index.html.
 */
export function resolveInitialTheme() {
  return storedTheme() ?? (prefersDark() ? 'dark' : 'light')
}

/** True when the user has never picked a theme, so we are still mirroring
 *  the OS and should keep following it when it changes. */
export function isFollowingSystem() {
  return storedTheme() === null
}

/** Apply a theme to the document. Safe to call with the already-active theme. */
export function applyTheme(theme) {
  const next = THEMES.includes(theme) ? theme : 'light'
  const root = document.documentElement
  root.dataset.theme = next
  // Drives native UI the stylesheet cannot reach: form controls, scrollbars,
  // and the canvas behind an over-scrolled page.
  root.style.colorScheme = next
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', THEME_COLOR[next])
  return next
}

/** Persist an explicit choice. From this point the OS preference is ignored. */
export function persistTheme(theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // See storedTheme(): the theme still applies for this session.
  }
}

/** Forget the explicit choice and go back to following the OS. */
export function clearThemePreference() {
  try {
    localStorage.removeItem(THEME_STORAGE_KEY)
  } catch {
    /* no-op */
  }
}

/**
 * Subscribe to OS theme changes. Returns an unsubscribe function.
 * The caller decides whether to act on it — see isFollowingSystem().
 */
export function watchSystemTheme(onChange) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {}
  }
  const query = window.matchMedia('(prefers-color-scheme: dark)')
  const handler = event => onChange(event.matches ? 'dark' : 'light')
  query.addEventListener('change', handler)
  return () => query.removeEventListener('change', handler)
}
