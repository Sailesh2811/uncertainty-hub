import { useState } from 'react'
import { freeDecay, purityOfBloch, STARTS } from '../../../lib/qm/openSystems.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import { svgStyle } from './deShared.js'

/**
 * Fig. - a closed evolution against an open one, on the x-z slice of the
 * Bloch ball.
 *
 * Both start in |1⟩ (the bottom of the disc). Closed: a unitary rotation
 * about y, which keeps the point on the circle, so the purity stays 1.
 * Open: relaxation with T1 = 50 µs, which moves the point straight up the
 * z axis, inside the disc. Its purity falls to ½ at the centre and returns
 * to 1 at |0⟩.
 */

const T1 = 50
const W = 220
const H = 200
const R = 80
const CX = W / 2
const CY = H / 2
const px = (x) => CX + R * x
const pz = (z) => CY - R * z
// The closed evolution turns half a circle in 150 µs.
const angleAt = (t) => (Math.PI * t) / 150

export default function OsClosedOpen() {
  const [t, setT] = useState(50)
  const closed = { x: -Math.sin(angleAt(t)), y: 0, z: -Math.cos(angleAt(t)) }
  const open = freeDecay(STARTS.one.bloch, t, { T1 })
  const pc = purityOfBloch(closed)
  const po = purityOfBloch(open)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="time t (µs)" value={t} min={0} max={150} step={5} onChange={setT} aria="Time in microseconds" />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(16)} role="img"
        aria-label={`The x-z slice of the Bloch ball at t = ${t} microseconds. Closed evolution on the circle, purity ${pc.toFixed(3)}. Open evolution at height ${open.z.toFixed(3)} on the z axis, purity ${po.toFixed(3)}.`}>
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="var(--border-strong)" />
        <line x1={CX - R} y1={CY} x2={CX + R} y2={CY} stroke="var(--border)" />
        <line x1={CX} y1={CY - R} x2={CX} y2={CY + R} stroke="var(--border)" />
        <text x={CX} y={CY - R - 6} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">|0⟩</text>
        <text x={CX} y={CY + R + 13} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">|1⟩</text>
        <text x={CX + R + 4} y={CY + 3} fontSize="9" fill="var(--text-muted)">x</text>
        <line x1={CX} y1={CY} x2={px(closed.x)} y2={pz(closed.z)} stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={px(closed.x)} cy={pz(closed.z)} r="5" fill="var(--ch-accent)" />
        <circle cx={px(open.x)} cy={pz(open.z)} r="5" fill="var(--signal)" />
        <text x={px(closed.x) - 8} y={pz(closed.z) - 8} fontSize="9" textAnchor="end" fill="var(--ch-accent)">closed</text>
        <text x={px(open.x) + 8} y={pz(open.z) + 3} fontSize="9" fill="var(--signal)">open</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Closed purity: <b>{pc.toFixed(3)}</b></span>
        <span>Open purity: <b>{po.toFixed(3)}</b></span>
        <span>Open P(1): <b>{((1 - open.z) / 2).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`At ${t} microseconds the closed state has purity ${pc.toFixed(3)} and the open state ${po.toFixed(3)}.`} />
    </div>
  )
}
