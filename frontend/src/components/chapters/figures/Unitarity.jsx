import { useState } from 'react'
import { c, abs2 } from './gateMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — what a gate that was not unitary would actually do.
 *
 * Unitarity is normally asserted, as U†U = I, and then justified by a phrase
 * about preserving inner products, which tells a beginner nothing, because
 * they have no picture of what it would look like for the rule to be broken.
 *
 * Here they get one. The reader is handed a made-up gate that simply shrinks
 * the |1⟩ amplitude by a factor of their choosing, which is the most innocent
 * looking illegal operation there is. At any setting other than 1 the two
 * probabilities stop adding to 1, and the readout says what that means in
 * words: some fraction of the time, the qubit returns no answer at all.
 *
 * The second half is the other consequence. At k = 0 every input collapses to
 * the same output, so nothing can be run backwards. That is the same
 * information loss the classical AND gate has, and it is why AND has no
 * single-qubit quantum counterpart.
 */

export default function Unitarity() {
  const [k, setK] = useState(0.5)

  // The input is fixed at |+⟩. Varying both the input and the illegal factor
  // would let a reader wander into a case where the total happens to come back
  // to 1 for the wrong reason.
  const a = c(1 / Math.SQRT2)
  const b = c(k / Math.SQRT2)

  const p0 = abs2(a)
  const p1 = abs2(b)
  const total = p0 + p1
  const legal = Math.abs(total - 1) < 0.005
  const lost = Math.max(0, 1 - total)
  const pct = (v) => (v * 100).toFixed(0)

  return (
    <div className="fig-un">
      <p className="fig-un-lead">
        Here is a gate that is not allowed. It leaves the |0⟩ amplitude alone
        and multiplies the |1⟩ amplitude by <b>k</b>. Nothing about it looks
        dangerous.
      </p>

      <div className="fig-un-matrix">
        <span className="fig-un-grid" role="img" aria-label="The illegal gate as a matrix">
          <b>1</b><b>0</b>
          <b>0</b><b>{k.toFixed(2)}</b>
        </span>
        <span className="fig-un-times">applied to |+⟩</span>
      </div>

      <label className="fig-un-slider">
        <span>
          k = <b>{k.toFixed(2)}</b>
        </span>
        <input
          type="range"
          min="0"
          max="1.4"
          step="0.01"
          value={k}
          onChange={(e) => setK(Number(e.target.value))}
          aria-label="Scaling factor k"
          aria-valuetext={`k ${k.toFixed(2)}`}
        />
      </label>

      <div className="fig-un-meter">
        <div className="fig-un-meter-track">
          <span
            className={`fig-un-meter-fill${legal ? ' is-legal' : ''}`}
            style={{ width: `${(Math.min(total, 1.4) / 1.4) * 100}%` }}
          />
          <span className="fig-un-meter-mark" style={{ left: `${(1 / 1.4) * 100}%` }} />
        </div>
        <p className="fig-un-meter-read">
          P(0) + P(1) = {p0.toFixed(2)} + {p1.toFixed(2)} = <b>{total.toFixed(2)}</b>
        </p>
      </div>
      <SettledReadout text={`P(0) plus P(1) is ${total.toFixed(2)}. ${legal ? 'Legal: this is the identity.' : 'Not a legal gate.'}`} />

      <p className={`fig-un-verdict${legal ? ' is-legal' : ''}`}>
        {legal
          ? 'At k = 1 this is the identity, and it is the only setting of the dial that describes anything real. Every legal gate must satisfy the same condition at every input, and that is what U†U = I says.'
          : total < 1
            ? `The two outcomes account for only ${pct(total)}% of the runs. On the other ${pct(lost)}% the measurement would return neither 0 nor 1, and there is no such outcome to return.`
            : `The two outcomes account for ${pct(total)}% of the runs, which is worse. The probabilities would add to more than 1, which describes no experiment that could ever be run.`}
      </p>

      <p className={`fig-un-lossy${k < 0.02 ? ' is-lossy' : ''}`}>
        {k < 0.02
          ? 'And at k = 0 there is a second failure. |+⟩ and |−⟩ now both come out as exactly 0.71 |0⟩, so no rule could ever tell you which one went in. The operation destroys information, exactly as a classical AND gate does, and that is the deeper reason it is banned.'
          : 'Drag all the way down to k = 0 for the second thing that goes wrong.'}
      </p>
    </div>
  )
}
