import { useState } from 'react'
import { NET_CLAIMS } from './quantumNetworking.js'

/**
 * Fig. - the chapter on one page, as claim against reality.
 *
 * Quantum networking attracts looser language than any other topic in this
 * course, partly because entanglement is the part of quantum mechanics that
 * sounds most like science fiction and partly because real deployments are
 * announced without saying which rung of the stage table they are on. The
 * rows below are the sentences that result.
 */

const FACTS = [
  { k: 'The obstacle', v: 'No-cloning forbids amplification, so fibre loss runs uninterrupted and is exponential in distance' },
  { k: 'The scale of it', v: '0.2 dB/km means one photon per three hundred years over 1000 km, from a source firing ten billion times a second' },
  { k: 'The repair', v: 'Cut the link into segments, herald each separately, and swap. Exponential cost becomes polynomial' },
  { k: 'What it needs', v: 'A memory that holds a pair while its neighbour keeps trying, for longer than a classical message takes to cross the segment' },
  { k: 'The second cost', v: 'Every swap lowers fidelity. Purification buys it back at two pairs per round, and only above F = 1/2' },
  { k: 'What works today', v: 'Key exchange, bounded by the repeaterless capacity of the channel, which is why it stops near 320 km' },
]

export default function NetClaimsTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig12-panel fig-net-claims-panel">
      <table className="fig12-table fig-net-claims">
        <thead>
          <tr><th>What people say</th><th>True?</th></tr>
        </thead>
        <tbody>
          {NET_CLAIMS.map((row, i) => (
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
        <p className={`fig12-verdict${NET_CLAIMS[open].holds ? ' is-on' : ' is-warn'}`}>
          {NET_CLAIMS[open].why}
        </p>
      )}

      <dl className="fig12-readout fig-net-facts">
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
