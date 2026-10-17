import { useState } from 'react'

/**
 * Fig. — the whole sandwich as one curve, with the named gates marked on it.
 *
 * The previous figure showed why the answer comes out the way it does at one
 * setting. This one shows the shape of the answer across every setting at
 * once, which is the thing worth carrying away: P(0) = cos²(φ/2), a smooth
 * sweep from certain 0 to certain 1 and back.
 *
 * The tick marks are chapter 2's gates. T is an eighth of a turn, S a quarter,
 * Z a half, and dropping them onto this axis is what connects the two
 * chapters: the gate a reader met as a matrix with an i in it now has a
 * visible job, which is to choose a point on this curve. The flat line at 0.5
 * is what any classical version of the same experiment gives, drawn on the
 * same axes so the two are compared rather than described.
 */

const W = 620
const H = 210
const PAD = { l: 46, r: 34, t: 14, b: 34 }

const MARKS = [
  { deg: 0, label: 'nothing' },
  { deg: 45, label: 'T' },
  { deg: 90, label: 'S' },
  { deg: 180, label: 'Z' },
  { deg: 270, label: 'S†' },
  { deg: 360, label: 'nothing' },
]

const x = (deg) => PAD.l + (deg / 360) * (W - PAD.l - PAD.r)
const y = (p) => PAD.t + (1 - p) * (H - PAD.t - PAD.b)

function curve(f) {
  const pts = []
  for (let d = 0; d <= 360; d += 3) pts.push(`${x(d).toFixed(1)},${y(f(d)).toFixed(1)}`)
  return pts.join(' ')
}

const p0of = (deg) => Math.cos(((deg * Math.PI) / 180) / 2) ** 2

export default function PhaseCurve() {
  const [deg, setDeg] = useState(120)
  const p0 = p0of(deg)
  const p1 = 1 - p0

  return (
    <div className="fig3-panel fig-curve">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`P(0) against phase, currently ${p0.toFixed(2)} at ${deg} degrees`}>
        {[0, 0.5, 1].map((p) => (
          <g key={p}>
            <line className="fig3-axis is-faint" x1={PAD.l} y1={y(p)} x2={W - PAD.r} y2={y(p)} />
            <text className="fig3-axis-label" x={PAD.l - 8} y={y(p) + 4} textAnchor="end">
              {p.toFixed(1)}
            </text>
          </g>
        ))}

        {MARKS.map((m) => (
          <g key={`${m.deg}-${m.label}`}>
            <line className="fig-curve-tick" x1={x(m.deg)} y1={y(0)} x2={x(m.deg)} y2={y(0) + 5} />
            <text className="fig3-axis-label" x={x(m.deg)} y={y(0) + 17} textAnchor="middle">
              {m.deg}°
            </text>
            <text className="fig-curve-gate" x={x(m.deg)} y={y(0) + 29} textAnchor="middle">
              {m.label}
            </text>
          </g>
        ))}

        <polyline className="fig-curve-flat" points={curve(() => 0.5)} />
        <polyline className="fig-curve-p1" points={curve((d) => 1 - p0of(d))} />
        <polyline className="fig-curve-p0" points={curve(p0of)} />

        <line className="fig-curve-cursor" x1={x(deg)} y1={PAD.t} x2={x(deg)} y2={y(0)} />
        <circle className="fig-curve-dot" cx={x(deg)} cy={y(p0)} r="5" />
        <circle className="fig-curve-dot is-alt" cx={x(deg)} cy={y(p1)} r="4" />
      </svg>

      <div className="fig-curve-legend">
        <span className="fig-curve-key is-p0">P(0) = cos²(φ/2)</span>
        <span className="fig-curve-key is-p1">P(1) = sin²(φ/2)</span>
        <span className="fig-curve-key is-flat">any classical version, at every φ</span>
      </div>

      <label className="fig3-slider">
        <span>
          φ = <b>{deg}°</b>, giving P(0) = <b>{p0.toFixed(3)}</b> and P(1) = <b>{p1.toFixed(3)}</b>
        </span>
        <input
          type="range"
          min="0"
          max="360"
          step="1"
          value={deg}
          onChange={(e) => setDeg(Number(e.target.value))}
          aria-valuetext={`phi ${deg} degrees, P(0) ${p0.toFixed(3)}, P(1) ${p1.toFixed(3)}`}
        />
      </label>

      <div className="fig3-stops">
        {MARKS.filter((m) => m.label !== 'nothing').map((m) => (
          <button
            key={m.label}
            type="button"
            className={`fig3-chip${deg === m.deg ? ' is-active' : ''}`}
            onClick={() => setDeg(m.deg)}
          >
            {m.label} at {m.deg}°
          </button>
        ))}
      </div>

      <p className="fig3-verdict">
        The curve touches 1 and 0, so this circuit can be made certain. The flat
        line never leaves 0.5, so the classical version never can. Larger
        quantum algorithms make the same kind of choice: where on a curve like
        this each answer should land.
      </p>
    </div>
  )
}
