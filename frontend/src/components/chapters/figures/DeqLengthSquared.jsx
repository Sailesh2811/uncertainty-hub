import { useMemo, useState } from 'react'
import { SMALL_MATRIX, rowNorms2, frobenius2, tallyEntries } from '../../../lib/quantum/dequantization.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - length-squared sampling on a 5 by 4 integer matrix.
 *
 * Left of each row: its squared norm and the probability ‖A_i‖² / ‖A‖_F² of
 * drawing it. Each cell shows how many of 1,000 seeded two-step draws (a row
 * by its norm, then an entry by its square) landed there, beside the
 * predicted 1,000 · A_ij² / 64. "Draw again" changes the seed.
 */

const A = SMALL_MATRIX
const F = frobenius2(A)

export default function DeqLengthSquared() {
  const [seed, setSeed] = useState(1)
  const counts = useMemo(() => tallyEntries(A, 1000, seed), [seed])
  const norms = rowNorms2(A)
  const rowTotals = counts.map((r) => r.reduce((s, x) => s + x, 0))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row">
          <button type="button" className="fig-dm-chip" onClick={() => setSeed((s) => s + 1)}>Draw again</button>
          <span className="fig-dm-note">Seed <b>{seed}</b>, 1,000 draws</span>
        </div>
      </div>
      <div className="fig-dm-grid" style={{ maxWidth: '30rem', marginInline: 'auto', overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th scope="col">Row</th>
              <th scope="col">‖A<sub>i</sub>‖²</th>
              <th scope="col">p<sub>i</sub></th>
              {A[0].map((_, j) => <th key={j} scope="col">col {j + 1}</th>)}
              <th scope="col">Rows drawn</th>
            </tr>
          </thead>
          <tbody>
            {A.map((row, i) => (
              <tr key={i}>
                <th scope="row">{i + 1}</th>
                <td>{norms[i]}</td>
                <td>{norms[i]}/{F}</td>
                {row.map((x, j) => (
                  <td key={j}>
                    <span style={{ display: 'block' }}>{x}</span>
                    <span style={{ display: 'block', fontSize: '0.75em', color: 'var(--text-muted)' }}>
                      {counts[i][j]} / {((1000 * x * x) / F).toFixed(0)}
                    </span>
                  </td>
                ))}
                <td>{rowTotals[i]} / {((1000 * norms[i]) / F).toFixed(0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="fig-dm-readout">
        <span>‖A‖<sub>F</sub>² = <b>{F}</b></span>
        <span>Row 1 drawn <b>{rowTotals[0]}</b> times, predicted <b>{((1000 * norms[0]) / F).toFixed(0)}</b></span>
        <span>Entry (1, 2) drawn <b>{counts[0][1]}</b> times, predicted <b>250</b></span>
      </p>
      <SettledReadout text={`Seed ${seed}. Row 1 drawn ${rowTotals[0]} times of 1,000, predicted 391. Entry 1, 2 drawn ${counts[0][1]} times, predicted 250.`} />
    </div>
  )
}
