import { cabs, fmtC } from '../../../lib/toolkit/matricesAndOperators.js'

/**
 * A matrix or a column drawn as a grid, for the Matrices and Operators
 * chapter and MatrixLab.
 *
 * Each cell shows its complex entry as text and its size |entry| as a filled
 * square on a fixed scale (a full square is 1), the same look as the density
 * matrix grid of the Quantum Information Theory course, so a reader can see
 * where the weight sits at a glance. `highlightRow` outlines one row, for
 * the figure that walks through a product one row at a time.
 */
export default function MatGrid({ matrix, title, digits = 3, highlightRow = null, compact = false }) {
  return (
    <div className={`fig-dm-grid${compact ? ' is-compact' : ''}`}>
      {title && <p className="fig-dm-grid-title">{title}</p>}
      <table aria-label={title || 'Matrix'}>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={i}>
              {row.map((z, j) => {
                const mag = Math.min(1, cabs(z))
                const on = highlightRow === i
                return (
                  <td key={j} style={on ? { borderColor: 'var(--ch-accent)', borderWidth: 2 } : undefined}>
                    <span className="fig-dm-mag" style={{ transform: `scale(${Math.sqrt(mag)})` }} aria-hidden="true" />
                    <span className="fig-dm-val">{fmtC(z, digits)}</span>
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

/** A ket (α, β) as a one-column grid. */
export function KetGrid({ ket, title, digits = 3, highlightRow = null }) {
  return <MatGrid matrix={ket.map((z) => [z])} title={title} digits={digits} highlightRow={highlightRow} compact />
}
