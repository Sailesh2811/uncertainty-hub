/**
 * Centralized Theme — "Quantum Deep"
 *
 * Palette:
 *   Deep Space        #0B0F19  — page floor (60%)
 *   Subatomic Slate   #E2E8F0  — primary text · #1E293B panels & cards (30%)
 *   Quantum Cyan      #06B6D4  — interactive, active, progress, live state (10%)
 *   Entanglement Pink #EC4899  — errors, alerts, measurement (10%, sparingly)
 *
 * The system's one rule: hue carries meaning, never decoration. Anything that
 * is merely a category separates by luminance inside the cyan family. Pink is
 * a budget — spend it only where something went wrong or a state collapsed.
 *
 * All color decisions flow through this file.
 * CSS variables in index.css consume these values via :root.
 * Components reference CSS variables, never raw hex codes.
 */

// ── Core palette ──
export const PALETTE = {
  cyan:       '#06B6D4',
  cyanBright: '#22D3EE',
  cyanIce:    '#67E8F9',
  cyanDeep:   '#0891B2',
  cyanRgb:    '6, 182, 212',

  pink:       '#EC4899',
  pinkLight:  '#F472B6',
  pinkPale:   '#F9A8D4',
  pinkRgb:    '236, 72, 153',

  space:      '#0B0F19',
  spaceLift:  '#0E1320',
  slateCard:  '#151C2C',
  slate:      '#1E293B',
  slateRaise: '#273449',
  slateLine:  '#334155',

  textPrimary:   '#E2E8F0',
  textSecondary: '#94A3B8',
  textMuted:     '#64748B',
}

// ── Semantic roles ──
// These map palette values to UI intent.
// Components should use CSS vars (--accent, --cta, etc.),
// but this file documents which palette color fills each role.

export const SEMANTIC = {
  accent:    PALETTE.cyan,          // links, active indicators, progress bars
  cta:       PALETTE.cyan,          // primary actions — emphasis via fill weight,
                                    // not a second hue (pink is reserved)
  success:   '#2DD4BF',             // correct / passing — cyan family, reads as
                                    // continuous with the interface's live colour
  warning:   PALETTE.pinkLight,     // needs attention
  danger:    PALETTE.pink,          // errors, critical alerts, collapse
  text:      PALETTE.textPrimary,   // primary text on deep space
  bg:        PALETTE.space,         // page background
  card:      PALETTE.slateCard,     // card surface
  panel:     PALETTE.slate,         // sidebars, containers
}

// ── Track colors ──
// One hue, four luminances. Tracks used to carry four competing hues
// (teal/blue/purple/orange), which is what made the interface read as noisy.
// The eye still separates these, but no track shouts over its own content.
export const TRACK_COLORS = {
  beginner:     { color: '#22D3EE', rgb: '34, 211, 238'  },  // bright cyan
  intermediate: { color: '#06B6D4', rgb: '6, 182, 212'   },  // quantum cyan
  advanced:     { color: '#0891B2', rgb: '8, 145, 178'   },  // deep cyan
  research:     { color: '#67E8F9', rgb: '103, 232, 249' },  // ice
}

// ── Section colors ──
// Same ramp, same reasoning: the left-border and header icon mark which
// section you are in, they are not a signal worth a hue of their own.
export const SECTION_COLORS = {
  theory:     { color: '#22D3EE', rgb: '34, 211, 238'  },
  simulation: { color: '#06B6D4', rgb: '6, 182, 212'   },
  quiz:       { color: '#0891B2', rgb: '8, 145, 178'   },
  research:   { color: '#67E8F9', rgb: '103, 232, 249' },
}

// ── Data-visualisation ramp ──
// Charts need more than two series. Cyan and pink take the first two — the
// high-contrast pair that makes overlapping wave functions and entangled
// pairs legible against the dark floor — then slate and the cyan extremes
// fill in behind them without introducing new hues.
export const VIZ_SERIES = ['#22D3EE', '#EC4899', '#94A3B8', '#0891B2', '#67E8F9', '#F472B6']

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
