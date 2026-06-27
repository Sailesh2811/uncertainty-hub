// Per-section accent colors for the Circuit Studio. Distinct hues help users
// navigate the page and separate concerns visually:
//   Circuit Builder → Cyan · State Analysis → Purple
//   Visualizations  → Blue · Export Actions → Green
export const SECTION = {
  circuit: { accent: '#22d3ee', soft: 'rgba(34,211,238,0.12)', ring: 'rgba(34,211,238,0.30)' },
  state:   { accent: '#a78bfa', soft: 'rgba(167,139,250,0.12)', ring: 'rgba(167,139,250,0.30)' },
  viz:     { accent: '#60a5fa', soft: 'rgba(96,165,250,0.12)', ring: 'rgba(96,165,250,0.30)' },
  export:  { accent: '#34d399', soft: 'rgba(52,211,153,0.12)', ring: 'rgba(52,211,153,0.30)' },
}

// A small labelled header used at the top of each section, tinted by its accent.
export function sectionHeaderStyle(key) {
  const s = SECTION[key] || SECTION.circuit
  return { color: s.accent }
}
