/**
 * Centralized Theme — "Friendly Cream"
 *
 * Palette:
 *   Teal    #14B8A6  — primary accent (progress, links, active states)
 *   Orange  #FB923C  — CTA / call-to-action accent (buttons, highlights)
 *   Brown   #292524  — dark text & dark-mode base
 *   Cream   #FFF8E7  — light background, warm and inviting
 *
 * All color decisions flow through this file.
 * CSS variables in index.css consume these values via :root.
 * Components reference CSS variables, never raw hex codes.
 */

// ── Core palette ──
export const PALETTE = {
  teal:       '#14B8A6',
  tealLight:  '#5EEAD4',
  tealDark:   '#0D9488',
  tealRgb:    '20, 184, 166',

  orange:     '#FB923C',
  orangeLight:'#FDBA74',
  orangeDark: '#EA580C',
  orangeRgb:  '251, 146, 60',

  brown:      '#292524',
  brownLight: '#44403C',
  brownMid:   '#57534E',
  brownMuted: '#78716C',
  brownFaded: '#A8A29E',
  brownRgb:   '41, 37, 36',

  cream:      '#FFF8E7',
  creamMid:   '#FFF1D6',
  creamDark:  '#FDE9C0',
  creamRgb:   '255, 248, 231',

  white:      '#FFFDF7',
  black:      '#1C1917',
}

// ── Semantic roles ──
// These map palette values to UI intent.
// Components should use CSS vars (--accent, --cta, etc.),
// but this file documents which palette color fills each role.

export const SEMANTIC = {
  accent:       PALETTE.teal,       // links, active indicators, progress bars
  cta:          PALETTE.orange,     // buttons that ask user to act
  textDark:     PALETTE.brown,      // primary text on cream backgrounds
  textLight:    PALETTE.cream,      // primary text on dark backgrounds
  bgLight:      PALETTE.cream,      // light-mode page background
  bgDark:       PALETTE.brown,      // dark-mode page background
  cardLight:    PALETTE.white,      // light-mode card surface
  cardDark:     PALETTE.brownLight, // dark-mode card surface
}

// ── Track colors ──
// Each learning track has a unique hue so users can orient at a glance.
export const TRACK_COLORS = {
  beginner:     { color: '#14B8A6', rgb: '20, 184, 166'  },  // teal
  intermediate: { color: '#3B82F6', rgb: '59, 130, 246'  },  // blue
  advanced:     { color: '#A855F7', rgb: '168, 85, 247'  },  // purple
  research:     { color: '#FB923C', rgb: '251, 146, 60'  },  // orange
}

// ── Section colors ──
// Each lesson section type has a unique hue for the left-border and header icon.
export const SECTION_COLORS = {
  theory:     { color: '#14B8A6', rgb: '20, 184, 166'  },  // teal
  simulation: { color: '#3B82F6', rgb: '59, 130, 246'  },  // blue
  quiz:       { color: '#A855F7', rgb: '168, 85, 247'  },  // purple
  research:   { color: '#FB923C', rgb: '251, 146, 60'  },  // orange
}

// ── Domain helper functions ──

/** Get the track color object for a given track key */
export function getTrackColor(trackKey) {
  return TRACK_COLORS[trackKey === 'advance' ? 'advanced' : trackKey] || TRACK_COLORS.beginner
}

/** Get the section color object for a given section type */
export function getSectionColor(sectionType) {
  return SECTION_COLORS[sectionType] || SECTION_COLORS.theory
}

/** Generate CSS custom property style object for a track */
export function trackStyle(trackKey) {
  const c = getTrackColor(trackKey)
  return {
    '--_track-color': c.color,
    '--_track-rgb': c.rgb,
  }
}

/** Generate CSS custom property style object for a card with a color accent */
export function cardAccentStyle(trackKey) {
  const c = getTrackColor(trackKey)
  return {
    '--_card-color': c.color,
    '--_card-color-rgb': c.rgb,
  }
}

/** Generate CSS custom property style object for a pillar */
export function pillarStyle(color, rgb) {
  return {
    '--_pillar-color': color,
    '--_pillar-rgb': rgb,
  }
}

// ── Light / Dark mode switching ──
// Persisted to localStorage and applied as `data-theme` on <html>. An inline
// script in index.html applies the saved value before first paint (no flash);
// these helpers are the runtime source of truth after mount.
const THEME_KEY = 'qualium-theme'

export function getThemeMode() {
  try {
    return localStorage.getItem(THEME_KEY) || 'dark'
  } catch {
    return 'dark'
  }
}

export function applyThemeMode(mode) {
  const el = document.documentElement
  el.dataset.theme = mode
  el.style.colorScheme = mode
}

export function setThemeMode(mode) {
  try {
    localStorage.setItem(THEME_KEY, mode)
  } catch {
    /* ignore */
  }
  applyThemeMode(mode)
}

export function toggleThemeMode() {
  const next = getThemeMode() === 'light' ? 'dark' : 'light'
  setThemeMode(next)
  return next
}
