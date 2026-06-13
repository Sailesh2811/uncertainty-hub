/**
 * Centralized Theme — "Gold & Charcoal Terminal"
 *
 * Palette:
 *   Gold       #DAA520  — primary accent (gold/goldenrod from logo/Ayush Docs)
 *   Amber      #F59E0B  — CTA / active accents (glowing dot)
 *   Charcoal   #0F0F11  — dark-mode base & deep space backgrounds
 *   Silver     #E2E8F0  — metallic texts & accents
 *
 * All color decisions flow through this file.
 * CSS variables in index.css consume these values via :root.
 * Components reference CSS variables, never raw hex codes.
 */

// ── Core palette ──
export const PALETTE = {
  teal:       '#DAA520', // Goldenrod primary accent
  tealLight:  '#FCD34D',
  tealDark:   '#B45309',
  tealRgb:    '218, 165, 32',

  orange:     '#F59E0B', // Amber secondary accent/CTA
  orangeLight:'#FBBF24',
  orangeDark: '#D97706',
  orangeRgb:  '245, 158, 11',

  brown:      '#1C1917', // Stone 900
  brownLight: '#292524', // Stone 800
  brownMid:   '#44403C', // Stone 700
  brownMuted: '#78716C', // Stone 500
  brownFaded: '#A8A29E', // Stone 400
  brownRgb:   '28, 25, 23',

  cream:      '#FAF9F6', // Off-white/alabaster
  creamMid:   '#F5F5F0', 
  creamDark:  '#EAE6DF', 
  creamRgb:   '250, 249, 246',

  white:      '#FFFFFF',
  black:      '#050505', // Pure deep carbon void
}

// ── Semantic roles ──
export const SEMANTIC = {
  accent:       PALETTE.teal,       // Gold
  cta:          PALETTE.orange,     // Amber
  textDark:     PALETTE.brown,      
  textLight:    PALETTE.cream,      
  bgLight:      PALETTE.cream,      
  bgDark:       PALETTE.black,      
  cardLight:    PALETTE.white,      
  cardDark:     '#0F0F11',          
}

// ── Track colors ──
export const TRACK_COLORS = {
  beginner:     { color: '#DAA520', rgb: '218, 165, 32' },  // Gold
  intermediate: { color: '#F59E0B', rgb: '245, 158, 11' },  // Amber
  advanced:     { color: '#D97706', rgb: '217, 119, 6'  },  // Dark orange/gold
  research:     { color: '#A8A29E', rgb: '168, 162, 158' }, // Muted stone/silver
}

// ── Section colors ──
export const SECTION_COLORS = {
  theory:     { color: '#DAA520', rgb: '218, 165, 32' },  // Gold
  simulation: { color: '#F59E0B', rgb: '245, 158, 11' },  // Amber
  quiz:       { color: '#D97706', rgb: '217, 119, 6' },   // Bronze
  research:   { color: '#A8A29E', rgb: '168, 162, 158' }, // Stone/Muted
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

