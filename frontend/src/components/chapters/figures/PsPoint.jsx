import { useMemo, useState } from 'react'
import PsMap from './PsMap.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './psShared.js'
import { grid, wigner, ketToRho, coherentKet, quadratureMoments } from '../../../lib/sensing/phaseSpace.js'

/**
 * Fig. A point against a blob. A classical oscillator is one point (x, p)
 * going round a circle. A coherent state |α⟩ with |α| = 2 goes round the
 * same circle, but its Wigner function is a blob of width 1/√2 about that
 * point, the vacuum's spread, and it never shrinks.
 */
const SIZE = 2

export default function PsPoint() {
  const [deg, setDeg] = useState(45)
  const t = (deg * Math.PI) / 180
  const re = SIZE * Math.cos(t)
  const im = -SIZE * Math.sin(t)
  const rho = useMemo(() => ketToRho(coherentKet(re, im, 22)), [re, im])
  const g = useMemo(() => grid((x, p) => wigner(rho, x, p), 4, 31), [rho])
  const mx = quadratureMoments(rho, 0)
  const mp = quadratureMoments(rho, Math.PI / 2)
  const x0 = Math.SQRT2 * re
  const p0 = Math.SQRT2 * im
  const R = Math.SQRT2 * SIZE

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="ωt" value={deg} min={0} max={360} step={15} onChange={setDeg} aria="Time omega t in degrees" show={(v) => `${v}°`} />
      </div>
      <PsMap g={g} scale={1 / Math.PI}
        label={`Wigner function of a coherent state with size 2 at omega t ${deg} degrees, centred at x ${fmt(x0, 2)}, p ${fmt(p0, 2)}. The classical point sits at its centre.`}
        overlay={(sx, sy) => (
          <g>
            <circle cx={sx(0)} cy={sy(0)} r={sx(R) - sx(0)} fill="none" stroke="var(--text-muted)" strokeDasharray="3 3" />
            <circle cx={sx(x0)} cy={sy(p0)} r="2.5" fill="var(--text-primary)" />
            <circle cx={sx(x0)} cy={sy(p0)} r={sx(Math.SQRT1_2) - sx(0)} fill="none" stroke="var(--text-primary)" strokeWidth="0.8" />
          </g>
        )}
      />
      <p className="fig-dm-readout">
        <span>Classical point: <b>({fmt(x0, 2)}, {fmt(p0, 2)})</b></span>
        <span>⟨x⟩, ⟨p⟩: <b>({fmt(mx.mean, 2)}, {fmt(mp.mean, 2)})</b></span>
        <span>Δx Δp: <b>{fmt(Math.sqrt(mx.variance * mp.variance), 2)}</b></span>
      </p>
      <SettledReadout text={`At ${deg} degrees the centre is at (${fmt(x0, 2)}, ${fmt(p0, 2)}) and Δx Δp is ${fmt(Math.sqrt(mx.variance * mp.variance), 2)}.`} />
    </div>
  )
}
