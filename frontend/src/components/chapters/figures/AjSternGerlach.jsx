import { useState } from 'react'
import { deg, probUpAtAngle, sternGerlachChain } from '../../../lib/qm/angularMomentum.js'
import SettledReadout from './SettledReadout'
import { Chips, Slider } from './AjControls.jsx'
import { svgStyle } from './ajShared.js'

/**
 * Fig. - Stern-Gerlach magnets in series.
 *
 * The first magnet measures Sz and only its + beam goes on. The second is
 * turned by α from z and only its + beam goes on. An optional third measures
 * Sz again and keeps both beams. The numbers are fractions of the beam that
 * left the first magnet on its + exit.
 */

const W = 350
const H = 120

function Magnet({ x, label }) {
  return (
    <g>
      <rect x={x} y="40" width="44" height="40" rx="3" fill="var(--surface-soft)" stroke="var(--border-strong)" />
      <text x={x + 22} y="64" fontSize="10" textAnchor="middle" fill="var(--text-primary)" fontFamily="var(--font-mono)">{label}</text>
    </g>
  )
}

export default function AjSternGerlach() {
  const [a, setA] = useState(90)
  const [third, setThird] = useState('z')
  const afterTwo = probUpAtAngle(deg(a))
  const zUp = sternGerlachChain(0, [deg(a), 0])
  const zDown = sternGerlachChain(0, [deg(a), deg(180)])
  const w = (f) => Math.max(0.5, 6 * f)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Slider label="α" value={a} min={0} max={180} step={10} onChange={setA} aria="Second magnet angle alpha" shown={`${a}°`} />
        <Chips label="Third magnet" options={[{ value: 'z', label: 'Third magnet: z' }, { value: 'none', label: 'No third magnet' }]} value={third} onChange={setThird} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(24)} role="img"
        aria-label={`After the second magnet at ${a} degrees, ${afterTwo.toFixed(3)} goes on.${third === 'z' ? ` The third magnet sends ${zUp.toFixed(3)} up and ${zDown.toFixed(3)} down.` : ''}`}>
        <line x1="4" y1="60" x2="30" y2="60" stroke="var(--ch-accent)" strokeWidth="3" />
        <Magnet x={30} label="z" />
        <line x1="74" y1="54" x2="118" y2="54" stroke="var(--ch-accent)" strokeWidth="3" />
        <line x1="74" y1="66" x2="92" y2="84" stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="3 2" />
        <text x="94" y="96" fontSize="8" fill="var(--text-muted)">blocked</text>
        <Magnet x={118} label={`${a}°`} />
        <line x1="162" y1="54" x2="206" y2="54" stroke="var(--ch-accent)" strokeWidth={w(afterTwo)} />
        <text x="184" y="44" fontSize="9" textAnchor="middle" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{afterTwo.toFixed(3)}</text>
        {third === 'z' && (
          <g>
            <Magnet x={206} label="z" />
            <line x1="250" y1="50" x2="300" y2="30" stroke="var(--signal)" strokeWidth={w(zUp)} />
            <line x1="250" y1="70" x2="300" y2="90" stroke="var(--signal)" strokeWidth={w(zDown)} />
            <text x="302" y="28" fontSize="9" fill="var(--text-secondary)" fontFamily="var(--font-mono)">↑ {zUp.toFixed(3)}</text>
            <text x="302" y="100" fontSize="9" fill="var(--text-secondary)" fontFamily="var(--font-mono)">↓ {zDown.toFixed(3)}</text>
          </g>
        )}
      </svg>

      <p className="fig-dm-readout">
        <span>Through the second magnet: <b>{afterTwo.toFixed(3)}</b></span>
        {third === 'z' && <span>Third magnet up: <b>{zUp.toFixed(3)}</b></span>}
        {third === 'z' && <span>Third magnet down: <b>{zDown.toFixed(3)}</b></span>}
      </p>
      <SettledReadout text={`Second magnet at ${a} degrees: ${afterTwo.toFixed(3)} passes.${third === 'z' ? ` Then up ${zUp.toFixed(3)}, down ${zDown.toFixed(3)}.` : ''}`} />
    </div>
  )
}
