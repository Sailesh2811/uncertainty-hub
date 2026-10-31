import { useState } from 'react'
import { surprise } from '../../../lib/info/shannon.js'
import { scales, path, svgStyle } from './deShared.js'
import Axes from './DeAxes.jsx'
import { ShSlider } from './ShControls.jsx'
import { bits } from './shShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - surprise, −log₂ p, and why it adds.
 *
 * The curve is the surprise of an outcome against its probability p. Two
 * sliders choose two independent outcomes; the readout shows that the
 * surprise of both happening, −log₂ (p q), is the sum of the two surprises.
 */

const W = 280
const H = 170
const s = scales({ W, H, padL: 28, x0: 0, x1: 1, y0: 0, y1: 7 })

export default function ShSurprise() {
  const [p, setP] = useState(0.5)
  const [q, setQ] = useState(0.25)
  const sp = surprise(p)
  const sq = surprise(q)
  const both = surprise(p * q)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <ShSlider label="p" value={p} min={0.01} max={1} step={0.01} onChange={setP} aria="Probability p of the first outcome" />
        <ShSlider label="q" value={q} min={0.01} max={1} step={0.01} onChange={setQ} aria="Probability q of the second outcome" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Surprise against probability. p = ${p.toFixed(2)} has surprise ${bits(sp, 2)} bits; q = ${q.toFixed(2)} has ${bits(sq, 2)} bits.`}>
        <Axes s={s} xTicks={[0, 0.25, 0.5, 0.75, 1]} yTicks={[0, 1, 2, 3, 4, 5, 6, 7]} xLabel="probability" yLabel="surprise (bits)" />
        <path d={path(surprise, 0.008, 1, s.sx, s.sy, 240, 0, 7)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {[[p, sp, 'p'], [q, sq, 'q']].map(([x, y, name]) => (
          <g key={name}>
            <line x1={s.sx(x)} y1={s.bottom} x2={s.sx(x)} y2={s.sy(Math.min(7, y))} stroke="var(--border-strong)" strokeDasharray="2 3" />
            <circle cx={s.sx(x)} cy={s.sy(Math.min(7, y))} r="4" fill="var(--signal)" />
            <text x={s.sx(x) + 6} y={s.sy(Math.min(7, y)) - 4} fontSize="9" fill="var(--text-secondary)">{name}</text>
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Surprise of p: <b>{bits(sp, 2)}</b></span>
        <span>Surprise of q: <b>{bits(sq, 2)}</b></span>
        <span>Both, p × q = {(p * q).toFixed(4)}: <b>{bits(both, 2)}</b></span>
      </p>
      <SettledReadout text={`Surprise ${bits(sp, 2)} plus ${bits(sq, 2)} equals ${bits(both, 2)} bits for both outcomes.`} />
    </div>
  )
}
