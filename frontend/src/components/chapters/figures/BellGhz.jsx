import { useState } from 'react'
import { GHZ_CHECKS, ghzExpectation, ghzScore } from '../../../lib/quantum/bellInequality.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the GHZ argument: no list of answers passes all four checks.
 *
 * Three qubits share (|000⟩ + |111⟩)/√2. Each is measured in X or Y, with
 * outcomes ±1. Quantum mechanics predicts, with certainty, the product of the
 * three outcomes for four setting choices: XXX gives +1 and XYY, YXY, YYX give
 * −1. Set a list of pre-agreed answers, one X and one Y value per qubit. The
 * figure scores the list against the four checks. Multiplying the last three
 * checks gives X₁X₂X₃ times squares, so a list that passes those three fails
 * the first. Three out of four is the best any list can do.
 */

const sign = (v) => (v > 0 ? '+1' : '−1')

export default function BellGhz() {
  const [vals, setVals] = useState([{ X: 1, Y: 1 }, { X: 1, Y: 1 }, { X: 1, Y: 1 }])
  const flip = (q, k) => setVals((prev) => prev.map((v, i) => (i === q ? { ...v, [k]: -v[k] } : v)))
  const score = ghzScore(vals)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        {vals.map((v, q) => (
          <div key={q} className="fig-dm-row" role="group" aria-label={`Answers of qubit ${q + 1}`}>
            <span className="fig-dm-note" style={{ alignSelf: 'center', minWidth: '4.5rem' }}>Qubit {q + 1}</span>
            {['X', 'Y'].map((k) => (
              <button key={k} type="button" aria-pressed={v[k] > 0} className={`fig-dm-chip${v[k] > 0 ? ' is-on' : ''}`} onClick={() => flip(q, k)}>
                {k}{q + 1} = {sign(v[k])}
              </button>
            ))}
          </div>
        ))}
      </div>

      <table className="fig-bell-table">
        <thead>
          <tr>
            <th scope="col">Check</th>
            <th scope="col">Quantum product</th>
            <th scope="col">Your list</th>
            <th scope="col">Pass?</th>
          </tr>
        </thead>
        <tbody>
          {GHZ_CHECKS.map(({ settings }) => {
            const mine = vals.reduce((p, v, q) => p * v[settings[q]], 1)
            const qm = Math.round(ghzExpectation(settings))
            return (
              <tr key={settings}>
                <th scope="row">{settings}</th>
                <td>{sign(qm)}</td>
                <td>{sign(mine)}</td>
                <td className={mine === qm ? '' : 'is-bad'}>{mine === qm ? 'Yes' : 'No'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <p className="fig-dm-readout">
        <span>Your list passes <b>{score} of 4</b> checks.</span>
        <span>Quantum mechanics passes <b>4 of 4</b>, every time.</span>
      </p>
      <SettledReadout text={`Your answers pass ${score} of the 4 GHZ checks. The GHZ state passes all four.`} />
    </div>
  )
}
