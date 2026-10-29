import { useState } from 'react'
import { angular, ramseyP1, ramseyEnvelope, echoEnvelope, t2Star } from '../../../lib/qm/openSystems.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - a Ramsey fringe, its envelope, and the echo envelope.
 *
 * T2 = 40 µs. The accent curve is P1 after π/2, wait t, π/2:
 * ½(1 + e^(−t/T2) e^(−σ²t²/2) cos Δt). Its upper envelope (cyan, solid) is
 * set by T2 and by σ, a static shot-to-shot spread of the detuning; the
 * dashed line is the echo envelope e^(−t/T2), which a refocusing π pulse
 * recovers. T2* is where the Ramsey envelope reaches 1/e.
 */

const T2 = 40
const W = 280
const H = 160
const TMAX = 60
const s = scales({ W, H, x0: 0, x1: TMAX, y0: 0, y1: 1 })

export default function OsRamsey() {
  const [df, setDf] = useState(100)
  const [sk, setSk] = useState(0)
  const delta = angular(df / 1000)
  const sigma = angular(sk / 1000)
  const star = t2Star(T2, sigma)
  const env = (t) => 0.5 * (1 + ramseyEnvelope(t, T2, sigma))
  const echo = (t) => 0.5 * (1 + echoEnvelope(t, T2))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Δ/2π (kHz)" value={df} min={0} max={200} step={10} onChange={setDf} aria="Detuning in kilohertz" />
        <OsSlider label="spread σ/2π (kHz)" value={sk} min={0} max={20} step={1} onChange={setSk} aria="Static detuning spread in kilohertz" />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Ramsey fringe with T2 40 microseconds, detuning ${df} kilohertz, spread ${sk} kilohertz. T2 star ${star.toFixed(1)} microseconds.`}>
        <Axes s={s} xTicks={[0, 20, 40, 60]} yTicks={[0, 0.5, 1]} xLabel="wait t (µs)" yLabel="P1" />
        <path d={path((t) => ramseyP1(t, { T2, delta, sigma }), 0, TMAX, s.sx, s.sy, 400)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" />
        <path d={path(env, 0, TMAX, s.sx, s.sy, 120)} fill="none" stroke="var(--signal)" strokeWidth="2" />
        <path d={path(echo, 0, TMAX, s.sx, s.sy, 120)} fill="none" stroke="var(--signal)" strokeWidth="1.5" strokeDasharray="4 3" />
        {star <= TMAX && <line x1={s.sx(star)} y1={s.sy(0)} x2={s.sx(star)} y2={s.sy(env(star))} stroke="var(--text-muted)" strokeDasharray="2 3" />}
      </svg>

      <p className="fig-dm-readout">
        <span>T2*: <b>{star.toFixed(1)} µs</b></span>
        <span>T2 (echo): <b>{T2} µs</b></span>
        <span>P1 at 5 µs: <b>{ramseyP1(5, { T2, delta, sigma }).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Detuning ${df} kilohertz, spread ${sk}: T2 star ${star.toFixed(1)} microseconds.`} />
    </div>
  )
}
