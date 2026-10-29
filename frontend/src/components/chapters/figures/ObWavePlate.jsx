import { useState } from 'react'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import { Chips } from './snShared.jsx'
import { svgStyle } from './deShared.js'
import { H, through, describePolarisation } from '../../../lib/lab/optics.js'
import { describeText } from './obShared.js'

/**
 * Fig. - a wave plate on horizontal light.
 *
 * The figure traces the tip of the electric field over one period, the
 * polarisation ellipse, after a half or quarter wave plate whose fast axis
 * is at θ. A half wave plate turns the line to 2θ; a quarter wave plate at
 * 45° opens it into a circle.
 */

const R = 60
const C = 80

function ellipsePath(v) {
  let d = ''
  for (let i = 0; i <= 120; i += 1) {
    const t = (2 * Math.PI * i) / 120
    // Re(E e^{−iωt}) for each component.
    const ex = v[0][0] * Math.cos(t) + v[0][1] * Math.sin(t)
    const ey = v[1][0] * Math.cos(t) + v[1][1] * Math.sin(t)
    d += `${i ? 'L' : 'M'}${(C + R * ex).toFixed(1)} ${(C - R * ey).toFixed(1)}`
  }
  return d
}

export default function ObWavePlate() {
  const [plate, setPlate] = useState('hwp')
  const [theta, setTheta] = useState(22.5)
  const v = through(H, [{ type: plate, angle: theta }])
  const pol = describePolarisation(v)
  const text = describeText(pol)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Wave plate" value={plate} onChange={setPlate}
          options={[{ value: 'hwp', label: 'Half wave' }, { value: 'qwp', label: 'Quarter wave' }]} />
        <OsSlider label="Fast axis θ" value={theta} min={0} max={90} step={7.5} onChange={setTheta} aria="Fast axis angle in degrees" show={(t) => `${t}°`} />
      </div>
      <svg viewBox="0 0 160 160" style={svgStyle(12)} role="img" aria-label={`Horizontal light after a ${plate === 'hwp' ? 'half' : 'quarter'} wave plate at ${theta} degrees: ${text}.`}>
        <line x1={10} y1={C} x2={150} y2={C} stroke="var(--border-strong)" />
        <line x1={C} y1={10} x2={C} y2={150} stroke="var(--border-strong)" />
        <line x1={C - R} y1={C} x2={C + R} y2={C} stroke="var(--text-muted)" strokeDasharray="3 3" />
        <line x1={C - R * Math.cos((theta * Math.PI) / 180) * 1.15} y1={C + R * Math.sin((theta * Math.PI) / 180) * 1.15}
          x2={C + R * Math.cos((theta * Math.PI) / 180) * 1.15} y2={C - R * Math.sin((theta * Math.PI) / 180) * 1.15}
          stroke="var(--text-secondary)" strokeWidth="0.8" />
        <path d={ellipsePath(v)} fill="none" stroke="var(--signal)" strokeWidth="2" />
        <text x={148} y={C - 4} fontSize="8" textAnchor="end" fill="var(--text-secondary)">H</text>
        <text x={C + 4} y={16} fontSize="8" fill="var(--text-secondary)">V</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Light out: <b>{text}</b></span>
      </p>
      <SettledReadout text={`Light out: ${text}.`} />
    </div>
  )
}
