import { useState } from 'react'
import { countNodes, energy, forbiddenProbability, psi, turningPoint } from '../../../lib/qm/harmonicOscillator.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, signed, svgStyle } from './deShared.js'

/**
 * Fig. - the wavefunctions ψ_n(ξ) and the classically forbidden region.
 *
 * ψ_n is a Hermite polynomial times the Gaussian e^(−ξ²/2). The dashed
 * lines are the classical turning points ±√(2n + 1), where the energy
 * equals the potential; outside them (shaded) a classical particle never
 * goes, but ψ_n is not zero there.
 */

const W = 280
const H = 160
const L = 4.5
const s = scales({ W, H, x0: -L, x1: L, y0: -0.8, y1: 0.8 })

export default function HoWavefunctions() {
  const [n, setN] = useState(0)
  const A = turningPoint(n)
  const pf = forbiddenProbability(n)
  const nodes = countNodes(n)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>n</span>
          <input type="range" min="0" max="6" step="1" value={n} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Level n" aria-valuetext={String(n)} />
          <b>{n}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Wavefunction of level ${n}: ${nodes} nodes, turning points at plus and minus ${A.toFixed(2)}, chance beyond them ${pf.toFixed(3)}.`}>
        <rect x={s.left} y={s.top} width={s.sx(-A) - s.left} height={s.bottom - s.top} fill="var(--text-muted)" opacity="0.12" />
        <rect x={s.sx(A)} y={s.top} width={s.right - s.sx(A)} height={s.bottom - s.top} fill="var(--text-muted)" opacity="0.12" />
        <Axes s={s} xTicks={[-4, -2, 0, 2, 4]} yTicks={[-0.5, 0, 0.5]} fmtX={(t) => signed(t)} fmtY={(t) => signed(t, 1)} xLabel="ξ = x/x0" yLabel="ψ" y0Line={0} />
        {[-A, A].map((x) => (
          <line key={x} x1={s.sx(x)} y1={s.top} x2={s.sx(x)} y2={s.bottom} stroke="var(--text-secondary)" strokeDasharray="3 3" />
        ))}
        <path d={path((x) => psi(n, x), -L, L, s.sx, s.sy, 300)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <text x={s.left + 3} y={s.bottom - 4} fontSize="7.5" fill="var(--text-muted)">forbidden</text>
        <text x={s.right - 3} y={s.bottom - 4} fontSize="7.5" textAnchor="end" fill="var(--text-muted)">forbidden</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Energy: <b>{energy(n)} ħω</b></span>
        <span>Nodes: <b>{nodes}</b></span>
        <span>Turning points: <b>±{A.toFixed(2)}</b></span>
        <span>Chance beyond them: <b>{pf.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Level ${n}: ${nodes} nodes, chance in the forbidden region ${pf.toFixed(3)}.`} />
    </div>
  )
}
