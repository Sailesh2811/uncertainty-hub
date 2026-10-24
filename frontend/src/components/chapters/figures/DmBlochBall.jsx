import { useState } from 'react'
import { rhoFromBloch, purity } from '../../../lib/quantum/densityMatrix.js'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - every one-qubit ρ is a point in the Bloch ball.
 *
 * Three sliders set a Bloch vector r by its length and direction. The grid is
 * ρ = (I + xX + yY + zZ)/2, entry by entry: ρ₀₀ = (1 + z)/2 and
 * ρ₀₁ = (x − iy)/2. The disc is the x-z slice of the ball, so the point
 * moves inward as the length falls. Purity Tr ρ² = (1 + |r|²)/2, the same
 * number the noise lesson read off the Bloch length.
 */

const C = 100
const R = 78
const rad = (d) => (d * Math.PI) / 180

export default function DmBlochBall() {
  const [len, setLen] = useState(0.6)
  const [theta, setTheta] = useState(37)
  const [phi, setPhi] = useState(0)
  const r = {
    x: len * Math.sin(rad(theta)) * Math.cos(rad(phi)),
    y: len * Math.sin(rad(theta)) * Math.sin(rad(phi)),
    z: len * Math.cos(rad(theta)),
  }
  const rho = rhoFromBloch(r)
  const px = C + R * r.x
  const pz = C - R * r.z

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Length |r|</span>
          <input type="range" min="0" max="1" step="0.01" value={len} onChange={(e) => setLen(Number(e.target.value))}
            aria-label="Bloch length" aria-valuetext={`length ${len.toFixed(2)}`} />
          <b>{len.toFixed(2)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>θ</span>
          <input type="range" min="0" max="180" step="1" value={theta} onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="Polar angle theta" aria-valuetext={`theta ${theta} degrees`} />
          <b>{theta}°</b>
        </label>
        <label className="fig-dm-slider">
          <span>φ</span>
          <input type="range" min="0" max="355" step="5" value={phi} onChange={(e) => setPhi(Number(e.target.value))}
            aria-label="Azimuth phi" aria-valuetext={`phi ${phi} degrees`} />
          <b>{phi}°</b>
        </label>
      </div>

      <div className="fig-dm-outer">
        <svg className="fig-dm-disc is-small" viewBox="0 0 200 200" role="img" aria-label="The x-z slice of the Bloch ball with the state as a point">
          <circle cx={C} cy={C} r={R} fill="var(--surface-soft)" stroke="var(--border)" />
          <line x1={C - R} y1={C} x2={C + R} y2={C} stroke="var(--border)" />
          <line x1={C} y1={C - R} x2={C} y2={C + R} stroke="var(--border)" />
          <text x={C} y="14" textAnchor="middle" fontSize="10" fill="var(--text-muted)">z</text>
          <text x="186" y={C + 4} fontSize="10" fill="var(--text-muted)">x</text>
          <line x1={C} y1={C} x2={px} y2={pz} stroke="var(--ch-accent)" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx={px} cy={pz} r="4.5" fill="var(--ch-accent)" />
        </svg>
        <DensityGrid rho={rho} title="ρ = (I + xX + yY + zZ)/2" />
      </div>

      <p className="fig-dm-readout">
        <span>r = <b>({r.x.toFixed(2)}, {r.y.toFixed(2)}, {r.z.toFixed(2)})</b></span>
        <span>Purity Tr ρ² = <b>{purity(rho).toFixed(3)}</b></span>
      </p>
      <SettledReadout
        text={`Bloch vector ${r.x.toFixed(2)}, ${r.y.toFixed(2)}, ${r.z.toFixed(2)}: purity ${purity(rho).toFixed(3)}.`}
      />
    </div>
  )
}
