import { useState } from 'react'
import { LOOP_INSTANCES, LOOP_ROLES, loopInstanceById } from './vqaSurvey.js'

/**
 * Fig. — one loop, three columns.
 *
 * VQE and QAOA each have their own chapter, worked in full on their own
 * problem. This chapter's job is the opposite of theirs: say what is true of
 * every algorithm in the family, without re-deriving either one. Selecting a
 * column shows the same four questions answered for VQE, for QAOA, and for a
 * variational classifier that neither earlier chapter touches, so the reader
 * can see the shape survive a genuinely different cost.
 */

export default function VqaLoopTable() {
  const [id, setId] = useState('vqe')
  const instance = loopInstanceById(id)

  return (
    <div className="fig12-panel fig-vqa-loop">
      <div className="fig12-chips" role="group" aria-label="Which algorithm to inspect">
        {LOOP_INSTANCES.map((x) => (
          <button
            key={x.id}
            type="button"
            className={`fig12-chip${x.id === id ? ' is-active' : ''}`}
            onClick={() => setId(x.id)}
          >
            {x.label}
          </button>
        ))}
      </div>

      <p className="fig12-label">{instance.fullName}</p>

      <dl className="fig12-readout fig-vqa-loop-roles">
        {LOOP_ROLES.map((role) => (
          <div key={role.key}>
            <dt>{role.label}</dt>
            <dd>{instance[role.key]}</dd>
          </div>
        ))}
      </dl>

      <p className="fig12-note">
        Every column answers the same four questions because every column
        runs the same loop underneath: prepare a parameterized state, turn a
        measurement into a number, hand that number to a classical optimizer,
        repeat. What changes from column to column is only the content of
        the second and third rows.
      </p>
    </div>
  )
}
