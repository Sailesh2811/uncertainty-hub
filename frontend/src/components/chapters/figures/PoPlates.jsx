import { useState } from 'react'
import { STATES, poincare, through, nameOf, pbs, bloch, plateRotation } from '../../../lib/qcomm/polarisation.js'
import { svgStyle } from './snScales.js'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import PoSphereView from './PoSphereView.jsx'
import { triple } from './poShared.js'
import { num } from './nlShared.js'

/**
 * Fig. - A wave plate turns the sphere; a polarising beam splitter measures.
 *
 * Choose the input (H, D or R), a half or quarter wave plate and its
 * fast-axis angle. The muted arrow is the input and the coloured arrow the
 * output. The plate turns the sphere by 180° (half wave) or 90° (quarter
 * wave) about the axis in the S1, S2 plane at twice its angle. The PBS then
 * sends H to the transmitted port and V to the reflected one. H through a
 * half wave plate at 22.5° becomes D and splits 0.50 : 0.50; at 45° it
 * becomes V. A quarter wave plate at −45° turns H into R, and one at 0°
 * turns D into R.
 */

const sign = (a) => `${a < 0 ? '−' : ''}${Math.abs(a)}°`

export default function PoPlates() {
  const [input, setInput] = useState('H')
  const [type, setType] = useState('hwp')
  const [angle, setAngle] = useState(22.5)
  const out = through(STATES[input], [{ type, angle }])
  const split = pbs(out)
  const rot = plateRotation(type, angle)
  const named = nameOf(out)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Input" options={['H', 'D', 'R'].map((k) => ({ value: k, label: k }))} value={input} onChange={setInput} />
        <Chips label="Plate" options={[{ value: 'hwp', label: 'Half wave' }, { value: 'qwp', label: 'Quarter wave' }]} value={type} onChange={setType} />
        <OsSlider label="Fast axis" value={angle} min={-90} max={90} step={7.5} onChange={setAngle}
          aria="Fast axis angle" show={sign} />
      </div>
      <svg viewBox="0 0 230 156" style={svgStyle(19)} role="img"
        aria-label={`Input ${input}, output ${named ?? triple(bloch(out))}, transmitted ${num(split.transmit, 2)}.`}>
        <PoSphereView marks={[{ p: poincare(STATES[input]), tone: 'muted' }, { p: poincare(out) }]} />
        <text x={168} y={30} fontSize="8" fill="var(--text-secondary)">PBS</text>
        {[['T', split.transmit, 50], ['R', split.reflect, 100]].map(([k, p, y]) => (
          <g key={k}>
            <rect x={168} y={y} width={50} height={14} fill="none" stroke="var(--border-strong)" />
            <rect x={168} y={y} width={50 * p} height={14} fill="var(--ch-accent, var(--accent))" />
            <text x={168} y={y - 3} fontSize="7" fill="var(--text-muted)">{k === 'T' ? 'transmitted (H)' : 'reflected (V)'}</text>
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Output: <b>{named ? `|${named}⟩` : triple(bloch(out))}</b></span>
        <span>Turn: <b>{rot.turn}° about the axis at {rot.axisAngle}°</b></span>
        <span>Transmitted : reflected: <b>{num(split.transmit, 2)} : {num(split.reflect, 2)}</b></span>
      </p>
    </div>
  )
}
