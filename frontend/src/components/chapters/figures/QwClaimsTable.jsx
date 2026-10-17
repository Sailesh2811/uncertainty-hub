import { useState } from 'react'
import { CLAIMS } from './quantumWalks.js'

/**
 * Fig. — the chapter on one page, arranged as claim against reality.
 *
 * The mirror of HamiltonianTable.jsx and QaoaClaimsTable.jsx, for this
 * chapter's own misconceptions.
 */

const FACTS = [
  { k: 'The discrete walk', v: 'A coin qubit and a position register, Hadamard coin then a coin-conditioned shift' },
  { k: 'Why a coin at all', v: 'A shift conditioned on a classical coin flip would not be reversible, so could not be unitary' },
  { k: 'What interference buys', v: 'An asymmetric distribution, and a standard deviation that grows linearly instead of as its square root' },
  { k: 'The continuous walk', v: 'No coin. Evolution generated directly by a graph\'s adjacency matrix, U(t) = e^{-iHt}' },
  { k: 'The search construction', v: 'A rank-one mark added to the adjacency matrix, on the complete graph' },
  { k: 'The speedup found', v: 'Quadratic: hitting time grows with the square root of the graph size, not exponentially faster' },
  { k: 'Status', v: 'A genuine mechanism behind several algorithms, demonstrated here on graphs chosen to show it cleanly' },
]

export default function QwClaimsTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig12-panel fig-qw-panel">
      <table className="fig12-table fig-qw-claims">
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

      <dl className="fig12-readout">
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
