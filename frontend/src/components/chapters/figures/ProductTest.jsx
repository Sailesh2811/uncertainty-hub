import { useState } from 'react'
import { c } from './gateMath.js'
import { KETS, BELL, tensor, crossTerm, fmt4, probs4 } from './twoQubitMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — build any product state you like and watch one number stay at zero.
 *
 * "Entangled means it does not factor" is a definition, and a definition is
 * hard to use. This figure turns it into a test the reader can apply by hand
 * in about ten seconds: multiply the outside pair of amplitudes, multiply the
 * inside pair, subtract. Zero means the two qubits really are two qubits.
 *
 * The design is a challenge rather than a demonstration, because the reader
 * has to fail at it for the point to land. Two dials build every product state
 * there is. The target row is the Bell state. No setting of the dials reaches
 * it, and the number at the bottom says why: a product can never make that
 * number anything other than zero, and the Bell state needs it to be a half.
 *
 * The dials are real angles rather than free amplitudes so that every setting
 * is a legal normalised state. A reader dragging a slider should never be able
 * to produce something that is not a state.
 */

const ketAt = (deg) => {
  const t = (deg * Math.PI) / 180
  return [c(Math.cos(t / 2)), c(Math.sin(t / 2))]
}

const TARGET = BELL['Φ+']

export default function ProductTest() {
  const [a, setA] = useState(90)
  const [b, setB] = useState(0)

  const psi = tensor(ketAt(a), ketAt(b))
  const cross = crossTerm(psi)
  const p = probs4(psi)

  // The best attempt: the two amplitudes the target needs as large as a
  // product allows. No product reaches 0.71 on both (alpha*delta tops out at
  // a quarter), so "close" means near the 0.50 ceiling, where the hint can
  // say why the middle two refuse to go to zero.
  const close = Math.min(psi[0].re, psi[3].re) > 0.45

  return (
    <div className="fig5-panel fig-prod">
      <div className="fig-prod-dials">
        <label className="fig5-slider">
          <span>Qubit A, tilted <b>{a}°</b></span>
          <input type="range" min="0" max="180" step="1" value={a} onChange={(e) => setA(Number(e.target.value))} aria-valuetext={`${a} degrees`} />
        </label>
        <label className="fig5-slider">
          <span>Qubit B, tilted <b>{b}°</b></span>
          <input type="range" min="0" max="180" step="1" value={b} onChange={(e) => setB(Number(e.target.value))} aria-valuetext={`${b} degrees`} />
        </label>
      </div>

      <table className="fig5-table fig-prod-table">
        <thead>
          <tr>
            <th scope="col">Outcome</th>
            <th scope="col">Your product state</th>
            <th scope="col">Probability</th>
            <th scope="col">Φ+ needs</th>
          </tr>
        </thead>
        <tbody>
          {KETS.map((k, i) => {
            const want = TARGET[i].re
            const got = psi[i].re
            const off = Math.abs(got - want) > 0.05
            return (
              <tr key={k}>
                <th scope="row">{k}</th>
                <td className="is-key">{fmt4(psi[i])}</td>
                <td>{p[i].toFixed(2)}</td>
                <td className={off ? 'is-off' : ''}>{want.toFixed(2)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <div className="fig-prod-test">
        <p className="fig5-label">The test</p>
        <p className="fig-prod-sum">
          <span>α × δ</span>
          <b>{fmt4({ re: psi[0].re * psi[3].re, im: 0 })}</b>
          <span>−</span>
          <span>β × γ</span>
          <b>{fmt4({ re: psi[1].re * psi[2].re, im: 0 })}</b>
          <span>=</span>
          <b className="is-result">{fmt4(cross)}</b>
        </p>
        <SettledReadout
          text={`Probabilities ${KETS.map((k, i) => `${k} ${p[i].toFixed(2)}`).join(', ')}. Alpha delta minus beta gamma is ${fmt4(cross)}.`}
        />
        <p className="fig5-note">
          Φ+ needs this to be <b>0.50</b>. A product state always gives exactly
          0, at every setting of both dials, which is what "cannot be factored"
          means in one line of arithmetic.
        </p>
      </div>

      <p className={`fig5-verdict${close ? ' is-warn' : ''}`}>
        {close
          ? 'This is as close as a product state gets. The |00⟩ and |11⟩ amplitudes cannot both pass 0.50, and the middle two are not zero. Raising one pair always raises the other, because α × δ always equals β × γ.'
          : 'Try to make the |00⟩ and |11⟩ amplitudes 0.71 while the middle two stay at 0. Then check the number at the bottom and see why you cannot.'}
      </p>
    </div>
  )
}
