import { useState } from 'react'
import { z0Of, boundCount, finiteWellRoots, finiteWellStates } from '../../../lib/qm/potentials1d.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { scales, svgStyle } from './deShared.js'

/**
 * Fig. - the finite well's energies, found graphically (Griffiths Fig. 2.18).
 *
 * Accent branches: tan z (even states) and −cot z (odd states). Grey curve:
 * √((z0/z)² − 1), which reaches zero at z = z0. Every crossing is a bound
 * state, and a new one appears each time z0 passes a multiple of π/2. The
 * well is 1 nm wide (a = 0.5 nm) and holds an electron.
 */

const W = 280
const H = 170
const A = 0.5
const ZMAX = 3 * Math.PI
const s = scales({ W, H, x0: 0, x1: ZMAX, y0: 0, y1: 8 })

function branches() {
  const segs = []
  for (let j = 0; j < 6; j += 1) {
    const even = j % 2 === 0
    let d = ''
    let started = false
    for (let i = 1; i < 80; i += 1) {
      const z = (j * Math.PI) / 2 + ((Math.PI / 2) * i) / 80
      const y = even ? Math.tan(z) : -1 / Math.tan(z)
      if (y < 0 || y > 8) continue
      d += `${started ? 'L' : 'M'}${s.sx(z).toFixed(1)} ${s.sy(y).toFixed(1)}`
      started = true
    }
    segs.push({ d, even })
  }
  return segs
}
const SEGS = branches()

export default function OpGraphical() {
  const [V0, setV0] = useState(1)
  const z0 = z0Of(V0, A)
  const roots = finiteWellRoots(z0)
  const states = finiteWellStates(V0, A)
  let rhs = ''
  for (let i = 1; i <= 200; i += 1) {
    const z = (Math.min(z0, ZMAX) * i) / 200
    const y = Math.sqrt(Math.max(0, (z0 / z) ** 2 - 1))
    if (y > 8) continue
    rhs += `${rhs ? 'L' : 'M'}${s.sx(z).toFixed(1)} ${s.sy(y).toFixed(1)}`
  }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>depth V0 (eV)</span>
          <input type="range" min="0.1" max="10" step="0.1" value={V0} onChange={(e) => setV0(Number(e.target.value))}
            aria-label="Well depth V0 in electronvolts" aria-valuetext={`${V0.toFixed(1)} electronvolts`} />
          <b>{V0.toFixed(1)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Graphical solution for a well ${V0.toFixed(1)} electronvolts deep: z0 is ${z0.toFixed(2)} and there are ${roots.length} crossings.`}>
        <Axes s={s} xTicks={[0, Math.PI / 2, Math.PI, 1.5 * Math.PI, 2 * Math.PI, 2.5 * Math.PI, 3 * Math.PI]}
          fmtX={(t) => ['0', 'π/2', 'π', '3π/2', '2π', '5π/2', '3π'][Math.round(t / (Math.PI / 2))]} yTicks={[0, 4, 8]} xLabel="z" />
        {SEGS.map((g, i) => (
          <path key={i} d={g.d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" strokeDasharray={g.even ? undefined : '4 3'} />
        ))}
        <path d={rhs} fill="none" stroke="var(--text-secondary)" strokeWidth="1.6" />
        {z0 <= ZMAX && <line x1={s.sx(z0)} y1={s.bottom} x2={s.sx(z0)} y2={s.bottom - 6} stroke="var(--text-secondary)" strokeWidth="2" />}
        {roots.map((z) => (
          <circle key={z} cx={s.sx(z)} cy={s.sy(Math.sqrt((z0 / z) ** 2 - 1))} r="4" fill="var(--signal)" />
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>z0: <b>{z0.toFixed(2)}</b></span>
        <span>Bound states: <b>{boundCount(z0)}</b></span>
        <span>Lowest E: <b>{states[0].E.toFixed(3)} eV</b></span>
      </p>
      <SettledReadout text={`Depth ${V0.toFixed(1)} electronvolts: z0 ${z0.toFixed(2)}, ${boundCount(z0)} bound states.`} />
    </div>
  )
}
