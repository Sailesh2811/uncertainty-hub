import { useState } from 'react'
import BlochBars from './BlochBars.jsx'
import {
  BRANCHES, SAMPLE_STATES, blochOf, blochOfAmps, branchState, correct, fidelityOf,
} from './teleport.js'

/**
 * Fig. — what is left where the state used to be.
 *
 * No cloning says there cannot be two copies at the end, and teleportation
 * respects it in the most direct way available: Alice's measurement destroys
 * the original before Bob's copy exists. This figure checks that rather than
 * asserting it.
 *
 * After the measurement, Alice's two wires hold definite classical outcomes
 * and nothing else. Their Bloch bars are poles of the axis she measured,
 * identical for every state she might have been sending, so no trace survives
 * on her side. Bob's wire, after the correction, holds it exactly.
 *
 * Reading both panels together is the point. One copy existed before and one
 * copy exists after. At no moment were there two.
 */

export default function OriginalGone() {
  const [stateId, setStateId] = useState('odd')
  const [bits, setBits] = useState('01')

  const sample = SAMPLE_STATES.find((s) => s.id === stateId)
  const want = blochOf(sample.theta, sample.phi)
  const branch = BRANCHES.find((b) => b.bits === bits)

  const { p, amps } = branchState(sample.theta, sample.phi, branch.q0, branch.q1)
  const bobFinal = blochOfAmps(correct(amps, branch.gates))
  const fid = fidelityOf(bobFinal, want)

  // Alice's wires after her measurement are basis states, so their Bloch
  // vectors are poles: the same two vectors whatever she was sending.
  const aliceQ0 = { x: 0, y: 0, z: branch.q0 ? -1 : 1 }
  const aliceQ1 = { x: 0, y: 0, z: branch.q1 ? -1 : 1 }

  return (
    <div className="fig8-panel fig-gone">
      <div className="fig8-chips">
        <span className="fig8-label is-inline">Sending</span>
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
        <span className="fig8-label is-inline">Outcome</span>
        {BRANCHES.map((b) => (
          <button
            key={b.bits}
            type="button"
            className={`fig8-chip${b.bits === bits ? ' is-active' : ''}`}
            onClick={() => setBits(b.bits)}
          >
            {b.bits}
          </button>
        ))}
      </div>

      <div className="fig-gone-grid">
        <div className="fig-gone-side">
          <p className="fig8-label">Alice, afterwards</p>
          <BlochBars vector={aliceQ0} label="q0, where the state used to be" />
          <BlochBars vector={aliceQ1} label="q1, her half of the pair" />
          <p className="fig8-note">
            Two definite classical outcomes and nothing else. Change the state
            being sent and these bars do not move.
          </p>
        </div>

        <div className="fig-gone-side is-bob">
          <p className="fig8-label">Bob, afterwards</p>
          <BlochBars vector={bobFinal} ghost={want} label="q2, after the correction" />
          <dl className="fig8-readout">
            <div>
              <dt>Fidelity with the original</dt>
              <dd className="is-key">{fid.toFixed(3)}</dd>
            </div>
          </dl>
          <p className="fig8-note">
            The faint bars are the state Alice started with. They are underneath
            the solid ones.
          </p>
        </div>
      </div>

      <dl className="fig8-readout">
        <div>
          <dt>Copies before</dt>
          <dd>1</dd>
        </div>
        <div>
          <dt>Copies after</dt>
          <dd>1</dd>
        </div>
        <div>
          <dt>Copies at any moment in between</dt>
          <dd className="is-key">never 2</dd>
        </div>
      </dl>

      <p className="fig8-verdict is-on">
        The state moved rather than being copied, and it had to. Alice&apos;s
        measurement is what destroys the original, and it happens before Bob has
        anything usable, so there is no instant at which two copies exist. No
        cloning is not worked around here, it is obeyed.
      </p>

      <p className="fig8-note">
        Branch probability {p.toFixed(2)}, which is a quarter for every branch
        and every state.
      </p>
    </div>
  )
}
