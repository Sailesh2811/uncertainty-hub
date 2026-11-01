import { useMemo } from 'react'
import { pmdWalk, randomWalkMean } from '../../../lib/comm/fibres.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Polarisation mode dispersion as a random walk.
 *
 * A fibre is modelled as 100 short sections, each adding a delay δ between
 * two polarisations along a random direction. Three seeded fibres (thin
 * lines) wander; the dashed curve is the average over many fibres,
 * δ √(8N/(3π)), which grows as √N.
 */

const N = 100
const SEEDS = [1, 2, 3]
const W = 280
const H = 150

export default function FbPmd() {
  const walks = useMemo(() => SEEDS.map((sd) => pmdWalk(N, 1, sd)), [])
  const top = Math.max(16, ...walks.flat())
  const s = scales({ W, H, padL: 26, padR: 8, padT: 8, padB: 26, x0: 0, x1: N, y0: 0, y1: top })

  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Three random fibres end with delays of ${walks.map((w) => num(w[N], 1)).join(', ')} section delays after ${N} sections; the average is ${num(randomWalkMean(N), 1)}.`}>
        <Axes s={s} xTicks={[0, 25, 50, 75, 100]} yTicks={[0, Math.round(top / 2), Math.round(top)]} xLabel="sections N" yLabel="delay (δ)" />
        {walks.map((w, i) => (
          <path key={SEEDS[i]} d={w.map((v, j) => `${j ? 'L' : 'M'}${s.sx(j).toFixed(1)} ${s.sy(v).toFixed(1)}`).join('')}
            fill="none" stroke="var(--ch-accent)" strokeOpacity={0.45 + 0.2 * i} strokeWidth="1.1" />
        ))}
        <path d={path((n) => randomWalkMean(n), 0, N, s.sx, s.sy, 100)} fill="none" stroke="var(--text-primary)" strokeDasharray="4 3" strokeWidth="1.3" />
      </svg>
      <p className="fig-dm-readout">
        {walks.map((w, i) => <span key={SEEDS[i]}>Fibre {SEEDS[i]}: <b>{num(w[N], 1)} δ</b></span>)}
        <span>Average: <b>{num(randomWalkMean(N), 1)} δ</b></span>
      </p>
    </div>
  )
}
