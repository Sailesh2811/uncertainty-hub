import { useState } from 'react'
import { meanFieldM, CURIE_T } from '../../../lib/materials/magnetism.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num, whole } from './nlShared.js'

/**
 * Fig. - The mean-field magnetisation m against T/Tc, one curve for every
 * material, with four real ferromagnets placed on it at the chosen
 * temperature by their Curie temperatures.
 */

const TEMPS = [4, 300, 600, 1000]
const W = 280
const H = 180

export default function MgOrder() {
  const [T, setT] = useState(300)
  const s = scales({ W, H, padL: 28, padR: 14, padT: 14, padB: 26, x0: 0, x1: 1.3, y0: 0, y1: 1.05 })
  const keys = Object.keys(CURIE_T)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Temperature" options={TEMPS.map((t) => ({ value: t, label: `${whole(t)} K` }))} value={T} onChange={setT} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At ${T} kelvin: ${keys.map((k) => `${CURIE_T[k].name} m = ${num(meanFieldM(T, CURIE_T[k].Tc), 3)}`).join(', ')}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="T / Tc" yLabel="m" />
        <path d={path((x) => meanFieldM(x, 1), 0.01, 1.3, s.sx, s.sy, 200)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
        {keys.map((k, i) => {
          const x = Math.min(1.28, T / CURIE_T[k].Tc)
          const y = meanFieldM(T, CURIE_T[k].Tc)
          return (
            <g key={k}>
              <circle cx={s.sx(x)} cy={s.sy(y)} r="3.5" fill="var(--signal)" />
              <text x={s.sx(x) - 4} y={s.sy(y) - 5 - 9 * (i % 2)} fontSize="8" textAnchor="end" fill="var(--text-primary)">{k}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        {keys.map((k) => (
          <span key={k}>{CURIE_T[k].name} ({whole(CURIE_T[k].Tc)} K): <b>{num(meanFieldM(T, CURIE_T[k].Tc), 3)}</b></span>
        ))}
      </p>
    </div>
  )
}
