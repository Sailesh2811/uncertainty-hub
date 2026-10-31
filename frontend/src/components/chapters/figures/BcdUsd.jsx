import { useState } from 'react'
import { fibre, usdThreshold } from '../../../lib/qcomm/protocols.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { ANGLES } from './bcdShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - when the USD attack hides in the loss.
 *
 * The solid curve is the fibre's transmittance at 0.21 dB/km, the share of
 * photons Bob expects. The flat line is 1 − s, the share Eve can deliver
 * after unambiguous discrimination over a lossless line. Where the curve
 * drops below the line, Eve can supply every photon Bob expects, add loss
 * to match, and know every bit he keeps.
 */

const W = 260
const H = 150
const P = 30
const LMAX = 60
const sx = lin(0, LMAX, P, W - 10)
const sy = lin(0, 1, H - P, 12)

export default function BcdUsd() {
  const [theta, setTheta] = useState(45)
  const th = usdThreshold(theta)
  const path = Array.from({ length: 61 }, (_, L) => `${L ? 'L' : 'M'}${sx(L).toFixed(1)},${sy(fibre(L)).toFixed(1)}`).join(' ')
  const xc = Math.min(th.km, LMAX)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Angle between the states" options={ANGLES.map((a) => ({ value: a, label: `θ = ${a}°` }))} value={theta} onChange={setTheta} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Fibre transmittance against distance and Eve's USD share ${th.transmittance.toFixed(3)}; they cross at ${th.km.toFixed(1)} km.`}>
        <line x1={P} y1={H - P} x2={W - 10} y2={H - P} stroke="var(--border)" />
        <line x1={P} y1={12} x2={P} y2={H - P} stroke="var(--border)" />
        {[0, 20, 40, 60].map((x) => <text key={x} x={sx(x)} y={H - P + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{x}</text>)}
        {[0, 0.5, 1].map((y) => <text key={y} x={P - 4} y={sy(y) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{y}</text>)}
        <text x={(W + P) / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">distance (km)</text>
        <rect x={sx(xc)} y={12} width={sx(LMAX) - sx(xc)} height={H - P - 12} fill="var(--surface-muted)" />
        <path d={path} fill="none" stroke="var(--text-primary)" strokeWidth="2" />
        <line x1={P} y1={sy(th.transmittance)} x2={W - 10} y2={sy(th.transmittance)} stroke="var(--ch-accent, var(--accent))" strokeWidth="2" strokeDasharray="5 3" />
        <text x={W - 12} y={sy(th.transmittance) - 4} fontSize="8" textAnchor="end" fill="var(--ch-accent, var(--accent))">Eve: 1 − s</text>
        <text x={sx(2)} y={sy(0.95)} fontSize="8" fill="var(--text-primary)">fibre</text>
        {th.km < LMAX && <text x={sx(xc) + 4} y={sy(0.8)} fontSize="8" fill="var(--text-secondary)">Eve invisible</text>}
      </svg>
      <p className="fig-dm-readout">
        <span>Eve&apos;s share 1 − s: <b>{th.transmittance.toFixed(3)}</b></span>
        <span>Loss: <b>{th.db.toFixed(2)} dB</b></span>
        <span>Fibre: <b>{th.km.toFixed(1)} km</b></span>
      </p>
      <SettledReadout text={`At ${theta} degrees the USD attack becomes invisible beyond ${th.km.toFixed(1)} kilometres of fibre.`} />
    </div>
  )
}
