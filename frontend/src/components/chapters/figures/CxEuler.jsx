import { useState } from 'react'
import { expi, fmt, fmtC } from '../../../lib/toolkit/complexNumbers.js'
import { CxAxes, CxArrow } from './CxPlaneKit.jsx'
import { planeScale, svgStyle, SIZE } from './cxPlaneUtils.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - e^{iθ} on the unit circle.
 *
 * As θ runs from 0° to 360°, e^{iθ} = cos θ + i sin θ walks once round the
 * circle of radius 1. Its shadow on the real axis is cos θ and on the
 * imaginary axis sin θ. The chips jump to the four landmarks, including
 * e^{i180°} = −1.
 */

const R = 1.4
const MARKS = [
  { t: 0, label: '0°' },
  { t: 90, label: '90°' },
  { t: 180, label: '180°' },
  { t: 270, label: '270°' },
]

export default function CxEuler() {
  const [t, setT] = useState(60)
  const e = expi(t)
  const { x, y } = planeScale(R)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Angle θ</span>
          <input type="range" min="0" max="360" step="5" value={t} onChange={(ev) => setT(Number(ev.target.value))}
            aria-label="Angle theta" aria-valuetext={`${t} degrees`} />
          <b>{t}°</b>
        </label>
      </div>
      <div className="fig-dm-row" role="group" aria-label="Landmark angles">
        {MARKS.map((m) => (
          <button key={m.t} type="button" aria-pressed={t === m.t} className={`fig-dm-chip${t === m.t ? ' is-on' : ''}`} onClick={() => setT(m.t)}>
            {m.label}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} style={svgStyle()} role="img"
        aria-label={`e to the i ${t} degrees is ${fmtC(e)}: cos theta ${fmt(e.re)}, sin theta ${fmt(e.im)}. It lies on the unit circle.`}>
        <CxAxes R={R} unitCircle ticks={false} />
        <text x={x(1) + 3} y={y(0) + 11} fontSize="8" fill="var(--text-muted)">1</text>
        <text x={x(0) + 4} y={y(1) - 3} fontSize="8" fill="var(--text-muted)">i</text>
        <line x1={x(e.re)} y1={y(e.im)} x2={x(e.re)} y2={y(0)} stroke="var(--text-secondary)" strokeDasharray="3 2" />
        <line x1={x(0)} y1={y(0)} x2={x(e.re)} y2={y(0)} stroke="var(--text-secondary)" strokeWidth="3" />
        <text x={x(e.re / 2)} y={y(0) + (e.im >= 0 ? 12 : -5)} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">cos θ</text>
        <line x1={x(e.re)} y1={y(0)} x2={x(e.re)} y2={y(e.im)} stroke="var(--text-secondary)" strokeWidth="3" />
        <text x={x(e.re) + (e.re >= 0 ? 4 : -4)} y={y(e.im / 2)} fontSize="9" textAnchor={e.re >= 0 ? 'start' : 'end'} fill="var(--text-secondary)">sin θ</text>
        <CxArrow R={R} to={e} dot />
        <text x={x(e.re * 1.18)} y={y(e.im * 1.18) + 3} fontSize="10" textAnchor="middle" fill="var(--ch-accent-text)" fontFamily="var(--font-mono)">e<tspan dy="-4" fontSize="7">iθ</tspan></text>
      </svg>

      <p className="fig-dm-readout">
        <span>e<sup>iθ</sup> = <b>{fmtC(e)}</b></span>
        <span>cos θ = <b>{fmt(e.re)}</b></span>
        <span>sin θ = <b>{fmt(e.im)}</b></span>
        <span>|e<sup>iθ</sup>| = <b>{fmt(Math.hypot(e.re, e.im))}</b></span>
      </p>
      <SettledReadout text={`theta ${t} degrees: e to the i theta is ${fmtC(e)}.`} />
    </div>
  )
}
