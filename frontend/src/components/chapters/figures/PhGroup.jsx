import { useState } from 'react'
import { monoOmega, groupVelocity, phaseVelocity, displacement } from '../../../lib/solid/phonons.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import PhChainView from './PhChainView.jsx'
import { num, curve } from './phShared.js'

/**
 * Fig. - group and phase velocity, and the standing wave at the zone edge.
 *
 * Over 0 ≤ k ≤ π/a: the phase velocity ω/k (dashed) and the group velocity
 * dω/dk (solid), both in units of a√(C/M). They agree at small k, where both
 * are the speed of sound, and part as k grows; at k = π/a the group velocity
 * is zero and neighbouring atoms move exactly opposite: a standing wave.
 */

const W = 300
const H = 140

export default function PhGroup() {
  const [kk, setKk] = useState(1)
  const k = kk * Math.PI
  const s = scales({ W, H, x0: 0, x1: 1, y0: 0, y1: 1.1 })
  const vg = kk > 0 ? groupVelocity(k) : 1
  const vp = phaseVelocity(k)
  const atoms = Array.from({ length: 10 }, (_, n) => ({ x: n, kind: 1, d: displacement(n, k, { omega: monoOmega(k), t: 0 }) }))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="k" value={kk} min={0} max={1} step={0.05} onChange={setKk} aria="Wavevector k in units of pi over a" show={(v) => `${num(v, 2)}π/a`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At k = ${num(kk, 2)} pi over a the group velocity is ${num(vg)} and the phase velocity ${num(vp)}, in units of a times the square root of C over M.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="k (π/a)" yLabel="velocity (a√(C/M))" fmtX={(v) => num(v, 1)} fmtY={(v) => num(v, 1)} />
        <path d={curve((x) => phaseVelocity(x * Math.PI), 0, 1, s.sx, s.sy)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d={curve((x) => (x > 0 ? groupVelocity(x * Math.PI) : 1), 0, 1, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={s.sx(kk)} cy={s.sy(vg)} r="3.5" fill="var(--ch-accent)" />
        <circle cx={s.sx(kk)} cy={s.sy(vp)} r="3.5" fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" />
      </svg>
      <PhChainView atoms={atoms} label={`Ten atoms at k = ${num(kk, 2)} pi over a.`} />
      <p className="fig-dm-readout">
        <span>Group velocity = <b>{num(vg)}</b></span>
        <span>Phase velocity = <b>{num(vp)}</b></span>
      </p>
    </div>
  )
}
