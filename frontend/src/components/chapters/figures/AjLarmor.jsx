import { useState } from 'react'
import { larmorFrequency, sxOfTime } from '../../../lib/qm/angularMomentum.js'
import SettledReadout from './SettledReadout'
import { Chips, Slider } from './AjControls.jsx'
import { fmtHz, fmtTime, signed, svgStyle } from './ajShared.js'

/**
 * Fig. - Larmor precession.
 *
 * A spin starts along x in a field B along z. Seen from above (left), it
 * turns round z at the Larmor frequency f = (γ/2π)B and keeps its angle to
 * z. On the right, ⟨Sx⟩ over two turns, with the chosen time marked. Time is
 * in turns, t/T, so the plot has the same shape for any field; the readout
 * gives the period in seconds.
 */

const W = 300
const H = 130
const CX = 60
const CY = 65
const R = 45

export default function AjLarmor() {
  const [particle, setParticle] = useState('proton')
  const [B, setB] = useState(1)
  const [turns, setTurns] = useState(0.25)
  const f = larmorFrequency(particle, B)
  const phi = 2 * Math.PI * turns
  const sx = sxOfTime(2 * Math.PI, turns)
  const tip = [CX + R * Math.cos(phi), CY - R * Math.sin(phi)]
  const px = (t) => 130 + (160 * t) / 2
  const py = (v) => CY - 90 * v
  let d = ''
  for (let i = 0; i <= 200; i += 1) {
    const t = (2 * i) / 200
    d += `${i ? 'L' : 'M'}${px(t).toFixed(1)} ${py(sxOfTime(2 * Math.PI, t)).toFixed(1)}`
  }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Particle" options={[{ value: 'proton', label: 'Proton' }, { value: 'electron', label: 'Electron' }]} value={particle} onChange={setParticle} />
        <Slider label="B (T)" value={B} min={0.05} max={2} step={0.05} onChange={setB} aria="Magnetic field in tesla" shown={B.toFixed(2)} />
        <Slider label="t / T" value={turns} min={0} max={2} step={0.05} onChange={setTurns} aria="Time in turns" shown={turns.toFixed(2)} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(24)} role="img"
        aria-label={`${particle} in ${B.toFixed(2)} tesla precesses at ${fmtHz(f)}. After ${turns.toFixed(2)} turns, the x component of spin is ${signed(sx)}.`}>
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="var(--border)" />
        <line x1={CX - R - 6} y1={CY} x2={CX + R + 6} y2={CY} stroke="var(--border-strong)" />
        <line x1={CX} y1={CY + R + 6} x2={CX} y2={CY - R - 6} stroke="var(--border-strong)" />
        <text x={CX + R + 8} y={CY + 3} fontSize="9" fill="var(--text-muted)">x</text>
        <text x={CX + 3} y={CY - R - 8} fontSize="9" fill="var(--text-muted)">y</text>
        <text x={CX - 4} y={CY + R + 18} fontSize="8" fill="var(--text-muted)">B out of page</text>
        <line x1={CX} y1={CY} x2={tip[0]} y2={tip[1]} stroke="var(--ch-accent)" strokeWidth="2.5" />
        <circle cx={tip[0]} cy={tip[1]} r="4" fill="var(--ch-accent)" />

        <line x1={px(0)} y1={py(0)} x2={px(2)} y2={py(0)} stroke="var(--border-strong)" />
        <text x={px(0) - 4} y={py(0.5) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">½</text>
        <text x={px(0) - 4} y={py(-0.5) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">−½</text>
        {[0, 1, 2].map((t) => <text key={t} x={px(t)} y={H - 4} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
        <text x={px(2)} y={py(0) - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">t / T</text>
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" />
        <circle cx={px(turns)} cy={py(sx)} r="4" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Larmor frequency: <b>{fmtHz(f)}</b></span>
        <span>Period T: <b>{fmtTime(1 / f)}</b></span>
        <span>⟨Sx⟩: <b>{signed(sx)} ħ</b></span>
      </p>
      <SettledReadout text={`${particle}, ${B.toFixed(2)} tesla: ${fmtHz(f)}.`} />
    </div>
  )
}
