import { useState } from 'react'
import { hhlRun, matrixFromEigen } from '../../../lib/quantum/hhlLesson.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - what phase estimation writes into the register.
 *
 * A has eigenvalues 1 and λ₂ (eigenvectors at ±45°), b = |0⟩, so each
 * eigenvector carries half the weight. With t = π/2 the register value y
 * reads the eigenvalue 4y/2ⁿ. An eigenvalue on that grid lands on one bar
 * with probability ½; one between grid values spreads over its neighbours.
 */

const W = 290
const H = 140
const PAD = 26
const T = Math.PI / 2

export default function HhlRegister() {
  const [n, setN] = useState(2)
  const [l2, setL2] = useState(3)
  const run = hhlRun(matrixFromEigen(1, l2), [1, 0], { n, t: T, C: 1 })
  const N = run.N
  const bw = (W - 2 * PAD) / N
  const sy = (v) => H - PAD - (H - 2 * PAD) * (v / 0.6)
  const top = run.register.indexOf(Math.max(...run.register))
  const onGrid = run.register.filter((p) => p > 0.499).length === 2

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Register qubits n</span>
          <input type="range" min="1" max="5" step="1" value={n} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Register qubits n" aria-valuetext={`${n}`} />
          <b>{n}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Eigenvalue λ₂</span>
          <input type="range" min="1.5" max="3.5" step="0.25" value={l2} onChange={(e) => setL2(Number(e.target.value))}
            aria-label="Second eigenvalue" aria-valuetext={l2.toFixed(2)} />
          <b>{l2.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 340, width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`Register distribution for eigenvalues 1 and ${l2} with ${n} register qubits. ${onGrid ? 'Both eigenvalues sit on the grid.' : 'At least one eigenvalue falls between grid values and spreads.'}`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={sy(0.5)} x2={W - PAD} y2={sy(0.5)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={W - PAD} y={sy(0.5) - 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">½</text>
        {run.register.map((p, y) => (
          <g key={y}>
            <rect x={PAD + y * bw + 1} y={sy(p)} width={Math.max(1, bw - 2)} height={sy(0) - sy(p)} fill="var(--ch-accent)" />
            {N <= 16 && (
              <text x={PAD + (y + 0.5) * bw} y={H - PAD + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">
                {run.readings[y].toFixed(N > 8 ? 1 : 2).replace(/\.?0+$/, '') || '0'}
              </text>
            )}
          </g>
        ))}
        <text x={W / 2} y={H - 3} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">eigenvalue read from the register</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Grid step: <b>{(4 / N).toFixed(3)}</b></span>
        <span>Largest bar: <b>{run.register[top].toFixed(3)}</b> at <b>{run.readings[top].toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`n ${n}, eigenvalue two ${l2}: largest register probability ${run.register[top].toFixed(3)} at reading ${run.readings[top].toFixed(3)}.`} />
    </div>
  )
}
