import { useState } from 'react'
import { STRING, stringSpeed, modeOmega, modeShape } from '../../../lib/toolkit/waveEquation.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one function of two variables.
 *
 * The string in its first mode, u(x, t) = A sin(πx/L) cos(ω1 t), with A = 1 cm
 * on the chapter's string (0.6 m, 300 m/s, so one period is 4 ms). Two
 * sliders: t picks the snapshot, x picks a point on it. At that point the
 * tangent shows ∂u/∂x (the slope at fixed t) and the readout gives ∂u/∂t
 * (the velocity at fixed x).
 */

const { L } = STRING
const c = stringSpeed(STRING.T, STRING.mu)
const w1 = modeOmega(1, c, L)
const A = 1 // cm
const W = 300
const H = 150
const PAD = 26
const sx = (x) => PAD + ((W - 2 * PAD) * x) / L
const sy = (u) => H / 2 - (H / 2 - 22) * (u / A)
const svgStyle = { maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }
const f2 = (v) => `${v < -0.005 ? '−' : ''}${Math.abs(v).toFixed(2)}`
const xs = Array.from({ length: 61 }, (_, i) => (i * L) / 60)

export default function WeSnapshots() {
  const [tms, setTms] = useState(0.5)
  const [x0, setX0] = useState(0.15)
  const t = tms / 1000
  const u = (x) => A * modeShape(1, x, L) * Math.cos(w1 * t)
  // Slope in cm per metre; velocity in m/s (A is in cm, hence / 100).
  const slope = A * (Math.PI / L) * Math.cos((Math.PI * x0) / L) * Math.cos(w1 * t)
  const vel = (-A * w1 * modeShape(1, x0, L) * Math.sin(w1 * t)) / 100
  const d = xs.map((x, i) => `${i ? 'L' : 'M'} ${sx(x).toFixed(1)} ${sy(u(x)).toFixed(1)}`).join(' ')
  const du = 0.08
  const pxPerCm = (H / 2 - 22) / A

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>t (ms)</span>
          <input type="range" min="0" max="4" step="0.1" value={tms} onChange={(e) => setTms(Number(e.target.value))}
            aria-label="Time t in milliseconds" aria-valuetext={`${tms.toFixed(1)} ms`} />
          <b>{tms.toFixed(1)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>x (m)</span>
          <input type="range" min="0" max="0.6" step="0.01" value={x0} onChange={(e) => setX0(Number(e.target.value))}
            aria-label="Position x in metres" aria-valuetext={`${x0.toFixed(2)} m`} />
          <b>{x0.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img"
        aria-label={`The string at t = ${tms.toFixed(1)} ms. At x = ${x0.toFixed(2)} m the displacement is ${f2(u(x0))} cm.`}>
        <line x1={sx(0)} y1={H / 2} x2={sx(L)} y2={H / 2} stroke="var(--border)" strokeDasharray="3 3" />
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(0)} cy={H / 2} r="3" fill="var(--text-primary)" />
        <circle cx={sx(L)} cy={H / 2} r="3" fill="var(--text-primary)" />
        <line x1={sx(x0 - du)} y1={sy(u(x0)) + slope * du * pxPerCm} x2={sx(x0 + du)} y2={sy(u(x0)) - slope * du * pxPerCm}
          stroke="var(--text-secondary)" strokeWidth="1.2" />
        <circle cx={sx(x0)} cy={sy(u(x0))} r="4" fill="var(--signal)" />
        <text x={sx(0)} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--text-muted)">0</text>
        <text x={sx(L)} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--text-muted)">0.6 m</text>
        <text x={W - 4} y={14} fontSize="9" textAnchor="end" fill="var(--text-muted)">u in cm</text>
      </svg>

      <p className="fig-dm-readout">
        <span>u: <b>{f2(u(x0))} cm</b></span>
        <span>slope ∂u/∂x: <b>{f2(slope)} cm/m</b></span>
        <span>velocity ∂u/∂t: <b>{f2(vel)} m/s</b></span>
      </p>
      <SettledReadout text={`t ${tms.toFixed(1)} ms, x ${x0.toFixed(2)} m: displacement ${f2(u(x0))} cm, slope ${f2(slope)} cm per m, velocity ${f2(vel)} m per s.`} />
    </div>
  )
}
