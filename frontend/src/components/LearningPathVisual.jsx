/**
 * LearningPathVisual — an animated illustration for the "A Path From Curious to
 * Capable" card. Four glowing nodes (one per track) climb a curved path; a
 * photon travels the path on a loop, energy pulses flow along the connector,
 * node halos breathe, and an electron orbits the summit node.
 *
 * Purely decorative (aria-hidden). All motion is CSS-driven so it honours
 * prefers-reduced-motion. Colours mirror the four track hues.
 */

// The climbing path, in the SVG's own user units — reused for the visible
// connector stroke and as the photon's motion path (offset-path).
const PATH_D =
  'M55 336 C 105 326, 150 306, 150 254 C 150 214, 78 202, 70 160 C 62 118, 152 118, 162 68'

// Bottom → top: Beginner, Intermediate, Advanced, Research.
const NODES = [
  { cx: 55, cy: 336, color: '#14B8A6' },
  { cx: 150, cy: 254, color: '#3B82F6' },
  { cx: 70, cy: 160, color: '#A855F7' },
  { cx: 162, cy: 68, color: '#FB923C' },
]

// Small twinkling photons dotted around the scene.
const SPARKS = [
  { x: 30, y: 250, d: 0 },
  { x: 190, y: 180, d: 0.7 },
  { x: 110, y: 300, d: 1.3 },
  { x: 40, y: 90, d: 0.4 },
  { x: 185, y: 300, d: 1.8 },
]

export default function LearningPathVisual() {
  return (
    <svg
      className="lpath"
      viewBox="0 0 220 380"
      role="img"
      aria-hidden="true"
      fill="none"
    >
      {/* faint connector + a flowing energy dash on top */}
      <path className="lpath-track" d={PATH_D} />
      <path className="lpath-flow" d={PATH_D} />

      {/* twinkling photons */}
      {SPARKS.map((s, i) => (
        <circle
          key={i}
          className="lpath-spark"
          cx={s.x}
          cy={s.y}
          r="2.4"
          style={{ animationDelay: `${s.d}s` }}
        />
      ))}

      {/* nodes: breathing halo + core */}
      {NODES.map((n, i) => (
        <g key={i} style={{ color: n.color }}>
          <circle className="lpath-halo" cx={n.cx} cy={n.cy} r="13" style={{ animationDelay: `${i * 0.6}s` }} />
          <circle cx={n.cx} cy={n.cy} r="13" className="lpath-ring" />
          <circle cx={n.cx} cy={n.cy} r="6.5" className="lpath-core" />
        </g>
      ))}

      {/* electron orbiting the summit (Research) node */}
      <g className="lpath-orbit">
        <circle cx="188" cy="68" r="3.4" fill="#FB923C" />
      </g>
      <ellipse
        className="lpath-orbit-ring"
        cx="162"
        cy="68"
        rx="26"
        ry="10"
        stroke="#FB923C"
      />

      {/* photon travelling up the path */}
      <circle
        className="lpath-photon"
        r="5"
        style={{ offsetPath: `path('${PATH_D}')`, WebkitOffsetPath: `path('${PATH_D}')` }}
      />
    </svg>
  )
}
