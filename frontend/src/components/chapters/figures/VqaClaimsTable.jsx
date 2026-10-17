import { useState } from 'react'
import { CLAIMS, FACTS } from './vqaSurvey.js'

/**
 * Fig. — the chapter on one page, arranged as claim against reality.
 *
 * The mirror of VqeTable.jsx and QaoaClaimsTable.jsx, for the family as a
 * whole rather than for one member of it. Selecting a row gives the reason
 * it holds or fails; the facts panel underneath is the ordinary reference
 * summary.
 */

export default function VqaClaimsTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig12-panel fig-vqa-table">
      <table className="fig12-table fig-vqa-claims">
        <thead>
          <tr><th>What people say</th><th>True?</th></tr>
        </thead>
        <tbody>
          {CLAIMS.map((row, i) => (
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
        <p className={`fig12-verdict${CLAIMS[open].holds ? ' is-on' : ' is-warn'}`}>
          {CLAIMS[open].why}
        </p>
      )}

      <dl className="fig12-readout fig-vqa-facts">
        {FACTS.map((f) => (
          <div key={f.k}>
            <dt>{f.k}</dt>
            <dd>{f.v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
