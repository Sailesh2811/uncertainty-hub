import { useState } from 'react'
import { STRING, stringSpeed, bump, oddPeriodic, dalembert } from '../../../lib/toolkit/waveEquation.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - d'Alembert's solution on the chapter's string.
 *
 * A bump 1 cm high at x = 0.30 m is released from rest. The dashed curves are
 * the two halves, f(x − ct)/2 moving right and f(x + ct)/2 moving left, using
 * the odd extension so the fixed ends hold. The solid curve is their sum.
 * At 0.5 ms the halves are at 0.15 m and 0.45 m. At 1 ms they reach the ends
 * and turn upside down; at 2 ms they meet as one inverted bump.
 */

const { L } = STRING
const c = stringSpeed(STRING.T, STRING.mu)
const X0 = 0.3
const f = bump(X0, 0.06, 1)
const g = oddPeriodic(f, L)
const W = 300
const H = 150
const PAD = 22
const sx = (x) => PAD + ((W - 2 * PAD) * x) / L
const sy = (u) => H / 2 - 55 * u
const svgStyle = { maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }
const xs = Array.from({ length: 241 }, (_, i) => (i * L) / 240)
const path = (fn) => xs.map((x, i) => `${i ? 'L' : 'M'} ${sx(x).toFixed(1)} ${sy(fn(x)).toFixed(1)}`).join(' ')
const f2 = (v) => `${v < -0.005 ? '−' : ''}${Math.abs(v).toFixed(2)}`

export default function WeDalembert() {
  const [tms, setTms] = useState(0.5)
  const t = tms / 1000
  const moved = c * t
  const right = (x) => g(x - moved) / 2
  const left = (x) => g(x + moved) / 2
  const sumU = (x) => dalembert(f, x, t, c, L)
  const lo = X0 - moved
  const hi = X0 + moved
  const inside = moved > 0 && lo >= 0 && hi <= L

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>t (ms)</span>
          <input type="range" min="0" max="2" step="0.1" value={tms} onChange={(e) => setTms(Number(e.target.value))}
            aria-label="Time t in milliseconds" aria-valuetext={`${tms.toFixed(1)} ms`} />
          <b>{tms.toFixed(1)}</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img"
        aria-label={`At t = ${tms.toFixed(1)} ms the string is the sum of two half bumps, each moved ${moved.toFixed(2)} m.`}>
        <line x1={sx(0)} y1={H / 2} x2={sx(L)} y2={H / 2} stroke="var(--border)" />
        <path d={path(right)} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" />
        <path d={path(left)} fill="none" stroke="var(--text-muted)" strokeDasharray="1 3" />
        <path d={path(sumU)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(0)} cy={H / 2} r="3" fill="var(--text-primary)" />
        <circle cx={sx(L)} cy={H / 2} r="3" fill="var(--text-primary)" />
        {[0, 0.15, 0.3, 0.45, 0.6].map((x) => (
          <text key={x} x={sx(x)} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{x.toFixed(2)}</text>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Each half has moved: <b>{moved.toFixed(2)} m</b></span>
        <span>Middle, x = 0.30 m: <b>{f2(sumU(X0))} cm</b></span>
        {inside && <span>Halves at <b>{lo.toFixed(2)} m</b> and <b>{hi.toFixed(2)} m</b></span>}
      </p>
      <SettledReadout text={`At ${tms.toFixed(1)} ms each half has moved ${moved.toFixed(2)} m.`} />
    </div>
  )
}
