import { useState } from 'react'
import { CHEM_CLAIMS, CHEM_FACTS } from './quantumChemistry.js'

/**
 * Fig. - the chapter on one page, arranged as claim against reality.
 *
 * The same shape as the other research chapters' closing figures. Quantum
 * chemistry is the application people reach for first when asked what a
 * quantum computer is for, so the sentences here are the ones most likely to
 * have been repeated without being checked.
 */

export default function ChemClaimsTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig12-panel fig-chem-table-panel">
      <table className="fig12-table fig-chem-claims">
        <thead>
          <tr><th>What people say</th><th>True?</th></tr>
        </thead>
        <tbody>
          {CHEM_CLAIMS.map((row, i) => (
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
        <p className={`fig12-verdict${CHEM_CLAIMS[open].holds ? ' is-on' : ' is-warn'}`}>
          {CHEM_CLAIMS[open].why}
        </p>
      )}

      <dl className="fig12-readout fig-chem-facts">
        {CHEM_FACTS.map((f) => (
          <div key={f.k}>
            <dt>{f.k}</dt>
            <dd>{f.v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
