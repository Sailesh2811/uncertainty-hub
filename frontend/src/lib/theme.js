/**
 * Centralized Theme — "Indigo & Metallic Silver"
 *
 * Palette:
 *   Indigo  #6366F1  — primary accent (orbit color from logo)
 *   Blue    #3B82F6  — CTA / active accents (glowing dot)
 *   Silver  #E2E8F0  — metallic texts & accents
 *   Slate   #090D1A  — dark-mode base & deep space backgrounds
 *
 * All color decisions flow through this file.
 * CSS variables in index.css consume these values via :root.
 * Components reference CSS variables, never raw hex codes.
 */

// ── Core palette ──
export const PALETTE = {
  teal:       '#6366F1', // Indigo primary accent
  tealLight:  '#818CF8',
  tealDark:   '#4F46E5',
  tealRgb:    '99, 102, 241',

  orange:     '#3B82F6', // Blue secondary accent/CTA
  orangeLight:'#60A5FA',
  orangeDark: '#1D4ED8',
  orangeRgb:  '59, 130, 246',

  brown:      '#0F172A', // Slate 900
  brownLight: '#1E293B', // Slate 800
  brownMid:   '#334155', // Slate 700
  brownMuted: '#64748B', // Slate 500
  brownFaded: '#94A3B8', // Slate 400
  brownRgb:   '15, 23, 42',

  cream:      '#F8FAFC', // Slate 50
  creamMid:   '#F1F5F9', // Slate 100
  creamDark:  '#E2E8F0', // Slate 200
  creamRgb:   '248, 250, 252',

  white:      '#FFFFFF',
  black:      '#030014', // Deep space indigo-black
}

// ── Semantic roles ──
export const SEMANTIC = {
  accent:       PALETTE.teal,       // Indigo
  cta:          PALETTE.orange,     // Blue
  textDark:     PALETTE.brown,      
  textLight:    PALETTE.cream,      
  bgLight:      PALETTE.cream,      
  bgDark:       PALETTE.black,      
  cardLight:    PALETTE.white,      
  cardDark:     '#0A0E23',          
}

// ── Track colors ──
export const TRACK_COLORS = {
  beginner:     { color: '#818CF8', rgb: '129, 140, 248' },  // indigo
  intermediate: { color: '#60A5FA', rgb: '96, 165, 250'  },  // blue
  advanced:     { color: '#A78BFA', rgb: '167, 139, 250' },  // purple/violet
  research:     { color: '#94A3B8', rgb: '148, 163, 184' },  // silver/slate
}

// ── Section colors ──
export const SECTION_COLORS = {
  theory:     { color: '#818CF8', rgb: '129, 140, 248' },
  simulation: { color: '#60A5FA', rgb: '96, 165, 250' },
  quiz:       { color: '#A78BFA', rgb: '167, 139, 250' },
  research:   { color: '#94A3B8', rgb: '148, 163, 184' },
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

