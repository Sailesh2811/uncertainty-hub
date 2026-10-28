import { useMemo, useState } from 'react'
import { homCoincidence, overlapForDelay, homVisibility } from '../../../lib/quantum/photonics.js'
import { pathOf } from './fieldAxes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the Hong-Ou-Mandel dip.
 *
 * Two single photons meet on a splitter of reflectivity R, one arriving a
 * delay δ after the other. Their overlap is x = e^{−(δ/τc)²}, and the chance
 * of one photon in each output is T² + R² − 2TRx. At δ = 0 and R = ½ it is
 * zero: both photons always leave together.
 */

const W = 300
const H = 160
const L = 34
const RM = 12
const TOP = 14
const B = 30
const sx = (d) => L + ((d + 3) / 6) * (W - L - RM)
const sy = (p) => H - B - (p / 0.6) * (H - B - TOP)

export default function PhotHom() {
  const [R, setR] = useState(0.5)
  const [delay, setDelay] = useState(0)

  // The curve depends on R only, so dragging the delay does not rebuild it.
  const curve = useMemo(() => pathOf(Array.from({ length: 121 }, (_, i) => {
    const d = -3 + (6 * i) / 120
    return [sx(d), sy(homCoincidence(R, overlapForDelay(d)))]
  })), [R])
  const x = overlapForDelay(delay)
  const pc = homCoincidence(R, x)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Reflectivity R</span>
          <input type="range" min="0" max="1" step="0.01" value={R} onChange={(e) => setR(Number(e.target.value))}
            aria-label="Reflectivity R" aria-valuetext={R.toFixed(2)} />
          <b>{R.toFixed(2)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Delay δ/τ<sub>c</sub></span>
          <input type="range" min="-3" max="3" step="0.1" value={delay} onChange={(e) => setDelay(Number(e.target.value))}
            aria-label="Delay in coherence times" aria-valuetext={delay.toFixed(1)} />
          <b>{delay.toFixed(1)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`Coincidence probability against delay. At delay ${delay.toFixed(1)} it is ${pc.toFixed(3)}.`}>
        <line x1={L} y1={H - B} x2={W - RM} y2={H - B} stroke="var(--border)" />
        <line x1={L} y1={TOP} x2={L} y2={H - B} stroke="var(--border)" />
        {[0, 0.25, 0.5].map((p) => (
          <text key={p} x={L - 4} y={sy(p) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{p}</text>
        ))}
        {[-3, 0, 3].map((d) => (
          <text key={d} x={sx(d)} y={H - B + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{d < 0 ? `−${-d}` : d}</text>
        ))}
        <text x={(L + W - RM) / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">delay δ in coherence times τ<tspan baselineShift="sub" fontSize="7">c</tspan></text>

        <path d={curve} fill="none"
 stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(delay)} cy={sy(pc)} r="4" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Overlap x: <b>{x.toFixed(3)}</b></span>
        <span>P(one in each output): <b>{pc.toFixed(3)}</b></span>
        <span>Far from the dip: <b>{homCoincidence(R, 0).toFixed(3)}</b></span>
        <span>Visibility: <b>{homVisibility(R).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Reflectivity ${R.toFixed(2)}, delay ${delay.toFixed(1)}: coincidence probability ${pc.toFixed(3)}.`} />
    </div>
  )
}
