/**
 * MissionVisual — illustrates "Bridging the Theory–Practice Gap": a theory
 * cluster (an atom) on the left and a practice cluster (a photonic chip) on the
 * right, joined by a bridge that a photon shuttles across, carrying ideas from
 * one side to the other.
 *
 * Decorative (aria-hidden); CSS-driven motion honours prefers-reduced-motion.
 */

const St = { fill: 'none', stroke: 'currentColor', vectorEffect: 'non-scaling-stroke' }

export default function MissionVisual() {
  return (
    <svg className="mvis" viewBox="0 0 340 210" role="img" aria-hidden="true" fill="none">
      {/* bridge */}
      <line className="mvis-bridge" x1="112" y1="105" x2="228" y2="105" />
      <line className="mvis-flow" x1="112" y1="105" x2="228" y2="105" />

      {/* ── Theory: an atom in a soft halo ── */}
      <g style={{ color: '#06B6D4' }}>
        <circle className="mvis-panel" cx="62" cy="105" r="52" />
        <circle cx="62" cy="105" r="4.5" fill="currentColor" stroke="none" />
        <ellipse cx="62" cy="105" rx="34" ry="13" {...St} strokeWidth="1.5" />
        <ellipse cx="62" cy="105" rx="34" ry="13" {...St} strokeWidth="1.5" transform="rotate(60 62 105)" />
        <ellipse cx="62" cy="105" rx="34" ry="13" {...St} strokeWidth="1.5" transform="rotate(120 62 105)" />
        <g className="mvis-orbit" style={{ transformOrigin: '62px 105px' }}>
          <circle cx="96" cy="105" r="3.4" fill="currentColor" stroke="none" />
        </g>
      </g>

      {/* ── Practice: a photonic chip ── */}
      <g style={{ color: '#EC4899' }}>
        <rect className="mvis-panel" x="232" y="58" width="96" height="94" rx="14" />
        <path d="M226 78h6M226 105h6M226 132h6M328 78h8M328 105h8M328 132h8" {...St} strokeWidth="1.4" />
        <path d="M244 84c18 0 18 21 36 21s18-21 36-21" {...St} strokeWidth="1.6" />
        <path d="M244 126c14 0 20-14 36-14" {...St} strokeWidth="1.6" />
        <circle cx="280" cy="105" r="8" {...St} strokeWidth="1.4" />
        <circle className="mvis-chip-dot" cx="303" cy="120" r="3" fill="currentColor" stroke="none" />
      </g>

      {/* shuttling photon carrying "an idea" across the bridge */}
      <circle className="mvis-photon" cx="112" cy="105" r="5.5" />
    </svg>
  )
}
