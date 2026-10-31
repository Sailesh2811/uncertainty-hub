import { useState } from 'react'
import { transmission } from '../../../lib/comm/links.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { num, sci } from './olShared.js'

/**
 * Fig. - why a quantum signal cannot be boosted along the way.
 *
 * Power relative to the launch, in dB, along 400 km of fibre at 0.2 dB/km.
 * The classical signal is restored by an amplifier every 80 km, so it saws
 * between 0 and −16 dB for ever. The quantum signal cannot be amplified, so
 * it falls in a straight line: 1% survives 100 km and 10⁻¹⁰ survives 500 km.
 */

const W = 300
const H = 150
const SPAN = 80
const ALPHA = 0.2

export default function OlQuantum() {
  const [len, setLen] = useState(100)
  const s = scales({ W, H, padL: 34, x0: 0, x1: 500, y0: -100, y1: 5 })
  let saw = ''
  for (let x = 0; x <= 500; x += 2) {
    const inSpan = x % SPAN
    const y = x > 0 && inSpan === 0 ? -SPAN * ALPHA : -inSpan * ALPHA
    saw += `${x ? 'L' : 'M'}${s.sx(x).toFixed(1)} ${s.sy(y).toFixed(1)}`
    if (x > 0 && inSpan === 0) saw += `L${s.sx(x).toFixed(1)} ${s.sy(0).toFixed(1)}`
  }
  const t = transmission(len)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Distance" value={len} min={10} max={500} step={10} onChange={setLen} aria="Distance in kilometres" show={(v) => `${v} km`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`After ${len} kilometres without amplifiers, ${sci(t, 1)} of the light is left.`}>
        <Axes s={s} xTicks={[0, 100, 200, 300, 400, 500]} yTicks={[0, -25, -50, -75, -100]} xLabel="distance (km)" yLabel="dB" fmtX={(v) => String(v)} fmtY={(v) => num(v, 0)} />
        <path d={saw} fill="none" stroke="var(--text-secondary)" strokeWidth="1.2" />
        <line x1={s.sx(0)} y1={s.sy(0)} x2={s.sx(500)} y2={s.sy(-100)} stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={s.sx(len)} cy={s.sy(-ALPHA * len)} r="3.5" fill="var(--signal)" />
        <text x={s.sx(495)} y={s.sy(-8)} fontSize="7" textAnchor="end" fill="var(--text-secondary)">classical, amplified every 80 km</text>
        <text x={s.sx(240)} y={s.sy(-60)} fontSize="7" fill="var(--text-secondary)">quantum, no amplifier</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Loss: <b>{num(ALPHA * len, 0)} dB</b></span>
        <span>Fraction left: <b>{sci(t, 1)}</b></span>
      </p>
    </div>
  )
}
