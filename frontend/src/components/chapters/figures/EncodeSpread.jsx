import { useState } from 'react'
import { DATA_QUBITS, copyMarginal, encodedState, marginalLengths } from './qec.js'

/**
 * Fig. - what the encoder actually does, measured one qubit at a time.
 *
 * Two CNOTs turn a|0> + b|1> into a|000> + b|111>, and almost every short
 * account calls that "spreading the qubit over three". A reader is entitled to
 * ask how that differs from the copy the previous part just ruled out.
 *
 * The difference is visible in the reduced state of a single physical qubit,
 * which is what this figure reads off the engine. If the encoder had made
 * three copies, each qubit would hold a|0> + b|1> and its Bloch vector would
 * have length 1. It does not. The vector has length |cos theta|, so at the
 * equator, where the logical state carries the most quantum information, each
 * physical qubit on its own is a fair coin and carries none of it.
 *
 * The two amplitudes and the three bars are read from separate quantities of
 * the same run, so a reader can see the total information sitting in the
 * correlations rather than in the parts.
 */

export default function EncodeSpread() {
  const [theta, setTheta] = useState(Math.PI / 2)

  const states = encodedState(theta)
  const lengths = marginalLengths(theta)
  const equator = lengths[0] < 0.05

  return (
    <div className="fig12-panel fig-qec-encode">
      <label className="fig12-slider">
        <span>logical state: theta = <b>{((theta * 180) / Math.PI).toFixed(0)} degrees</b></span>
        <input
          type="range"
          min="0"
          max={Math.PI.toFixed(3)}
          step="0.01"
          value={theta}
          onChange={(e) => setTheta(Number(e.target.value))}
          aria-valuetext={`theta ${((theta * 180) / Math.PI).toFixed(0)} degrees, Bloch length per qubit ${lengths[0].toFixed(3)}`}
        />
      </label>

      <p className="fig12-label">The encoded register, as amplitudes.</p>
      <ul className="fig-qec-bars">
        {states.map((s) => (
          <li key={s.label} className="is-live">
            <span className="fig-qec-bar-key">|{s.label}&gt;</span>
            <span className="fig-qec-bar-track">
              <span className="fig-qec-bar-fill" style={{ width: `${Math.abs(s.amp) * 100}%` }} />
            </span>
            <span className="fig-qec-bar-val">{s.amp.toFixed(3)}</span>
            <span className="fig-qec-bar-name">probability {s.prob.toFixed(3)}</span>
          </li>
        ))}
      </ul>

      <p className="fig12-label">
        How much state each physical qubit has <b>on its own</b>. A copy would
        give every one of them {copyMarginal().toFixed(3)}.
      </p>
      <ul className="fig-qec-bars">
        {DATA_QUBITS.map((q) => (
          <li key={q} className="is-live">
            <span className="fig-qec-bar-key">q{q}</span>
            <span className="fig-qec-bar-track">
              <span className="fig-qec-bar-ghost" />
              <span
                className={`fig-qec-bar-fill${lengths[q] < 0.05 ? ' is-empty' : ''}`}
                style={{ width: `${lengths[q] * 100}%` }}
              />
            </span>
            <span className="fig-qec-bar-val">{lengths[q].toFixed(3)}</span>
            <span className="fig-qec-bar-name">
              {lengths[q] < 0.05 ? 'nothing at all' : 'partly its own'}
            </span>
          </li>
        ))}
      </ul>

      <dl className="fig12-readout">
        <div>
          <dt>Bloch length per qubit</dt>
          <dd className={equator ? 'is-key' : ''}>{lengths[0].toFixed(4)}</dd>
        </div>
        <div>
          <dt>A copy would give</dt>
          <dd>1.0000</dd>
        </div>
        <div>
          <dt>Basis states with amplitude</dt>
          <dd>{states.length} of 8</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${equator ? ' is-on' : ''}`}>
        {equator
          ? 'At the equator every physical qubit is a fair coin. The logical state is entirely in how the three agree with each other, and not at all in any one of them.'
          : 'Away from the equator each qubit leans the way the logical state does, but never all the way. The bar reaches 1 only at theta = 0 and 180, where the state is classical and there is nothing quantum to protect.'}
      </p>

      <p className="fig12-note">
        The two bars at the top are the only amplitudes in the register: the
        other six basis states are empty. That is what makes correction
        possible. |000&gt; and |111&gt; are three bit flips apart, so a single
        flip lands somewhere that neither of them could have reached, and the
        code can tell which one it came from without asking what a or b were.
      </p>
    </div>
  )
}
