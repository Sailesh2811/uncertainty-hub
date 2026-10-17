import { useState } from 'react'
import { branches } from './qec.js'

/**
 * Fig. - the measurement that turns a continuous error into a discrete one.
 *
 * This is the deepest fact in the subject and the one a static figure cannot
 * show, so the figure is built around it and around nothing else.
 *
 * Instead of a full X, the error here is a partial rotation Rx(eps) on one data
 * qubit. That is not "a small bit flip". It is a superposition of no error and
 * a full bit flip, weighted cos(eps/2) and sin(eps/2), and the register after
 * it is a superposition of a healthy code word and a damaged one. There is no
 * lookup table entry for that state and there does not need to be one.
 *
 * The parity measurement projects. It has two outcomes, the register lands in
 * one of them, and the branch it lands in is either exactly the clean code word
 * or exactly the code word with one full flip on it. Both are things the table
 * already knows how to handle. So both rows below come back at fidelity 1, at
 * every eps, and the continuum never has to be corrected because it never
 * survives the question.
 *
 * The branch probabilities are cos^2(eps/2) and sin^2(eps/2), which the test
 * pins against the closed form. Small eps means the syndrome almost always
 * reads 00, and on the rare shot it does not, the error it then finds is a
 * whole flip rather than a small one.
 */

export default function ErrorDiscretised() {
  const [eps, setEps] = useState(0.4)
  const theta = Math.PI / 2
  const qubit = 2

  const rows = branches(theta, { qubit, type: 'RX', eps })
  const exact = rows.every((r) => r.fidelity > 0.999)
  const degrees = (eps * 180) / Math.PI

  return (
    <div className="fig12-panel fig-qec-discrete">
      <label className="fig12-slider">
        <span>
          the error on q2 is a rotation of <b>{degrees.toFixed(1)} degrees</b>, not a flip
        </span>
        <input
          type="range"
          min="0.02"
          max={Math.PI.toFixed(3)}
          step="0.01"
          value={eps}
          onChange={(e) => setEps(Number(e.target.value))}
          aria-valuetext={`epsilon ${degrees.toFixed(1)} degrees, syndrome fires ${((rows.find((r) => r.accused !== null)?.prob ?? 0) * 100).toFixed(2)} percent of the time`}
        />
      </label>

      <p className="fig12-label">
        Before the ancillas are read, the register is <b>both</b> of these at
        once. Reading them picks one.
      </p>

      <table className="fig12-table fig-qec-table fig-qec-branch-table">
        <thead>
          <tr>
            <th>Outcome</th><th>Chance</th><th>Then correct</th><th>Fidelity</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.syndrome}>
              <th scope="row">syndrome {r.syndrome}</th>
              <td>{(r.prob * 100).toFixed(2)}%</td>
              <td>{r.accused === null ? 'nothing to do' : `X on q${r.accused}`}</td>
              <td className={r.fidelity > 0.999 ? 'is-key' : 'is-neg'}>{r.fidelity.toFixed(6)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="fig12-readout">
        <div>
          <dt>Chance the syndrome fires</dt>
          <dd>{((rows.find((r) => r.accused !== null)?.prob ?? 0) * 100).toFixed(2)}%</dd>
        </div>
        <div>
          <dt>Closed form, sin squared of eps over 2</dt>
          <dd>{((Math.sin(eps / 2) ** 2) * 100).toFixed(2)}%</dd>
        </div>
        <div>
          <dt>Fidelity in every branch</dt>
          <dd className={exact ? 'is-key' : 'is-bad'}>{exact ? '1.000000' : 'below 1'}</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${exact ? ' is-on' : ' is-warn'}`}>
        Both rows are exact. Not approximately repaired, not repaired to first
        order in eps: exact, at every angle on the slider. The code never had to
        represent a partial error, because the act of asking destroyed the
        partiality.
      </p>

      <p className="fig12-note">
        Set the slider low and read the first row. A one degree drift almost
        always gives syndrome 00, and that outcome is not "the error was too
        small to see". It is the register having been projected back onto the
        clean code word. The small error is gone, not tolerated. This is why an
        analogue machine cannot be error corrected and a quantum one can: the
        measurement supplies a discreteness the physics did not have.
      </p>
    </div>
  )
}
