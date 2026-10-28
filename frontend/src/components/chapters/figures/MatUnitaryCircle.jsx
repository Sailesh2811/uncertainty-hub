import { useState } from 'react'
import { H, Z, X, STRETCH, SHEAR, rotation, applyReal, isUnitary, fmt } from '../../../lib/toolkit/matricesAndOperators.js'
import MatPlane from './MatPlane.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a unitary keeps every arrow on the circle.
 *
 * The dashed circle is every real unit arrow (cos θ, sin θ). The shaded
 * shape is where a matrix sends all of them. For the unitaries (a turn by
 * 30°, H, X, Z) the shape is the circle again, so every length stays 1. A
 * stretch and a shear are not unitary: the circle becomes an ellipse and
 * lengths change.
 */

const MATS = {
  'Turn 30°': rotation(30),
  H,
  X,
  Z,
  Stretch: STRETCH,
  Shear: SHEAR,
}

export default function MatUnitaryCircle() {
  const [m, setM] = useState('Turn 30°')
  const [theta, setTheta] = useState(60)
  const A = MATS[m]
  const t = (theta * Math.PI) / 180
  const v = [Math.cos(t), Math.sin(t)]
  const out = applyReal(A, v)
  const len = Math.hypot(...out)
  const unitary = isUnitary(A)
  const text = `${m}: input length 1.000, output length ${fmt(len)}. ${unitary ? 'Unitary: every length is kept.' : 'Not unitary: lengths change.'}`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Matrix">
          {Object.keys(MATS).map((k) => (
            <button key={k} type="button" className={`fig-dm-chip${m === k ? ' is-on' : ''}`} aria-pressed={m === k} onClick={() => setM(k)}>{k}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>Arrow angle θ</span>
          <input type="range" min="0" max="355" step="5" value={theta} onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="Arrow angle theta" aria-valuetext={`${theta} degrees`} />
          <b>{theta}°</b>
        </label>
      </div>
      <MatPlane
        image={(p) => applyReal(A, p)}
        arrows={[
          { to: v, color: 'var(--text-secondary)', name: 'v' },
          { to: out, color: 'var(--ch-accent)', name: 'Av' },
        ]}
        label={`The unit circle and its image under ${m}. ${text}`}
      />
      <p className="fig-dm-readout">
        <span>|v| = <b>1.000</b></span>
        <span>|Av| = <b>{fmt(len)}</b></span>
        <span>U†U = I: <b>{unitary ? 'yes' : 'no'}</b></span>
      </p>
      <SettledReadout text={text} />
    </div>
  )
}
