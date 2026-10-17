import { useState } from 'react'
import { TQC_CLAIMS, TQC_FACTS } from './topological.js'

/**
 * Fig. - the chapter on one page, arranged as claim against reality.
 *
 * The same shape as the other research chapters' closing figures. Topological
 * quantum computing attracts a particular kind of overstatement, because the
 * word "topological" reads as "cannot go wrong", so four of the five rows
 * here are rows that fail. The one that holds is the one the fusion figure
 * established, and it is the reason the field exists.
 */

export default function TqcClaimsTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig12-panel fig-tqc-table">
      <table className="fig12-table fig-tqc-claims">
        <thead>
          <tr><th>What people say</th><th>True?</th></tr>
        </thead>
        <tbody>
          {TQC_CLAIMS.map((row, i) => (
            <tr
              key={row.id}
              className={i === open ? 'is-current' : ''}
            >
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={i === open} onClick={() => setOpen(i === open ? null : i)}>{row.claim}</button>
              </th>
              <td className={row.holds ? 'is-key' : 'is-neg'}>{row.holds ? 'Yes' : 'No'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig12-label">Select a row for the reason.</p>

      {open !== null && (
        <p className={`fig12-verdict${TQC_CLAIMS[open].holds ? ' is-on' : ' is-warn'}`}>
          {TQC_CLAIMS[open].why}
        </p>
      )}

      <dl className="fig12-readout fig-tqc-facts">
        {TQC_FACTS.map((f) => (
          <div key={f.k}>
            <dt>{f.k}</dt>
            <dd>{f.v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
