/**
 * A density matrix drawn as a grid, shared by every chapter of the Quantum
 * Information Theory course and by their labs.
 *
 * Each cell shows its complex entry as text and its magnitude as a filled
 * square, so a reader can see at a glance where the weight sits: populations
 * on the diagonal, coherences off it. The magnitude scale is fixed (a full
 * square is 1), so two grids side by side are read against each other.
 *
 * `rho` is an array of rows of [re, im] pairs (lib/quantum/densityMatrix.js).
 * `labels` names the basis states, |0⟩ and |1⟩ by default, or |00⟩ to |11⟩.
 */

import { formatComplex } from '../../../lib/quantum/densityMatrix.js'

const DEFAULT_LABELS = { 2: ['|0⟩', '|1⟩'], 4: ['|00⟩', '|01⟩', '|10⟩', '|11⟩'] }

export default function DensityGrid({ rho, labels, title, digits = 2, compact = false }) {
  const d = rho.length
  const names = labels || DEFAULT_LABELS[d] || rho.map((_, i) => String(i))
  return (
    <div className={`fig-dm-grid${compact ? ' is-compact' : ''}`}>
      {title && <p className="fig-dm-grid-title">{title}</p>}
      <table aria-label={title || 'Density matrix'}>
        <thead>
          <tr>
            <td />
            {names.map((n) => <th key={n} scope="col">⟨{n.slice(1, -1)}|</th>)}
          </tr>
        </thead>
        <tbody>
          {rho.map((row, i) => (
            <tr key={names[i]}>
              <th scope="row">{names[i]}</th>
              {row.map((v, j) => {
                const mag = Math.min(1, Math.hypot(v[0], v[1]))
                return (
                  <td key={j} className={i === j ? 'is-diag' : ''}>
                    <span className="fig-dm-mag" style={{ transform: `scale(${Math.sqrt(mag)})` }} aria-hidden="true" />
                    <span className="fig-dm-val">{formatComplex(v, digits)}</span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
