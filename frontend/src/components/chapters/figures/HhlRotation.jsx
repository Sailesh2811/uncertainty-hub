import { useState } from 'react'
import { hhlRun, WORKED_2 } from '../../../lib/quantum/hhlLesson.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the controlled rotation and what survives post-selection.
 *
 * The worked system (A = [[2, 1], [1, 2]], eigenvalues 1 and 3, b = |0⟩,
 * two register qubits, t = π/2). The curve is the ancilla's 1-amplitude
 * min(1, C/λ). The dots sit on the two eigenvalues. Below: the success
 * probability and the fidelity of the kept state with the normalised
 * classical solution, from the exact run in lib/quantum/hhlLesson.js. Above
 * C = 1 the curve is clipped at the small eigenvalue and the answer bends.
 */

const W = 280
const H = 150
const PAD = 28
const LMAX = 4
const sx = (l) => PAD + (W - 2 * PAD) * (l / LMAX)
const sy = (f) => H - PAD - (H - 2 * PAD) * f
const fmt = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

export default function HhlRotation() {
  const [C, setC] = useState(1)
  const run = hhlRun(WORKED_2.A, WORKED_2.b, { ...WORKED_2, C })
  const f = (l) => Math.min(1, C / l)
  const pts = []
  for (let l = 0.12; l <= LMAX + 1e-9; l += 0.04) pts.push(`${sx(l).toFixed(1)},${sy(f(l)).toFixed(1)}`)
  const clipped = C > 1 + 1e-9

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Constant C</span>
          <input type="range" min="0.25" max="2" step="0.25" value={C} onChange={(e) => setC(Number(e.target.value))}
            aria-label="Constant C" aria-valuetext={C.toFixed(2)} />
          <b>{C.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 320, width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`Ancilla amplitude C over lambda with C ${C.toFixed(2)}: ${f(1).toFixed(3)} at eigenvalue 1, ${f(3).toFixed(3)} at eigenvalue 3.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        <text x={PAD - 4} y={sy(1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>
        {[1, 2, 3, 4].map((l) => (
          <text key={l} x={sx(l)} y={H - PAD + 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{l}</text>
        ))}
        <text x={W / 2} y={H - 3} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">eigenvalue λ</text>
        <polyline points={pts.join(' ')} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {[1, 3].map((l) => <circle key={l} cx={sx(l)} cy={sy(f(l))} r="4.5" fill="var(--signal)" />)}
      </svg>

      <p className="fig-dm-readout">
        <span>Ancilla at λ = 1: <b>{f(1).toFixed(3)}</b></span>
        <span>at λ = 3: <b>{f(3).toFixed(3)}</b></span>
        <span>P(ancilla 1): <b>{run.pAnc.toFixed(3)}</b></span>
        <span>Fidelity: <b>{run.fidelity.toFixed(3)}</b></span>
        <span>Kept state: <b>({fmt(run.out[0])}, {fmt(run.out[1])})</b></span>
      </p>
      {clipped && <p className="fig-dm-note">C is above the smallest eigenvalue, so C/λ would pass 1 there; the rotation stops at 1 and the answer bends.</p>}
      <SettledReadout text={`C ${C.toFixed(2)}: success probability ${run.pAnc.toFixed(3)}, fidelity ${run.fidelity.toFixed(3)}.`} />
    </div>
  )
}
