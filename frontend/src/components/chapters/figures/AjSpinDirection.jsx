import { useState } from 'react'
import { deg, direction, expectationS, probUpAtAngle } from '../../../lib/qm/angularMomentum.js'
import SettledReadout from './SettledReadout'
import { Slider } from './AjControls.jsx'
import { project, signed, svgStyle } from './ajShared.js'

/**
 * Fig. - a spin one half pointing along (θ, φ).
 *
 * The state cos(θ/2)|↑⟩ + e^{iφ} sin(θ/2)|↓⟩ is spin up along the unit
 * vector at polar angle θ and azimuth φ. The readout gives the two
 * amplitudes, the expectation ⟨S⟩ = (ħ/2)(that vector), and the chance a
 * measurement of Sz gives +ħ/2.
 */

const W = 240
const H = 200
const CX = 120
const CY = 100
const R = 72

export default function AjSpinDirection() {
  const [th, setTh] = useState(90)
  const [ph, setPh] = useState(0)
  const n = direction(deg(th), deg(ph))
  const s = expectationS(deg(th), deg(ph))
  const tip = project(n, CX, CY, R)
  const up = project([0, 0, 1], CX, CY, R)
  const down = project([0, 0, -1], CX, CY, R)
  const pUp = probUpAtAngle(deg(th))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Slider label="θ" value={th} min={0} max={180} step={5} onChange={setTh} aria="Polar angle theta" shown={`${th}°`} />
        <Slider label="φ" value={ph} min={0} max={355} step={5} onChange={setPh} aria="Azimuth phi" shown={`${ph}°`} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`Spin along theta ${th} degrees, phi ${ph} degrees. Chance of up along z ${pUp.toFixed(3)}.`}>
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="var(--border)" />
        <ellipse cx={CX} cy={CY} rx={R} ry={R * 0.3} fill="none" stroke="var(--border)" strokeDasharray="3 3" />
        <line x1={down[0]} y1={down[1]} x2={up[0]} y2={up[1]} stroke="var(--border-strong)" />
        <text x={up[0] + 5} y={up[1] - 2} fontSize="10" fill="var(--text-muted)">↑ (+z)</text>
        <text x={down[0] + 5} y={down[1] + 10} fontSize="10" fill="var(--text-muted)">↓ (−z)</text>
        <line x1={CX} y1={CY} x2={tip[0]} y2={tip[1]} stroke="var(--ch-accent)" strokeWidth="2.5" />
        <circle cx={tip[0]} cy={tip[1]} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Amplitudes: <b>{Math.cos(deg(th) / 2).toFixed(3)}</b> and <b>{Math.sin(deg(th) / 2).toFixed(3)}</b> with phase <b>{ph}°</b></span>
        <span>⟨S⟩: <b>({s.map((x) => signed(x)).join(', ')}) ħ</b></span>
        <span>P(Sz = +ħ/2): <b>{pUp.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Theta ${th}, phi ${ph}: chance of up along z ${pUp.toFixed(3)}.`} />
    </div>
  )
}
