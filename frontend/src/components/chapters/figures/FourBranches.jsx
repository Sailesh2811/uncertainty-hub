import { useState } from 'react'
import BlochBars from './BlochBars.jsx'
import {
  BRANCHES, SAMPLE_STATES, blochOf, blochOfAmps, branchState, fidelityOf,
} from './teleport.js'

/**
 * Fig. — the four things Alice's measurement can do, and what Bob is left
 * holding in each.
 *
 * This is the heart of the protocol and the part a reader has to see rather
 * than be told. Alice's outcome is genuinely random and she has no control
 * over it, so Bob does not receive |ψ⟩. He receives one of four states, each
 * of which is |ψ⟩ with a known set of sign flips applied to its Bloch vector.
 *
 * Two facts sit side by side here and both matter. Every branch has
 * probability exactly a quarter, whatever the state was, which is why the
 * outcome carries no information about |ψ⟩. And every branch is a reversible
 * distortion, which is why two bits are enough to undo it.
 *
 * The bars make the pattern legible: read down the four rows and the sign
 * flips are exactly the ones that X, Z and both together produce.
 */

export default function FourBranches() {
  const [stateId, setStateId] = useState('odd')
  const [picked, setPicked] = useState(null)

  const sample = SAMPLE_STATES.find((s) => s.id === stateId)
  const want = blochOf(sample.theta, sample.phi)

  const rows = BRANCHES.map((b) => {
    const { p, amps } = branchState(sample.theta, sample.phi, b.q0, b.q1)
    const got = blochOfAmps(amps)
    return { ...b, p, got, fid: fidelityOf(got, want) }
  })

  const shown = picked ? rows.find((r) => r.bits === picked) : null

  return (
    <div className="fig8-panel fig-fb">
      <div className="fig8-chips">
        <span className="fig8-label is-inline">Teleporting</span>
        {SAMPLE_STATES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`fig8-chip${s.id === stateId ? ' is-active' : ''}`}
            onClick={() => setStateId(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <BlochBars vector={want} label="The state Alice is sending" />

      <table className="fig8-table fig-fb-table">
        <thead>
          <tr>
            <th scope="col">Alice reads</th>
            <th scope="col">Chance</th>
            <th scope="col">Bob is left holding</th>
            <th scope="col">Which is</th>
            <th scope="col">Matches?</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.bits}
              className={picked === r.bits ? 'is-current' : ''}
            >
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={picked === r.bits} onClick={() => setPicked(picked === r.bits ? null : r.bits)}>q0={r.q0}, q1={r.q1}</button>
              </th>
              <td>{r.p.toFixed(2)}</td>
              <td>
                ({r.got.x.toFixed(2)}, {r.got.y.toFixed(2)}, {r.got.z.toFixed(2)})
              </td>
              <td className="is-key">
                {r.bits === '00' ? '|ψ⟩ exactly' : `|ψ⟩ with ${r.fix} applied`}
              </td>
              <td>{r.fid > 0.999 ? 'yes' : `${r.fid.toFixed(2)}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fig8-label">Press a row to compare its bars against the target</p>

      {shown && (
        <BlochBars
          vector={shown.got}
          ghost={want}
          label={`What Bob holds after outcome ${shown.bits}`}
          note="Faint bars are the state Alice sent. The solid ones are what arrived."
        />
      )}

      <p className="fig8-verdict is-on">
        All four chances are exactly a quarter, for every state on the list.
        That is not a coincidence and it is what part 05 is about: if any branch
        were more likely for some states than others, the outcome would leak
        something about |ψ⟩, and Bob could learn it without waiting for the
        bits.
      </p>
    </div>
  )
}
