import { svgStyle } from './snScales.js'

/**
 * Fig. - The Λ system.
 *
 * Two long-lived ground states |1⟩ and |2⟩ (hyperfine levels of an alkali
 * atom, or spin levels of a rare-earth ion) and one excited state |3⟩
 * that decays at rate Γ = 2γ. The weak probe, the photon to be stored,
 * drives |1⟩ to |3⟩. The strong control field, Rabi frequency Ωc, drives
 * |2⟩ to |3⟩. The two paths to |3⟩ interfere, and the dark state, a
 * superposition of |1⟩ and |2⟩ only, never absorbs.
 */

export default function QmLambda() {
  const lvl = (x, y, label) => (
    <g>
      <line x1={x - 30} y1={y} x2={x + 30} y2={y} stroke="var(--text-primary)" strokeWidth="1.6" />
      <text x={x + 36} y={y + 3} fontSize="9" fill="var(--text-primary)">{label}</text>
    </g>
  )
  return (
    <svg viewBox="0 0 240 150" style={svgStyle(16)} role="img"
      aria-label="Lambda system: probe from state 1 to 3, control from state 2 to 3, state 3 decays.">
      {lvl(120, 22, '|3⟩')}
      {lvl(60, 128, '|1⟩')}
      {lvl(180, 112, '|2⟩')}
      <line x1={68} y1={126} x2={112} y2={26} stroke="var(--ch-accent, var(--accent))" strokeWidth="1.6" markerEnd="url(#qm-arrow-a)" />
      <line x1={172} y1={110} x2={128} y2={26} stroke="var(--text-secondary)" strokeWidth="3" markerEnd="url(#qm-arrow-b)" />
      <defs>
        <marker id="qm-arrow-a" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 0 L6 3 L0 6 z" fill="var(--ch-accent, var(--accent))" />
        </marker>
        <marker id="qm-arrow-b" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M0 0 L6 3 L0 6 z" fill="var(--text-secondary)" />
        </marker>
      </defs>
      <text x={58} y={78} fontSize="9" textAnchor="end" fill="var(--ch-accent, var(--accent))">probe</text>
      <text x={182} y={70} fontSize="9" fill="var(--text-secondary)">control Ω<tspan dy="2" fontSize="7">c</tspan></text>
      <path d="M120 22 q 18 -14 34 -4" fill="none" stroke="var(--text-muted)" strokeDasharray="2 2" />
      <text x={158} y={14} fontSize="8" fill="var(--text-muted)">decay Γ = 2γ</text>
      <text x={120} y={146} fontSize="8" textAnchor="middle" fill="var(--text-muted)">long-lived ground states</text>
    </svg>
  )
}
