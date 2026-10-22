import { useState } from 'react'
import { cloneFidelity, copyOutput, linearOutput } from './qec.js'

/**
 * Fig. - how far a copier would have to miss, measured.
 *
 * The beginner chapter already proves no-cloning, and its figure walks the
 * contradiction out in three steps (figures/NoCloning.jsx). Repeating that
 * here would be the wrong figure for a reader who has met it: what this
 * chapter needs is not the proof again but the size of the gap, because the
 * question error correction opens with is how badly the repetition plan fails.
 *
 * The no-cloning theorem is usually quoted and rarely shown, which leaves a
 * reader with a rule instead of a reason. The reason is one line of algebra
 * and it is worth doing on screen.
 *
 * Fix a machine by what it must do on the two classical states: |0>|0> goes to
 * |00> and |1>|0> goes to |11>. Every quantum operation is linear, so its
 * action on a superposition is forced, with no freedom left: a|0> + b|1> goes
 * to a|00> + b|11>. That is an entangled pair. A genuine copy would be the
 * product of two identical qubits, which has amplitude on |01> and |10> too.
 *
 * The figure shows both rows of amplitudes at once and the overlap between
 * them. They agree at the poles, where the state is classical and copying is
 * ordinary. At the equator the fidelity is exactly one half, which is the
 * furthest apart they get and is the number the prose quotes.
 */

const KETS = ['00', '01', '10', '11']

function Bar({ amp }) {
  const w = Math.min(Math.abs(amp), 1) * 100
  return (
    <span className="fig-qec-amp-track">
      <span className="fig-qec-amp-fill" style={{ width: `${w}%` }} />
    </span>
  )
}

export default function CloneFidelity() {
  const [theta, setTheta] = useState(Math.PI / 2)

  const forced = linearOutput(theta)
  const wanted = copyOutput(theta)
  const fidelity = cloneFidelity(theta)
  const classical = fidelity > 0.999

  return (
    <div className="fig12-panel fig-qec-clone">
      <label className="fig12-slider">
        <span>
          the state to copy: theta = <b>{((theta * 180) / Math.PI).toFixed(0)} degrees</b>
          {classical ? ', a classical state' : ''}
        </span>
        <input
          type="range"
          min="0"
          max={Math.PI.toFixed(3)}
          step="0.01"
          value={theta}
          onChange={(e) => setTheta(Number(e.target.value))}
          aria-valuetext={`theta ${((theta * 180) / Math.PI).toFixed(0)} degrees, overlap ${fidelity.toFixed(4)}`}
        />
      </label>

      <table className="fig12-table fig-qec-clone-table">
        <thead>
          <tr>
            <th>Two qubit state</th>
            <th>What linearity forces</th>
            <th>What a copy would be</th>
          </tr>
        </thead>
        <tbody>
          {KETS.map((ket, i) => (
            <tr key={ket} className={Math.abs(forced[i].amp - wanted[i].amp) > 0.01 ? 'is-current' : ''}>
              <th scope="row">|{ket}&gt;</th>
              <td>
                <Bar amp={forced[i].amp} />
                <b>{forced[i].amp.toFixed(3)}</b>
              </td>
              <td>
                <Bar amp={wanted[i].amp} />
                <b>{wanted[i].amp.toFixed(3)}</b>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="fig12-readout">
        <div>
          <dt>Overlap of the two</dt>
          <dd className={classical ? 'is-key' : 'is-bad'}>{fidelity.toFixed(4)}</dd>
        </div>
        <div>
          <dt>What linearity produced</dt>
          <dd>{classical ? 'Two identical qubits' : 'An entangled pair'}</dd>
        </div>
        <div>
          <dt>Worst case, over all states</dt>
          <dd>0.5000, at theta = 90 degrees</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${classical ? ' is-on' : ' is-warn'}`}>
        {classical
          ? 'At a classical state the two columns agree exactly. This is why the rule never comes up in classical computing: copying a bit is allowed, and always was.'
          : 'The two columns disagree. The machine cannot be fixed by choosing it more cleverly, because its action here was not chosen. It was forced by what it does to |0⟩ and |1⟩.'}
      </p>

      <p className="fig12-note">
        This is also why the obvious repair, keep three copies and take a
        majority vote, is not available. It is not that copying is hard. It is
        that no physical process does it, so a code has to protect the state
        without ever holding a second one.
      </p>
    </div>
  )
}
