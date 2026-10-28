import { useState } from 'react'
import { classicalSolve, expectation, WORKED_2 } from '../../../lib/quantum/hhlLesson.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - what HHL returns.
 *
 * A = [[2, 1], [1, 2]] is fixed and b = (cos θ, sin θ) turns with the slider.
 * The plane shows b, the classical solution x = A⁻¹b (its true length), and
 * the normalised state |x⟩ on the unit circle, which is all HHL hands back.
 * The readout gives x, |x⟩ and the one kind of number a reader can then
 * estimate: an expectation value, here ⟨Z⟩ = |x₀|² − |x₁|².
 */

const W = 260
const H = 220
const R = 70
const cx = W / 2
const cy = H / 2
const Z = [[1, 0], [0, -1]]
const fmt = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

function Arrow({ v, scale, color, dash, label }) {
  const x = cx + v[0] * scale
  const y = cy - v[1] * scale
  const len = Math.hypot(x - cx, y - cy) || 1
  const ux = (x - cx) / len
  const uy = (y - cy) / len
  return (
    <g>
      <line x1={cx} y1={cy} x2={x} y2={y} stroke={color} strokeWidth="2" strokeDasharray={dash} />
      <polygon points={`${x},${y} ${x - 8 * ux - 4 * uy},${y - 8 * uy + 4 * ux} ${x - 8 * ux + 4 * uy},${y - 8 * uy - 4 * ux}`} fill={color} />
      <text x={x + 10 * ux} y={y + 10 * uy + 3} fontSize="10" textAnchor="middle" fill={color}>{label}</text>
    </g>
  )
}

export default function HhlOutput() {
  const [deg, setDeg] = useState(0)
  const th = (deg * Math.PI) / 180
  const b = [Math.cos(th), Math.sin(th)]
  const { x, xState } = classicalSolve(WORKED_2.A, b)
  const z = expectation(xState, Z)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Angle of b</span>
          <input type="range" min="0" max="180" step="15" value={deg} onChange={(e) => setDeg(Number(e.target.value))}
            aria-label="Angle of b" aria-valuetext={`${deg} degrees`} />
          <b>{deg}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 300, width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`b at ${deg} degrees. The solution x is (${fmt(x[0])}, ${fmt(x[1])}); the state HHL returns is (${fmt(xState[0])}, ${fmt(xState[1])}).`}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="var(--border)" />
        <line x1={cx - R - 20} y1={cy} x2={cx + R + 20} y2={cy} stroke="var(--border)" />
        <line x1={cx} y1={cy - R - 20} x2={cx} y2={cy + R + 20} stroke="var(--border)" />
        <Arrow v={b} scale={R} color="var(--text-muted)" label="b" />
        <Arrow v={x} scale={R} color="var(--ch-accent)" dash="4 3" label="x" />
        <Arrow v={xState} scale={R} color="var(--signal)" label="|x⟩" />
        <text x={8} y={H - 8} fontSize="9" fill="var(--text-muted)">unit circle: every normalised state</text>
      </svg>

      <p className="fig-dm-readout">
        <span>x = A⁻¹b: <b>({fmt(x[0])}, {fmt(x[1])})</b></span>
        <span>|x⟩: <b>({fmt(xState[0])}, {fmt(xState[1])})</b></span>
        <span>⟨x|Z|x⟩: <b>{fmt(z)}</b></span>
      </p>
      <SettledReadout text={`b at ${deg} degrees: x is ${fmt(x[0])}, ${fmt(x[1])}; the state is ${fmt(xState[0])}, ${fmt(xState[1])}; expectation of Z ${fmt(z)}.`} />
    </div>
  )
}
