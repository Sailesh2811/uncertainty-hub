import { useState } from 'react'
import { homodyne, dbRelShot, rFromDb, deg, fmt } from '../../../lib/sensing/photodetection.js'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { svgStyle, scales, path } from './deShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - homodyne noise against the local oscillator phase θ.
 *
 * The curve is the variance of x_θ relative to the shot-noise level, in dB,
 * as θ sweeps from 0° to 180°. The dashed line at 0 dB is the vacuum: what
 * the detector reads with the signal blocked. A coherent state sits on it at
 * every θ (only its mean moves), thermal light sits above it, and 10 dB of
 * squeezing dips to −10 dB at θ = 0 and rises to +10 dB at 90°. Efficiency η
 * pulls the whole curve toward 0 dB.
 */

const STATES = [
  { value: 'vacuum', label: 'Vacuum' },
  { value: 'coherent', label: 'Coherent, α = 2' },
  { value: 'squeezed', label: 'Squeezed, 10 dB' },
  { value: 'thermal', label: 'Thermal, n̄ = 1' },
]

const stateOf = (id) => ({
  vacuum: { kind: 'vacuum' },
  coherent: { kind: 'coherent', alpha: 2, phase: 0 },
  squeezed: { kind: 'squeezed', r: rFromDb(10) },
  thermal: { kind: 'thermal', nbar: 1 },
}[id])

const W = 300
const H = 160

export default function QdHomodyne() {
  const [id, setId] = useState('squeezed')
  const [eta, setEta] = useState(1)
  const [th, setTh] = useState(0)
  const st = stateOf(id)
  const s = scales({ W, H, padL: 32, x0: 0, x1: 180, y0: -12, y1: 12 })
  const at = homodyne(st, deg(th), eta)
  const db = dbRelShot(at.variance)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Signal state" options={STATES} value={id} onChange={setId} />
        <OsSlider label="θ" value={th} min={0} max={180} step={5} onChange={setTh} aria="Local oscillator phase theta" show={(v) => `${v}°`} valueText={`${th} degrees`} />
        <OsSlider label="η" value={eta} min={0.5} max={1} step={0.05} onChange={setEta} aria="Detection efficiency eta" show={(v) => v.toFixed(2)} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Noise relative to shot noise against phase. At ${th} degrees: ${fmt(db, 2)} dB.`}>
        <Axes s={s} xTicks={[0, 45, 90, 135, 180]} yTicks={[-10, 0, 10]} fmtX={(t) => `${t}°`}
          fmtY={(t) => (t < 0 ? `−${-t}` : `${t}`)} xLabel="θ" yLabel="dB vs shot noise" />
        <line x1={s.left} y1={s.sy(0)} x2={s.right} y2={s.sy(0)} stroke="var(--text-muted)" strokeDasharray="4 3" />
        <path d={path((t) => dbRelShot(homodyne(st, deg(t), eta).variance), 0, 180, s.sx, s.sy, 180, -12, 12)}
          fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={s.sx(th)} cy={s.sy(Math.max(-12, Math.min(12, db)))} r="4" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Variance of x<sub>θ</sub>: <b>{at.variance.toFixed(3)}</b></span>
        <span>Noise vs shot noise: <b>{fmt(db, 2)} dB</b></span>
        <span>Mean of x<sub>θ</sub>: <b>{fmt(at.mean, 3)}</b></span>
      </p>
      <SettledReadout text={`${id}, theta ${th} degrees, efficiency ${eta.toFixed(2)}: ${fmt(db, 2)} dB relative to shot noise.`} />
    </div>
  )
}
