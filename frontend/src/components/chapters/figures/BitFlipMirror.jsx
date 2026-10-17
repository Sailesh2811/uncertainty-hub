import { useState } from 'react'
import { applyChannel, NAMED_STATES, probZero } from './noise.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the mirror image of the previous figure.
 *
 * Bit flip on |0>. Now the X basis is the one that never moves and the Z
 * basis is the one that does. Each channel shrinks a different pair of Bloch
 * axes, and the blind basis for one is the loud basis for the other.
 *
 * Set the slider to zero to confirm both bases start at 50/50 in the X basis
 * and 100/0 in the Z basis, since |0> is an eigenstate of Z. Push the slider
 * up and the Z bars move linearly toward 50/50 while the X bars stay put.
 */

function Bars({ label, p0 }) {
  const p1 = 1 - p0
  return (
    <div className="fig-nm-bars">
      <p className="fig-nm-bars-title">{label}</p>
      {[p0, p1].map((v, i) => (
        <div className="fig-nm-bar" key={i}>
          <span className="fig-nm-bar-key">{i}</span>
          <span className="fig-nm-bar-track">
            <span className="fig-nm-bar-fill" style={{ width: `${v * 100}%` }} />
          </span>
          <span className="fig-nm-bar-val">{v.toFixed(2)}</span>
        </div>
      ))}
    </div>
  )
}

export default function BitFlipMirror() {
  const [p, setP] = useState(0.5)
  const r = applyChannel('bit_flip', p, NAMED_STATES['|0>'])
  const pZ = probZero(r, 'Z')
  const pX = probZero(r, 'X')

  return (
    <div className="fig-nm-panel">
      <label className="fig-nm-slider">
        <span>Bit-flip probability on |0⟩</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={p}
          onChange={(e) => setP(Number(e.target.value))}
          aria-label="Bit flip probability"
          aria-valuetext={`p ${p.toFixed(2)}`}
        />
        <b>{p.toFixed(2)}</b>
      </label>

      <div className="fig-nm-two">
        <Bars label="Z basis (0 vs 1)" p0={pZ} />
        <Bars label="X basis (+ vs −)" p0={pX} />
      </div>
      <SettledReadout text={`Z basis P(0) ${pZ.toFixed(2)}, X basis P(plus) ${pX.toFixed(2)}`} />

      <p className="fig-nm-note">
        Now it is the Z basis that moves: P(0) falls from 1 toward 0.5. The X
        basis holds at <b>{pX.toFixed(2)}</b>, because bit flip leaves rx alone
        and rx was already zero for |0⟩. Each channel is blind in one basis
        and loud in the other.
      </p>
    </div>
  )
}
