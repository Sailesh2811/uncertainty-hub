import { useState } from 'react'
import { blochOut, holevoOf, holevoCapacity, onCircle } from '../../../lib/info/capacity.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'

/**
 * Fig. - the Holevo quantity of a two-state code through a depolarising
 * channel.
 *
 * Alice sends |0⟩ or a second state at angle θ from it on the x-z circle,
 * with equal odds. The outer circle is the Bloch ball's x-z slice; the inner
 * one is where pure states land after the channel, shrunk by (1 − p). The
 * two outputs and their average are drawn; χ is computed from them. χ is
 * largest when the two inputs are opposite, θ = 180°.
 */

const S = 200
const R = 76
const c = S / 2
const px = (x) => c + R * x
const pz = (z) => c - R * z

export default function CapHolevo() {
  const [p, setP] = useState(0.2)
  const [deg, setDeg] = useState(90)
  const theta = (deg * Math.PI) / 180
  const ens = [{ w: 0.5, r: onCircle(0) }, { w: 0.5, r: onCircle(theta) }]
  const outs = ens.map((e) => blochOut('depolarizing', p, e.r))
  const avg = { x: (outs[0].x + outs[1].x) / 2, z: (outs[0].z + outs[1].z) / 2 }
  const chi = holevoOf('depolarizing', p, ens)
  const best = holevoCapacity('depolarizing', p)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Depolarising p" value={p} min={0} max={1} step={0.05} onChange={setP} aria="Depolarising probability" show={(v) => v.toFixed(2)} />
        <OsSlider label="Second state θ" value={deg} min={0} max={180} step={15} onChange={setDeg} aria="Angle of the second state in degrees" show={(v) => `${v}°`} valueText={`${deg} degrees`} />
      </div>

      <svg viewBox={`0 0 ${S} ${S}`} style={{ maxWidth: '15rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
        aria-label={`Two inputs, |0⟩ and a state at ${deg} degrees, through a depolarising channel with p ${p.toFixed(2)}. The Holevo quantity is ${chi.toFixed(3)} bits.`}>
        <circle cx={c} cy={c} r={R} fill="none" stroke="var(--border-strong)" />
        <circle cx={c} cy={c} r={R * (1 - p)} fill="none" stroke="var(--border)" strokeDasharray="3 3" />
        <line x1={c - R} y1={c} x2={c + R} y2={c} stroke="var(--border)" />
        <line x1={c} y1={c - R} x2={c} y2={c + R} stroke="var(--border)" />
        <text x={c} y={c - R - 5} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">|0⟩</text>
        <text x={c} y={c + R + 12} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">|1⟩</text>
        <text x={c + R + 4} y={c + 3} fontSize="9" fill="var(--text-muted)">x</text>
        {ens.map((e, i) => (
          <circle key={`in${i}`} cx={px(e.r.x)} cy={pz(e.r.z)} r="3.5" fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" />
        ))}
        {outs.map((r, i) => (
          <g key={`out${i}`}>
            <line x1={c} y1={c} x2={px(r.x)} y2={pz(r.z)} stroke="var(--ch-accent)" strokeWidth="2" />
            <circle cx={px(r.x)} cy={pz(r.z)} r="3.5" fill="var(--ch-accent)" />
          </g>
        ))}
        <circle cx={px(avg.x)} cy={pz(avg.z)} r="4" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>χ for this pair: <b>{chi.toFixed(3)}</b></span>
        <span>Best χ, θ = 180°: <b>{best.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`p ${p.toFixed(2)}, second state at ${deg} degrees: chi ${chi.toFixed(3)} bits, best ${best.toFixed(3)}.`} />
    </div>
  )
}
