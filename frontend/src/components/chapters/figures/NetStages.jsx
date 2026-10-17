import { useState } from 'react'
import { NETWORK_STAGES } from './quantumNetworking.js'

/**
 * Fig. - the stages of a quantum internet, and where the line currently sits.
 *
 * The useful thing about this framework, which is Wehner, Elkouss and
 * Hanson's, is that it is ordered by capability rather than by hardware. Each
 * rung is defined by something it can do that the rung below cannot, so a
 * demonstration can be placed on it without arguing about qubit counts.
 *
 * It also settles an argument the rest of the chapter keeps running into. Long
 * distance quantum networks genuinely exist and they sit on the first rung,
 * where every intermediate node holds the key in the clear. The rung that
 * needs a quantum memory, which is the first one a repeater actually appears
 * on, has been demonstrated across a laboratory and nowhere else.
 */

export default function NetStages() {
  const [open, setOpen] = useState(null)
  const current = open === null ? null : NETWORK_STAGES[open]
  const builtCount = NETWORK_STAGES.filter((s) => s.built).length

  return (
    <div className="fig12-panel fig-net-stages">
      <table className="fig12-table fig-net-stage-table">
        <thead>
          <tr>
            <th>Stage</th>
            <th>What it makes possible</th>
            <th>Demonstrated?</th>
          </tr>
        </thead>
        <tbody>
          {NETWORK_STAGES.map((stage, i) => (
            <tr
              key={stage.id}
              className={i === open ? 'is-current' : ''}
            >
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={i === open} onClick={() => setOpen(i === open ? null : i)}>{stage.name}</button>
              </th>
              <td>{stage.enables}</td>
              <td className={stage.built ? 'is-key' : 'is-neg'}>{stage.built ? 'yes' : 'not yet'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig12-label">Select a stage for what it actually requires.</p>

      {current && (
        <p className={`fig12-verdict${current.built ? ' is-on' : ' is-warn'}`}>
          {current.why}
        </p>
      )}

      <p className="fig12-verdict is-warn">
        {builtCount} of the {NETWORK_STAGES.length} rungs have been
        demonstrated, and the boundary between them is one requirement: a
        quantum memory that holds entanglement longer than a classical message
        takes to cross the link. Everything below that line needs no memory at
        all, which is exactly why it is deployable now and exactly why it stops
        at a few hundred kilometres.
      </p>
    </div>
  )
}
