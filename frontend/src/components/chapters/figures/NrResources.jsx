import { rsaRows } from '../../../lib/ft/roadmap.js'
import { svgStyle, logScale } from './snScales.js'
import { Pow10 } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Four answers to "how many qubits to factor RSA-2048?".
 *
 * Bars on a log axis. Two are this course's surface code model priced from
 * Gidney and Ekerå's logical counts: at a physical error of 10⁻³ (Λ = 10 in
 * the model) and at the error that gives the measured Λ = 2.14. Two are the
 * published estimates, quoted: about 20 million qubits (2019) and under a
 * million (2025). The model counts only code patches; the papers include
 * factories and routing, and the 2025 paper also changes the algorithm.
 */

const W = 280
const H = 170

const millions = (q) => `${num(q / 1e6, q < 1e7 ? 2 : 1)} million`

export default function NrResources() {
  const left = 108
  const right = W - 44
  const top = 6
  const sx = logScale(1e5, 1e9, left, right)
  const R = rsaRows()
  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={R.map((r) => `${r.label}: ${millions(r.qubits)} qubits`).join('; ')}>
        {R.map((r, i) => {
          const y = top + i * 34
          return (
            <g key={r.id}>
              <text x={left - 6} y={y + 12} fontSize="8" textAnchor="end" fill="var(--text-secondary)">{r.label}</text>
              <text x={left - 6} y={y + 22} fontSize="7" textAnchor="end" fill="var(--text-muted)">{r.note}</text>
              <rect x={left} y={y + 4} width={sx(r.qubits) - left} height="18"
                fill={r.published ? 'var(--border-strong)' : 'var(--ch-accent, var(--accent))'} />
              <text x={sx(r.qubits) + 3} y={y + 16} fontSize="8" fill="var(--text-secondary)">{millions(r.qubits)}</text>
            </g>
          )
        })}
        <line x1={left} y1={top + 4 * 34 + 2} x2={right} y2={top + 4 * 34 + 2} stroke="var(--border-strong)" />
        {[5, 6, 7, 8, 9].map((e) => <Pow10 key={e} x={sx(10 ** e)} y={top + 4 * 34 + 13} e={e} />)}
        <text x={right} y={H - 2} fontSize="8" textAnchor="end" fill="var(--text-secondary)">physical qubits</text>
      </svg>
    </div>
  )
}
