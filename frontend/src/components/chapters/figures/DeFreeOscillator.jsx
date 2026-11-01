import { useState } from 'react'
import { freeAmplitude, deg, period } from '../../../lib/toolkit/differentialEquations.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, signed, svgStyle } from './deShared.js'

/**
 * Fig. - the free oscillator x'' + ω0² x = 0 with ω0 = 2 rad/s.
 *
 * Left: x(t) over two periods for the chosen x(0) and v(0). Right: the same
 * motion as a point (x, v/ω0), which goes round a circle of radius C, the
 * amplitude. The start point sits at angle φ, the phase.
 */

const W0 = 2
const W = 300
const H = 150
const TMAX = 2 * period(W0)
const s = scales({ W: 200, H, x0: 0, x1: TMAX, y0: -6, y1: 6 })
const R = 55
const cx = 245
const cy = 68
const pk = (v) => R * (v / 6)

export default function DeFreeOscillator() {
  const [x0, setX0] = useState(3)
  const [v0, setV0] = useState(8)
  const { A, B, C, phi } = freeAmplitude(x0, v0, W0)
  const x = (t) => A * Math.cos(W0 * t) + B * Math.sin(W0 * t)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>x(0)</span>
          <input type="range" min="-4" max="4" step="0.5" value={x0} onChange={(e) => setX0(Number(e.target.value))}
            aria-label="Starting position x of 0" aria-valuetext={x0.toFixed(1)} />
          <b>{signed(x0, 1)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>v(0)</span>
          <input type="range" min="-8" max="8" step="1" value={v0} onChange={(e) => setV0(Number(e.target.value))}
            aria-label="Starting velocity v of 0" aria-valuetext={String(v0)} />
          <b>{signed(v0)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(24)} role="img"
        aria-label={`Free oscillation with x(0) = ${x0} and v(0) = ${v0}: amplitude ${C.toFixed(2)}, phase ${deg(phi).toFixed(1)} degrees.`}>
        <Axes s={s} xTicks={[0, Math.PI, 2 * Math.PI]} fmtX={(t) => (t === 0 ? '0' : t < 4 ? 'T' : '2T')} yTicks={[-6, 0, 6]} fmtY={(v) => signed(v)} xLabel="t" yLabel="x" y0Line={0} />
        <path d={path(x, 0, TMAX, s.sx, s.sy, 160)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={s.sx(0)} cy={s.sy(x0)} r="3.5" fill="var(--signal)" />

        <line x1={cx - R - 6} y1={cy} x2={cx + R + 6} y2={cy} stroke="var(--border)" />
        <line x1={cx} y1={cy - R - 6} x2={cx} y2={cy + R + 6} stroke="var(--border)" />
        <circle cx={cx} cy={cy} r={pk(C)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" />
        <line x1={cx} y1={cy} x2={cx + pk(A)} y2={cy - pk(B)} stroke="var(--signal)" strokeWidth="1.5" />
        <circle cx={cx + pk(A)} cy={cy - pk(B)} r="3.5" fill="var(--signal)" />
        <text x={cx + R + 6} y={cy + 11} fontSize="8" textAnchor="end" fill="var(--text-secondary)">x</text>
        <text x={cx + 3} y={cy - R - 1} fontSize="8" fill="var(--text-secondary)">v/ω0</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Amplitude C: <b>{C.toFixed(2)}</b></span>
        <span>Phase φ: <b>{signed(deg(phi), 1)}°</b></span>
        <span>Period: <b>{period(W0).toFixed(2)} s</b></span>
      </p>
      <SettledReadout text={`Amplitude ${C.toFixed(2)}, phase ${deg(phi).toFixed(1)} degrees.`} />
    </div>
  )
}
