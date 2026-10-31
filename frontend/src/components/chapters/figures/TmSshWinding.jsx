import { useState } from 'react'
import { sshD, sshEnergy, sshGap, sshWinding } from '../../../lib/materials/topology.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - The SSH loop and its bands.
 *
 * Left: d(k) = v + w e^{ik} drawn in the plane as k crosses the zone, a
 * circle of radius w centred at v. Right: the two bulk bands ±|d(k)|. With
 * w = 1, v = 0.5 the circle encloses the origin (winding 1); v = 1.5 it does
 * not (winding 0); at v = 1 it passes through the origin and the gap closes.
 */

const VS = [0.5, 1, 1.5]
const tick = (t) => (t < 0 ? `−${-t}` : String(t))

export default function TmSshWinding() {
  const [v, setV] = useState(0.5)
  const w = 1
  const n = sshWinding(v, w)
  const L = scales({ W: 300, H: 150, padL: 14, padR: 166, padT: 10, padB: 14, x0: -1.2, x1: 2.8, y0: -1.3, y1: 1.3 })
  const B = scales({ W: 300, H: 150, padL: 170, padR: 8, padT: 10, padB: 26, x0: -Math.PI, x1: Math.PI, y0: -2.6, y1: 2.6 })
  let loop = ''
  for (let i = 0; i <= 120; i += 1) {
    const [x, y] = sshD((2 * Math.PI * i) / 120, v, w)
    loop += `${i ? 'L' : 'M'}${L.sx(x).toFixed(1)} ${L.sy(y).toFixed(1)}`
  }
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Intracell hopping" options={VS.map((x) => ({ value: x, label: `v = ${x}` }))} value={v} onChange={setV} />
      </div>
      <svg viewBox="0 0 300 150" style={svgStyle(21)} role="img" aria-label={`SSH chain with v = ${v} and w = 1: winding ${n === null ? 'undefined' : n}, gap ${num(sshGap(v, w), 2)}.`}>
        <line x1={L.sx(-1.2)} y1={L.sy(0)} x2={L.sx(2.8)} y2={L.sy(0)} stroke="var(--border)" />
        <line x1={L.sx(0)} y1={L.sy(-1.3)} x2={L.sx(0)} y2={L.sy(1.3)} stroke="var(--border)" />
        <path d={loop} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.6" />
        <circle cx={L.sx(0)} cy={L.sy(0)} r="3" fill="var(--text-primary)" />
        <text x={L.sx(0) + 4} y={L.sy(0) + 11} fontSize="8" fill="var(--text-secondary)">0</text>
        <Axes s={B} xTicks={[-Math.PI, 0, Math.PI]} fmtX={(t) => (t === 0 ? '0' : t < 0 ? '−π' : 'π')} yTicks={[-2, 0, 2]} fmtY={tick} xLabel="k" yLabel="E" />
        <path d={path((k) => sshEnergy(k, v, w), -Math.PI, Math.PI, B.sx, B.sy, 120)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.4" />
        <path d={path((k) => -sshEnergy(k, v, w), -Math.PI, Math.PI, B.sx, B.sy, 120)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.4" />
      </svg>
      <p className="fig-dm-readout">
        <span>Winding number: <b>{n === null ? 'undefined, the loop hits 0' : n}</b></span>
        <span>Bulk gap 2|v − w|: <b>{num(sshGap(v, w), 2)}</b></span>
      </p>
    </div>
  )
}
