import { useState } from 'react'
import { x4Diagonal } from '../../../lib/qm/approximation.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle, signed } from './deShared.js'

/**
 * Fig. - the first-order shift as an average.
 *
 * The probability density |ψn(x)|² of the oscillator's level n (n = 0 or 1)
 * is drawn with the perturbation x⁴. Their product, filled, is what the
 * first-order integral ∫ |ψn|² x⁴ dx adds up: its area is ⟨n|x⁴|n⟩, 3/4 for
 * n = 0 and 15/4 for n = 1. The first-order shift is λ times that area.
 */

const W = 280
const H = 170
const s = scales({ W, H, x0: -3.2, x1: 3.2, y0: 0, y1: 1.6 })
const SQRT_PI = Math.sqrt(Math.PI)
const DENS = [
  (x) => Math.exp(-x * x) / SQRT_PI,
  (x) => (2 * x * x * Math.exp(-x * x)) / SQRT_PI,
]

export default function AmAverage() {
  const [n, setN] = useState(0)
  const [lam, setLam] = useState(0.1)
  const rho = DENS[n]
  const area = x4Diagonal(n)
  // The integrand drawn at a quarter height so it fits beside the density.
  const integrand = (x) => (rho(x) * x ** 4) / 4

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div role="group" aria-label="Level" className="fig-dm-slider">
          <span>Level</span>
          {[0, 1].map((k) => (
            <button key={k} type="button" className="btn-secondary btn-sm" aria-pressed={n === k} onClick={() => setN(k)}>n = {k}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>λ</span>
          <input type="range" min="0" max="0.2" step="0.01" value={lam} onChange={(e) => setLam(Number(e.target.value))}
            aria-label="Strength of the quartic term lambda" aria-valuetext={lam.toFixed(2)} />
          <b>{lam.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Level ${n}: the average of x to the fourth is ${area.toFixed(2)}, so the first-order shift is ${(lam * area).toFixed(3)}.`}>
        <Axes s={s} xTicks={[-3, -2, -1, 0, 1, 2, 3]} fmtX={(v) => signed(v)} yTicks={[0, 0.5, 1, 1.5]} xLabel="x" />
        <path d={`${path(integrand, -3.2, 3.2, s.sx, s.sy, 240)}L${s.sx(3.2)} ${s.sy(0)}L${s.sx(-3.2)} ${s.sy(0)}Z`} fill="var(--signal)" opacity="0.3" />
        <path d={path((x) => x ** 4 / 40, -3.2, 3.2, s.sx, s.sy, 240, 0, 1.6)} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" />
        <path d={path(rho, -3.2, 3.2, s.sx, s.sy, 240)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <text x={s.sx(2.2)} y={s.sy(1.45)} fontSize="8" fill="var(--text-muted)">x⁴ (÷ 40)</text>
      </svg>

      <p className="fig-dm-readout">
        <span>⟨{n}|x⁴|{n}⟩: <b>{area.toFixed(2)}</b></span>
        <span>First-order shift: <b>{(lam * area).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Level ${n}, lambda ${lam.toFixed(2)}: first-order shift ${(lam * area).toFixed(3)}.`} />
    </div>
  )
}
