/**
 * Domain colour roles, expressed as CSS variable references.
 *
 * The palettes themselves live in index.css — "Quantum Clear" (light) in
 * `:root`, "Quantum Deep" (dark) in `:root[data-theme='dark']`. This file does
 * not hold colour values; it holds the mapping from a *domain concept* (a
 * track, a section, the nth chart series) to the token that paints it.
 *
 * Everything here is a `var(--token)` string rather than a hex code, and that
 * is the whole point. These values are handed to React style props and CSS
 * custom properties, so the browser resolves them against whichever theme is
 * active at paint time. When this file held literal hex, every colour it
 * produced stayed dark-theme cyan even on a light page — the values were
 * baked in at module load, before a theme existed.
 *
 * Rule of the system: hue carries meaning, never decoration. Anything that is
 * merely a category separates by luminance inside the accent family. Pink is a
 * budget — spend it only where something went wrong or a state collapsed.
 *
 * To change what a colour *is*, edit index.css. To change what a colour
 * *means*, edit this file.
 */

// ── Semantic roles ──
// Which token fills each UI intent. Components should normally reference the
// CSS variable directly; this map exists for the cases that have to pass a
// colour through JavaScript.
export const SEMANTIC = {
  accent:  'var(--accent)',        // links, active indicators, progress bars
  cta:     'var(--cta)',           // primary actions — emphasis via fill weight,
                                   // not a second hue (pink is reserved)
  success: 'var(--success)',       // correct / passing
  warning: 'var(--warning)',       // needs attention
  danger:  'var(--danger)',        // errors, critical alerts, collapse
  text:    'var(--text-primary)',
  bg:      'var(--bg-primary)',
  card:    'var(--bg-card)',
  panel:   'var(--surface-soft)',
}

// ── Track colours ──
// One hue, four luminances. Tracks used to carry four competing hues
// (teal/blue/purple/orange), which is what made the interface read as noisy.
// The eye still separates these, but no track shouts over its own content.
//
// `rgb` is the comma-separated triplet token, for use inside rgba(): writing
// `rgba(var(--track-beginner-rgb), 0.4)` is how a track colour gets an alpha,
// since CSS cannot apply one to a hex held in a variable.
export const TRACK_COLORS = {
  beginner:     { color: 'var(--track-beginner)',     rgb: 'var(--track-beginner-rgb)'     },
  intermediate: { color: 'var(--track-intermediate)', rgb: 'var(--track-intermediate-rgb)' },
  hardware:     { color: 'var(--track-hardware)',     rgb: 'var(--track-hardware-rgb)'     },
  advanced:     { color: 'var(--track-advanced)',     rgb: 'var(--track-advanced-rgb)'     },
  research:     { color: 'var(--track-research)',     rgb: 'var(--track-research-rgb)'     },
}

// ── Section colours ──
// Same ramp, same reasoning: the left-border and header icon mark which
// section you are in, they are not a signal worth a hue of their own.
export const SECTION_COLORS = {
  theory:     { color: 'var(--section-theory)',     rgb: 'var(--section-theory-rgb)'     },
  simulation: { color: 'var(--section-simulation)', rgb: 'var(--section-simulation-rgb)' },
  quiz:       { color: 'var(--section-quiz)',       rgb: 'var(--section-quiz-rgb)'       },
  research:   { color: 'var(--section-research)',   rgb: 'var(--section-research-rgb)'   },
}

// ── Data-visualisation ramp ──
// The one documented place the two-accent rule bends: six series need six
// separable marks, and luminance alone stops working past about three. Accent
// and pink take the first two — the high-contrast pair that makes overlapping
// wave functions and entangled pairs legible — then the rest fill in behind
// them at similar luminance, so no series reads as more important than another
// purely because it is louder.
export const VIZ_SERIES = [
  'var(--viz-1)', 'var(--viz-2)', 'var(--viz-3)',
  'var(--viz-4)', 'var(--viz-5)', 'var(--viz-6)',
]

/** Series colour for the nth trace in a chart, wrapping past the ramp's end */
export function vizColor(index) {
  return VIZ_SERIES[index % VIZ_SERIES.length]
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
