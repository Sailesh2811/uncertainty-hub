import { useState } from 'react'
import { cx, fromPolar, add, interference, equalInterference, fmt, fmtC } from '../../../lib/toolkit/complexNumbers.js'
import { CxAxes, CxArrow } from './CxPlaneKit.jsx'
import { svgStyle, SIZE } from './cxPlaneUtils.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - two arrows add, and the sum can vanish.
 *
 * z₁ = r points along the real axis; z₂ has the same length r and points at
 * angle Δ. Drawn tip to tail, the sum z₁ + z₂ is the dashed arrow from the
 * origin. Its squared length runs from 4r² (Δ = 0°) to 0 (Δ = 180°), and
 * equals 2r²(1 + cos Δ). That swing is interference.
 */

const R = 2.2
const MARKS = [0, 90, 120, 180]

function verdict(I2, r) {
  const top = 4 * r * r
  const mid = 2 * r * r
  if (I2 < 1e-9) return 'The arrows cancel completely.'
  if (I2 > top - 1e-9) return 'The arrows line up: the largest sum.'
  if (Math.abs(I2 - mid) < 1e-9) return 'At right angles: |z₁|² + |z₂|², no cross term.'
  return I2 > mid ? 'They reinforce: more than |z₁|² + |z₂|².' : 'They partly cancel: less than |z₁|² + |z₂|².'
}

export default function CxInterference() {
  const [r, setR] = useState(1)
  const [delta, setDelta] = useState(120)
  const z1 = cx(r, 0)
  const z2 = fromPolar(r, delta)
  const s = add(z1, z2)
  const I2 = interference(z1, z2)
  const top = 4 * r * r

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Length r</span>
          <input type="range" min="0.5" max="1" step="0.1" value={r} onChange={(e) => setR(Number(e.target.value))}
            aria-label="Length r" aria-valuetext={r.toFixed(1)} />
          <b>{r.toFixed(1)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Angle between Δ</span>
          <input type="range" min="0" max="360" step="5" value={delta} onChange={(e) => setDelta(Number(e.target.value))}
            aria-label="Angle between the arrows" aria-valuetext={`${delta} degrees`} />
          <b>{delta}°</b>
        </label>
      </div>
      <div className="fig-dm-row" role="group" aria-label="Angle presets">
        {MARKS.map((m) => (
          <button key={m} type="button" aria-pressed={delta === m} className={`fig-dm-chip${delta === m ? ' is-on' : ''}`} onClick={() => setDelta(m)}>
            {m}°
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} style={svgStyle('15rem')} role="img"
        aria-label={`Two arrows of length ${r.toFixed(1)}, ${delta} degrees apart, added tip to tail. The sum is ${fmtC(s)} and its squared length is ${fmt(I2)}.`}>
        <CxAxes R={R} ticks={false} />
        <CxArrow R={R} to={z1} label="z₁" />
        <CxArrow R={R} from={z1} to={s} color="var(--text-secondary)" label="z₂" />
        <CxArrow R={R} to={s} color="var(--text-primary)" width={1.6} dashed dot />
      </svg>

      <div className="fig-dm-eigs">
        <div className="fig-dm-eig">
          <span className="fig-dm-eig-key">|z₁ + z₂|² of {fmt(top, 2)}</span>
          <span className="fig-dm-eig-track">
            <span className="fig-dm-eig-fill" style={{ width: `${top ? (I2 / top) * 100 : 0}%`, left: 0 }} />
          </span>
          <b>{fmt(I2)}</b>
        </div>
      </div>

      <p className="fig-dm-readout">
        <span>z₁ + z₂ = <b>{fmtC(s)}</b></span>
        <span>|z₁ + z₂|² = 2r²(1 + cos Δ) = <b>{fmt(equalInterference(r, delta))}</b></span>
        <span>{verdict(I2, r)}</span>
      </p>
      <SettledReadout text={`Angle ${delta} degrees: the squared length of the sum is ${fmt(I2)} out of a possible ${fmt(top, 2)}.`} />
    </div>
  )
}
