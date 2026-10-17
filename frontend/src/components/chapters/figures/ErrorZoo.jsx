import { useState } from 'react'
import { AXES, PAULIS, rotationWeights } from './qec.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - every error there is, written on four bars.
 *
 * The objection a reader raises first is that errors are continuous. A qubit
 * does not flip; it drifts, by a fraction of a degree, about whatever axis the
 * hardware's imperfection happens to point along. A lookup table of four
 * discrete cases looks hopeless against that.
 *
 * The answer is algebra before it is anything else. Any 2x2 matrix is a
 * combination of I, X, Y and Z, so a rotation by eps about any axis at all is
 * a weighted sum of exactly four things. This figure is that identity, made
 * draggable: pick an axis, drag the angle, and watch the weights. They always
 * add to one, and at eps = 0 all of it sits on I.
 *
 * What the figure deliberately does not yet say is why those weights are
 * probabilities. That needs the syndrome measurement, and it is part 05. Here
 * the claim is only that the list is complete.
 */

export default function ErrorZoo() {
  const [axis, setAxis] = useState('x')
  const [eps, setEps] = useState(0.35)

  const weights = rotationWeights(eps, axis)
  const total = PAULIS.reduce((sum, p) => sum + weights[p.id], 0)
  const degrees = (eps * 180) / Math.PI

  return (
    <div className="fig12-panel fig-qec-zoo">
      <div className="fig12-chips" role="group" aria-label="Which axis the error rotates about">
        {AXES.map((a) => (
          <button
            key={a.id}
            type="button"
            className={`fig12-chip${a.id === axis ? ' is-active' : ''}`}
            onClick={() => setAxis(a.id)}
          >
            {a.label}
          </button>
        ))}
      </div>

      <label className="fig12-slider">
        <span>
          rotation eps = <b>{degrees.toFixed(0)} degrees</b>
          {eps < 0.15 ? ' (a good gate)' : eps > 2.9 ? ' (a complete flip)' : ''}
        </span>
        <input
          type="range"
          min="0"
          max={Math.PI.toFixed(3)}
          step="0.01"
          value={eps}
          onChange={(e) => setEps(Number(e.target.value))}
          aria-valuetext={`epsilon ${degrees.toFixed(0)} degrees`}
        />
      </label>

      <ul className="fig-qec-bars">
        {PAULIS.map((p) => {
          const w = weights[p.id]
          return (
            <li key={p.id} className={w > 0.001 ? 'is-live' : ''}>
              <span className="fig-qec-bar-key">{p.label}</span>
              <span className="fig-qec-bar-track">
                <span
                  className={`fig-qec-bar-fill${p.id === 'I' ? ' is-idle' : ''}`}
                  style={{ width: `${Math.max(w * 100, w > 0.0005 ? 0.6 : 0)}%` }}
                />
              </span>
              <span className="fig-qec-bar-val">{w < 0.0005 ? '0' : w.toFixed(4)}</span>
              <span className="fig-qec-bar-name">{p.name}</span>
            </li>
          )
        })}
      </ul>
      <SettledReadout text={`Weights: ${PAULIS.map((p) => `${p.label} ${weights[p.id] < 0.0005 ? '0' : weights[p.id].toFixed(4)}`).join(', ')}`} />

      <dl className="fig12-readout">
        <div>
          <dt>Weights add to</dt>
          <dd className="is-key">{total.toFixed(6)}</dd>
        </div>
        <div>
          <dt>Weight left on I</dt>
          <dd>{weights.I.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Kinds of damage in the list</dt>
          <dd>4, for any axis and any angle</dd>
        </div>
      </dl>

      <p className="fig12-note">
        The bars never leave these four rows, whatever axis you pick. A tilted
        axis puts weight on three of them at once, which is what a real
        imperfection does, and it is still a combination of the same four
        operators. <b>{PAULIS.find((p) => p.id === 'Y').effect}</b> So a code
        that handles X and Z has handled everything, and the list of cases a
        correction table has to hold is four long rather than infinite.
      </p>
    </div>
  )
}
