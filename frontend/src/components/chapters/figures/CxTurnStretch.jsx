import { useState } from 'react'
import { fromPolar, mul, abs, argDeg, fmt, fmtC, fmtDeg } from '../../../lib/toolkit/complexNumbers.js'
import { CxAxes, CxArrow } from './CxPlaneKit.jsx'
import { svgStyle, SIZE } from './cxPlaneUtils.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - multiplication is a turn and a stretch.
 *
 * Set z = r₁e^{iθ₁} and w = r₂e^{iθ₂} by length and angle. The product zw
 * has length r₁r₂ and angle θ₁ + θ₂. The product itself is computed by FOIL
 * in Cartesian form, so the figure checks the rule rather than assuming it.
 */

const R = 6.5

function Slider({ label, value, min, max, step, onChange, unit = '' }) {
  return (
    <label className="fig-dm-slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={`${value}${unit === '°' ? ' degrees' : ''}`} />
      <b>{step < 1 ? value.toFixed(1) : value}{unit}</b>
    </label>
  )
}

export default function CxTurnStretch() {
  const [r1, setR1] = useState(2)
  const [t1, setT1] = useState(30)
  const [r2, setR2] = useState(1.5)
  const [t2, setT2] = useState(60)
  const z = fromPolar(r1, t1)
  const w = fromPolar(r2, t2)
  const p = mul(z, w)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Slider label="Length of z" value={r1} min={0.5} max={2.5} step={0.5} onChange={setR1} />
        <Slider label="Angle of z" value={t1} min={-180} max={180} step={15} onChange={setT1} unit="°" />
        <Slider label="Length of w" value={r2} min={0.5} max={2.5} step={0.5} onChange={setR2} />
        <Slider label="Angle of w" value={t2} min={-180} max={180} step={15} onChange={setT2} unit="°" />
      </div>

      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} style={svgStyle()} role="img"
        aria-label={`z has length ${r1} and angle ${t1} degrees, w has length ${r2} and angle ${t2} degrees. Their product ${fmtC(p)} has length ${fmt(abs(p))} and angle ${fmtDeg(argDeg(p))}.`}>
        <CxAxes R={R} />
        <CxArrow R={R} to={z} color="var(--text-secondary)" width={1.5} label="z" />
        <CxArrow R={R} to={w} color="var(--text-secondary)" width={1.5} dashed label="w" />
        <CxArrow R={R} to={p} width={2.4} dot label="zw" />
      </svg>

      <p className="fig-dm-readout">
        <span>zw = <b>{fmtC(p)}</b></span>
        <span>|zw| = <b>{fmt(abs(p))}</b> = {r1.toFixed(1)} × {(r2).toFixed(1)}</span>
        <span>angle = <b>{abs(p) ? fmtDeg(argDeg(p)) : 'undefined'}</b> from {fmt(t1, 0)}° + {fmt(t2, 0)}°</span>
      </p>
      <SettledReadout text={`The product is ${fmtC(p)}, length ${fmt(abs(p))}, angle ${fmtDeg(argDeg(p))}.`} />
    </div>
  )
}
