import { useState } from 'react'
import { cx, quarterTurns, abs, fmt, fmtC } from '../../../lib/toolkit/complexNumbers.js'
import { CxAxes, CxArrow } from './CxPlaneKit.jsx'
import { planeScale, svgStyle, SIZE } from './cxPlaneUtils.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - multiplying by i is a quarter turn.
 *
 * i(a + bi) = −b + ai. Press the button and the arrow turns 90° about the
 * origin and keeps its length; four presses bring it home, because i⁴ = 1.
 */

const R = 4
const POWERS = ['z', 'iz', 'i²z', 'i³z']

export default function CxTimesI() {
  const [a, setA] = useState(3)
  const [b, setB] = useState(2)
  const [k, setK] = useState(0)
  const turns = quarterTurns(cx(a, b))
  const now = turns[k]
  const { x, y } = planeScale(R)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        {[['Real part a', a, setA], ['Imaginary part b', b, setB]].map(([label, v, set]) => (
          <label key={label} className="fig-dm-slider">
            <span>{label}</span>
            <input type="range" min="-3" max="3" step="1" value={v} onChange={(e) => { set(Number(e.target.value)); setK(0) }}
              aria-label={label} aria-valuetext={fmt(v, 0)} />
            <b>{fmt(v, 0)}</b>
          </label>
        ))}
      </div>
      <div className="fig-dm-row">
        <button type="button" className="fig-dm-chip" onClick={() => setK((n) => (n + 1) % 4)}>
          Multiply by i
        </button>
        <span className="fig-dm-note">Presses: <b>{k}</b> of 4</span>
      </div>

      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} style={svgStyle()} role="img"
        aria-label={`${POWERS[k]} is ${fmtC(now, 0)}, the arrow z turned ${k * 90} degrees.`}>
        <CxAxes R={R} />
        <circle cx={x(0)} cy={y(0)} r={abs(now) * planeScale(R).u} fill="none" stroke="var(--border)" strokeDasharray="2 3" />
        {turns.slice(0, k).map((t, i) => (
          <CxArrow key={POWERS[i]} R={R} to={t} color="var(--text-muted)" width={1.2} dashed label={POWERS[i]} />
        ))}
        <CxArrow R={R} to={now} dot label={POWERS[k]} />
      </svg>

      <p className="fig-dm-readout">
        <span>{POWERS[k]} = <b>{fmtC(now, 0)}</b></span>
        <span>Length <b>{fmt(abs(now), 3)}</b>, unchanged</span>
      </p>
      <SettledReadout text={`${POWERS[k]} is ${fmtC(now, 0)}.`} />
    </div>
  )
}
