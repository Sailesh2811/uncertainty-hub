import { useState } from 'react'
import { A_OBS, outcomes, expectation, spread, qubitState } from '../../../lib/qm/postulates.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'
import { f } from './pdShared.js'

/**
 * Fig. - the expectation value and the spread of A.
 *
 * A number line from −3 to 2. The two bars are the probabilities of the two
 * outcomes for the state cos(θ/2)|0⟩ + sin(θ/2)|1⟩. The triangle is ⟨A⟩,
 * where the bars balance, and the shaded band is ⟨A⟩ ± ΔA.
 */

const W = 280
const H = 150
const PAD = 26
const sx = (x) => PAD + ((W - 2 * PAD) * (x + 3.5)) / 6
const sy = (p) => H - 40 - (H - 70) * p
const AXIS = H - 40

export default function PdExpectation() {
  const [theta, setTheta] = useState(0)
  const psi = qubitState(theta, 0)
  const [o2, o3] = outcomes(A_OBS, psi)
  const m = expectation(A_OBS, psi)
  const d = spread(A_OBS, psi)
  const lo = Math.max(-3.5, m - d)
  const hi = Math.min(2.5, m + d)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>θ</span>
          <input type="range" min="0" max="360" step="1" value={theta} onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="Polar angle theta of the state" aria-valuetext={`${theta} degrees`} />
          <b>{theta}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Expectation of A ${f(m, 2)}, spread ${f(d, 2)}.`}>
        <rect x={sx(lo)} y={AXIS} width={Math.max(0, sx(hi) - sx(lo))} height="8" fill="var(--signal)" opacity="0.25" />
        <line x1={PAD} y1={AXIS} x2={W - PAD} y2={AXIS} stroke="var(--border-strong)" />
        {[-3, -2, -1, 0, 1, 2].map((t) => (
          <g key={t}>
            <line x1={sx(t)} y1={AXIS - 3} x2={sx(t)} y2={AXIS + 3} stroke="var(--border-strong)" />
            <text x={sx(t)} y={H - 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t < 0 ? `−${-t}` : t}</text>
          </g>
        ))}
        {[[2, o2.p], [-3, o3.p]].map(([x, p]) => (
          <g key={x}>
            <rect x={sx(x) - 12} y={sy(p)} width="24" height={AXIS - sy(p)} fill="var(--ch-accent)" opacity="0.85" />
            <text x={sx(x)} y={sy(p) - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{f(p, 2)}</text>
          </g>
        ))}
        <path d={`M ${sx(m)} ${AXIS} l -6 10 l 12 0 z`} fill="var(--text-primary)" />
        <text x={sx(m)} y={AXIS - 6} fontSize="9" textAnchor="middle" fill="var(--text-primary)">⟨A⟩</text>
      </svg>

      <p className="fig-dm-readout">
        <span>⟨A⟩ = <b>{f(m)}</b></span>
        <span>ΔA = <b>{f(d)}</b></span>
      </p>
      <SettledReadout text={`Theta ${theta} degrees: expectation ${f(m)}, spread ${f(d)}.`} />
    </div>
  )
}
