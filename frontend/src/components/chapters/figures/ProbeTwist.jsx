import { useState } from 'react'
import { twistedMoments, principalVariances, winelandXi2, toDb } from '../../../lib/quantum/entangledProbes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one-axis twisting squeezes the disc into an ellipse.
 *
 * N = 100 spins along x, twisted by exp(−iμ Jz²/2). The plane is Jy across
 * and Jz up. The dashed circle is the untwisted disc, radius √(N/4) = 5. The
 * ellipse has semi-axes equal to the square roots of the smallest and largest
 * perpendicular variances, its short axis at the angle θ from Jz. ξ² is the
 * Wineland parameter along that short axis.
 */

const N = 100
const W = 260
const H = 180
const S = 6 // pixels per unit of J

export default function ProbeTwist() {
  const [mu, setMu] = useState(0.1)
  const mom = twistedMoments(N, mu)
  const pv = principalVariances(mom)
  const xi2 = winelandXi2(N, mom)
  const bare = winelandXi2(N, mom, mom.Vzz)
  const thetaDeg = mu === 0 ? 0 : (pv.theta * 180) / Math.PI

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Twisting μ</span>
          <input type="range" min="0" max="0.3" step="0.005" value={mu} onChange={(e) => setMu(Number(e.target.value))}
            aria-label="Twisting strength mu" aria-valuetext={mu.toFixed(3)} />
          <b>{mu.toFixed(3)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '18rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Twist ${mu.toFixed(3)}: the disc becomes an ellipse with short axis ${Math.sqrt(pv.min).toFixed(2)} and long axis ${Math.sqrt(pv.max).toFixed(2)}, tilted ${thetaDeg.toFixed(1)} degrees from Jz.`}>
        <defs>
          <clipPath id="probe-twist-clip"><rect x="0" y="0" width={W} height={H - 18} /></clipPath>
        </defs>
        <line x1={10} y1={81} x2={W - 10} y2={81} stroke="var(--border)" />
        <line x1={W / 2} y1={6} x2={W / 2} y2={H - 24} stroke="var(--border)" />
        <text x={W - 12} y={76} fontSize="9" textAnchor="end" fill="var(--text-muted)">Jy</text>
        <text x={W / 2 + 4} y={14} fontSize="9" fill="var(--text-muted)">Jz</text>
        <g clipPath="url(#probe-twist-clip)">
          <circle cx={W / 2} cy={81} r={5 * S} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" />
          <ellipse cx={0} cy={0} rx={Math.sqrt(pv.max) * S} ry={Math.sqrt(pv.min) * S}
            transform={`translate(${W / 2} 81) rotate(${thetaDeg})`}
            fill="var(--signal)" fillOpacity="0.25" stroke="var(--signal)" strokeWidth="1.5" />
        </g>
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">dashed: untwisted disc, radius 5</text>
      </svg>

      <p className="fig-dm-readout">
        <span>ξ² = <b>{xi2.toFixed(3)}</b> ({toDb(xi2).toFixed(2)} dB) along θ = {thetaDeg.toFixed(1)}°</span>
        <span>⟨Jx⟩ = {mom.jx.toFixed(1)}; read along bare Jz instead: ξ² = {bare.toFixed(3)}</span>
      </p>
      <SettledReadout text={`Twist ${mu.toFixed(3)}: xi squared ${xi2.toFixed(3)}, ${toDb(xi2).toFixed(2)} decibels, along ${thetaDeg.toFixed(1)} degrees from Jz.`} />
    </div>
  )
}
