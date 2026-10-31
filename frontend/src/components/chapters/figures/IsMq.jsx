import { useState } from 'react'
import { bruteForceBits } from '../../../lib/pqc/isogenyMultivariate.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - the cost of forging an oil-and-vinegar style signature by guessing.
 * A random input hits m chosen target values in GF(q) with probability
 * q⁻ᵐ, so guessing takes about qᵐ tries: m log₂ q bits of work. The lines
 * are q = 31 (the lesson's toy field) and q = 256 (a byte); the dashed line
 * is 128 bits. Guessing is only the simplest attack: algebraic attacks are
 * faster, which is why real parameters are larger than this line suggests.
 */

const W = 300
const H = 170

export default function IsMq() {
  const [q, setQ] = useState(31)
  const [m, setM] = useState(2)
  const s = scales({ W, H, padL: 34, x0: 0, x1: 60, y0: 0, y1: 480 })
  const line = (qq) => `M${s.sx(0)} ${s.sy(0)} L${s.sx(60)} ${s.sy(bruteForceBits(qq, 60))}`
  const bits = bruteForceBits(q, m)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Field size q" value={q} onChange={setQ}
          options={[{ value: 31, label: 'q = 31' }, { value: 256, label: 'q = 256' }]} />
        <OsSlider label="Equations m" value={m} min={1} max={60} step={1} onChange={setM} aria="Number of equations m" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Guessing m equations over GF(${q}) takes ${bits.toFixed(1)} bits of work at m = ${m}.`}>
        <Axes s={s} xTicks={[0, 20, 40, 60]} yTicks={[0, 128, 256, 384]} xLabel="equations m" yLabel="bits of work" />
        <line x1={s.left} y1={s.sy(128)} x2={s.right} y2={s.sy(128)} stroke="var(--text-secondary)" strokeDasharray="3 3" />
        <text x={s.right} y={s.sy(128) - 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">128 bits</text>
        <path d={line(256)} fill="none" stroke={q === 256 ? 'var(--ch-accent)' : 'var(--border-strong)'} strokeWidth={q === 256 ? 2 : 1} />
        <path d={line(31)} fill="none" stroke={q === 31 ? 'var(--ch-accent)' : 'var(--border-strong)'} strokeWidth={q === 31 ? 2 : 1} />
        <circle cx={s.sx(m)} cy={s.sy(Math.min(480, bits))} r="3.5" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Tries about q<sup>m</sup> = 2<sup>{bits.toFixed(1)}</sup></span>
        <span>Over 128 bits <b>{bits >= 128 ? 'yes' : 'no'}</b></span>
      </p>
      <SettledReadout text={`q ${q}, ${m} equations: about 2 to the ${bits.toFixed(1)} guesses.`} />
    </div>
  )
}
