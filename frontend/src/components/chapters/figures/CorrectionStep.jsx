import { useState } from 'react'
import BlochBars from './BlochBars.jsx'
import {
  BRANCHES, SAMPLE_STATES, blochOf, blochOfAmps, branchState, correct, fidelityOf,
} from './teleport.js'

/**
 * Fig. — the correction, and why two bits are exactly the right number.
 *
 * Four branches need four corrections, and four things take two bits to name.
 * That is the whole accounting, and it is worth making the reader feel it as
 * an exact fit rather than a convenient one: one bit would leave two branches
 * unfixed, and three bits would waste a channel.
 *
 * The interesting half is which bit does what. Alice's q1 outcome decides
 * whether an X is needed and her q0 outcome decides whether a Z is needed, and
 * the two decisions are independent. So the two bits are not an index into a
 * lookup table of four repairs; they are two separate yes or no questions, one
 * per axis.
 *
 * The toggle lets a reader apply the wrong correction on purpose. That is the
 * fastest way to see that the bits carry real information: get one wrong and
 * the fidelity collapses to something a classical channel could have managed.
 */

export default function CorrectionStep() {
  const [stateId, setStateId] = useState('odd')
  const [bits, setBits] = useState('11')
  const [applied, setApplied] = useState('11')

  const sample = SAMPLE_STATES.find((s) => s.id === stateId)
  const want = blochOf(sample.theta, sample.phi)
  const branch = BRANCHES.find((b) => b.bits === bits)
  const fix = BRANCHES.find((b) => b.bits === applied)

  const { amps } = branchState(sample.theta, sample.phi, branch.q0, branch.q1)
  const raw = blochOfAmps(amps)
  const fixed = blochOfAmps(correct(amps, fix.gates))
  const fid = fidelityOf(fixed, want)
  const right = applied === bits

  return (
    <div className="fig8-panel fig-corr">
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

      <div className="fig8-chips">
        <span className="fig8-label is-inline">Alice actually read</span>
        {BRANCHES.map((b) => (
          <button
            key={b.bits}
            type="button"
            className={`fig8-chip${b.bits === bits ? ' is-active' : ''}`}
            onClick={() => { setBits(b.bits); setApplied(b.bits) }}
          >
            {b.bits}
          </button>
        ))}
      </div>

      <div className="fig8-chips">
        <span className="fig8-label is-inline">Bob applies the fix for</span>
        {BRANCHES.map((b) => (
          <button
            key={b.bits}
            type="button"
            className={`fig8-chip${b.bits === applied ? ' is-active' : ''}`}
            onClick={() => setApplied(b.bits)}
          >
            {b.bits} <em>{b.fix}</em>
          </button>
        ))}
      </div>

      <div className="fig-corr-pair">
        <BlochBars vector={raw} ghost={want} label="Before the correction" />
        <BlochBars vector={fixed} ghost={want} label="After the correction" />
      </div>

      <table className="fig8-table fig-corr-table">
        <thead>
          <tr>
            <th scope="col">Alice&apos;s bit</th>
            <th scope="col">Asks</th>
            <th scope="col">Here</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">q1</th>
            <td>Does Bob need an X?</td>
            <td className="is-key">{branch.q1 ? 'yes' : 'no'}</td>
          </tr>
          <tr>
            <th scope="row">q0</th>
            <td>Does Bob need a Z?</td>
            <td className="is-key">{branch.q0 ? 'yes' : 'no'}</td>
          </tr>
        </tbody>
      </table>

      <dl className="fig8-readout">
        <div>
          <dt>Fidelity with the original</dt>
          <dd className={right ? 'is-key' : 'is-bad'}>{fid.toFixed(3)}</dd>
        </div>
        <div>
          <dt>Correction used</dt>
          <dd>{fix.fix}</dd>
        </div>
        <div>
          <dt>Correction needed</dt>
          <dd>{branch.fix}</dd>
        </div>
      </dl>

      <p className={`fig8-verdict${right ? ' is-on' : ' is-warn'}`}>
        {right
          ? 'Exactly 1.000, on every branch and for every state on the list. The correction is not an approximation or a best effort: it undoes a known sign flip, so what Bob holds is the state Alice sent and not a good copy of it.'
          : `The wrong repair, and the fidelity is ${fid.toFixed(2)}. Two bits are exactly enough and exactly necessary: use the wrong one and Bob ends up with a state that a purely classical channel could have delivered.`}
      </p>
    </div>
  )
}
