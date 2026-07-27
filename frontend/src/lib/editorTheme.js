import { useCallback, useEffect, useRef } from 'react'
import { useTheme } from './useTheme.js'

/**
 * Monaco theming.
 *
 * Monaco paints itself outside the CSS cascade — it takes a theme object of
 * literal colours, so it cannot consume `var(--syn-keyword)` the way the rest
 * of the app does. The three editors (the compiler, notebook code blocks, and
 * the guided project track) used to pass the stock `theme="vs-dark"`, which
 * meant the code editor was the one surface in the product that ignored the
 * palette entirely and stayed dark on a light page.
 *
 * Rather than duplicate the palette here as a second set of hex codes, this
 * module *reads the active theme's tokens out of the DOM* at define time and
 * hands Monaco the resolved values. index.css stays the single source of
 * truth; change --syn-keyword there and the editor follows.
 */

export const QUALIUM_THEME = 'qualium'

/** Read a custom property off :root. Only ever reads the *active* theme, which
 *  is why the theme is redefined on every switch rather than registered twice
 *  up front — the inactive theme's values are not in the computed style. */
function token(css, name, fallback = '#000000') {
  const value = css.getPropertyValue(name).trim()
  return value || fallback
}

/** Monaco wants bare `RRGGBB` in rule foregrounds, not `#RRGGBB`. */
function bare(hex) {
  return hex.replace('#', '')
}

/** Append an 8-bit alpha to a `#RRGGBB`, for the few colours Monaco allows to
 *  be translucent (selection, line highlight). */
function withAlpha(hex, alpha) {
  const a = Math.round(Math.min(Math.max(alpha, 0), 1) * 255)
  return `${hex}${a.toString(16).padStart(2, '0')}`
}

/**
 * (Re)register the Qualium editor theme from the tokens currently in effect,
 * and switch Monaco onto it.
 */
export function applyMonacoTheme(monaco) {
  if (!monaco?.editor) return

  const css = getComputedStyle(document.documentElement)
  const isDark = document.documentElement.dataset.theme === 'dark'

  const keyword = token(css, '--syn-keyword')
  const cls = token(css, '--syn-class')
  const fn = token(css, '--syn-function')
  const string = token(css, '--syn-string')
  const number = token(css, '--syn-number')
  const comment = token(css, '--syn-comment')
  const operator = token(css, '--syn-operator')

  const bg = token(css, '--surface-code')
  const fg = token(css, '--surface-code-text')
  const accent = token(css, '--accent')
  const muted = token(css, '--text-muted')
  const border = token(css, '--border')

  monaco.editor.defineTheme(QUALIUM_THEME, {
    // Inheriting from the matching built-in means any token type not listed
    // below still lands somewhere sane instead of rendering as plain text.
    base: isDark ? 'vs-dark' : 'vs',
    inherit: true,
    rules: [
      { token: '', foreground: bare(fg) },
      { token: 'comment', foreground: bare(comment), fontStyle: 'italic' },
      { token: 'keyword', foreground: bare(keyword) },
      { token: 'keyword.flow', foreground: bare(keyword) },
      { token: 'string', foreground: bare(string) },
      { token: 'string.escape', foreground: bare(string) },
      { token: 'number', foreground: bare(number) },
      { token: 'regexp', foreground: bare(string) },
      { token: 'type', foreground: bare(cls) },
      { token: 'type.identifier', foreground: bare(cls) },
      { token: 'identifier', foreground: bare(fg) },
      { token: 'function', foreground: bare(fn) },
      { token: 'delimiter', foreground: bare(operator) },
      { token: 'operator', foreground: bare(operator) },
      { token: 'tag', foreground: bare(keyword) },
      { token: 'attribute.name', foreground: bare(fn) },
      { token: 'attribute.value', foreground: bare(string) },
    ],
    colors: {
      'editor.background': bg,
      'editor.foreground': fg,
      'editorGutter.background': bg,
      'editorLineNumber.foreground': withAlpha(muted, 0.65),
      'editorLineNumber.activeForeground': accent,
      'editorCursor.foreground': accent,
      'editor.selectionBackground': withAlpha(accent, 0.28),
      'editor.inactiveSelectionBackground': withAlpha(accent, 0.14),
      'editor.lineHighlightBackground': withAlpha(accent, isDark ? 0.07 : 0.05),
      'editorIndentGuide.background1': border,
      'editorIndentGuide.activeBackground1': withAlpha(accent, 0.45),
      'editorWidget.background': token(css, '--surface-overlay'),
      'editorWidget.border': border,
      'editorSuggestWidget.background': token(css, '--surface-overlay'),
      'editorSuggestWidget.border': border,
      'editorSuggestWidget.selectedBackground': withAlpha(accent, 0.16),
      'scrollbarSlider.background': withAlpha(muted, 0.28),
      'scrollbarSlider.hoverBackground': withAlpha(muted, 0.45),
    },
  })

  monaco.editor.setTheme(QUALIUM_THEME)
}

/**
 * Wire an <Editor> to the app theme.
 *
 *   const { beforeMount, theme } = useMonacoTheme()
 *   <Editor beforeMount={beforeMount} theme={theme} … />
 *
 * `beforeMount` registers the theme before the editor's first paint, so there
 * is no flash of the stock palette. The effect re-registers it whenever the
 * user flips themes — defineTheme with an existing name updates it in place,
 * and Monaco repaints every editor currently using it.
 */
export function useMonacoTheme() {
  const { theme } = useTheme()
  const monacoRef = useRef(null)

  const beforeMount = useCallback(monaco => {
    monacoRef.current = monaco
    applyMonacoTheme(monaco)
  }, [])

  useEffect(() => {
    if (monacoRef.current) applyMonacoTheme(monacoRef.current)
  }, [theme])

  return { beforeMount, theme: QUALIUM_THEME }
}
