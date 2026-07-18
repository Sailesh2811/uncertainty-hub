// Per-section accent colors for the Circuit Studio. Distinct hues help users
// navigate the page and separate concerns visually:
//   Circuit Builder → Cyan · State Analysis → Purple
//   Visualizations  → Blue · Export Actions → Green
export const SECTION = {
  circuit: { accent: '#22d3ee', soft: 'rgba(34,211,238,0.12)', ring: 'rgba(34,211,238,0.30)' },
  state:   { accent: '#94A3B8', soft: 'rgba(148, 163, 184,0.12)', ring: 'rgba(148, 163, 184,0.30)' },
  viz:     { accent: '#94A3B8', soft: 'rgba(148, 163, 184,0.12)', ring: 'rgba(148, 163, 184,0.30)' },
  export:  { accent: '#2DD4BF', soft: 'rgba(45, 212, 191,0.12)', ring: 'rgba(45, 212, 191,0.30)' },
}

// A small labelled header used at the top of each section, tinted by its accent.
export function sectionHeaderStyle(key) {
  const s = SECTION[key] || SECTION.circuit
  return { color: s.accent }
}
