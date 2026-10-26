import { useState } from 'react'
import { rotX, twirl, avgFidelityOf, overRotationError } from '../../../lib/quantum/benchmarking.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - twirling a coherent over-rotation.
 *
 * Left: the over-rotation by θ about x as a 3 x 3 matrix acting on the Bloch
 * vector (rows and columns x, y, z). Right: the same channel averaged over
 * the 24 single-qubit Cliffords, computed in benchmarking.js. The average is
 * p times the identity, a depolarising channel, with p = (1 + 2 cos θ)/3, and
 * both have the same average gate fidelity.
 */

const AX = ['x', 'y', 'z']
const fmt = (v) => `${v < -5e-5 ? '−' : ''}${Math.abs(v).toFixed(4)}`

function Grid({ M, title }) {
  const cell = 46
  const x0 = 16
  const y0 = 22
  return (
    <g>
      <text x={x0 + 1.5 * cell} y={12} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">{title}</text>
      {AX.map((a, i) => (
        <text key={`r${a}`} x={x0 - 6} y={y0 + i * 24 + 15} fontSize="9" textAnchor="end" fill="var(--text-muted)">{a}</text>
      ))}
      {M.map((row, i) => row.map((v, j) => (
        <g key={`${i}${j}`}>
          <rect x={x0 + j * cell} y={y0 + i * 24} width={cell - 2} height={22} rx="2"
            fill={Math.abs(v) > 1e-4 ? 'var(--ch-accent)' : 'var(--surface-soft)'} fillOpacity={Math.abs(v) > 1e-4 ? 0.15 + 0.6 * Math.abs(v) : 1}
            stroke="var(--border)" />
          <text x={x0 + j * cell + cell / 2 - 1} y={y0 + i * 24 + 15} fontSize="9" textAnchor="middle" fill="var(--text-primary)" fontFamily="var(--font-mono)">{fmt(v)}</text>
        </g>
      )))}
    </g>
  )
}

export default function BenchTwirl() {
  const [theta, setTheta] = useState(0.1)
  const R = rotX(theta)
  const T = twirl(R)
  const fBefore = avgFidelityOf(R)
  const fAfter = avgFidelityOf(T)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Over-rotation θ (rad)</span>
          <input type="range" min="0" max="0.5" step="0.01" value={theta} onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="Over-rotation theta" aria-valuetext={`${theta.toFixed(2)} radians`} />
          <b>{theta.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox="0 0 330 100" role="img" style={{ width: '100%', maxWidth: 420, display: 'block', margin: '0 auto' }}
        aria-label={`The over-rotation matrix has off-diagonal entries ±${Math.sin(theta).toFixed(4)}. After twirling, the matrix is ${T[0][0].toFixed(4)} times the identity.`}>
        <Grid M={R} title="Over-rotation by θ" />
        <g transform="translate(168 0)"><Grid M={T} title="Averaged over 24 Cliffords" /></g>
      </svg>

      <p className="fig-dm-readout">
        <span>F<sub>avg</sub> before: <b>{fBefore.toFixed(6)}</b></span>
        <span>F<sub>avg</sub> after: <b>{fAfter.toFixed(6)}</b></span>
        <span>r = (1 − cos θ)/3 = <b>{overRotationError(theta).toFixed(5)}</b></span>
      </p>
      <SettledReadout text={`Over-rotation ${theta.toFixed(2)} radians: after twirling the channel is depolarising with p ${T[0][0].toFixed(4)}; the average gate fidelity stays ${fAfter.toFixed(6)}.`} />
    </div>
  )
}
