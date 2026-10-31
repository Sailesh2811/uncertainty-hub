import { useState } from 'react'
import { PIN_DEFAULT, apdBudget, optimumGain, excessNoise, dbmToW } from '../../../lib/comm/receivers.js'
import { Chips } from './snShared.jsx'
import Axes from './DeAxes.jsx'
import { svgStyle, scales, path } from './deShared.js'
import { num } from './rxShared.js'

/**
 * Fig. - Q against avalanche gain M at −30 dBm, 10 Gb/s, for two
 * multiplication materials. Gain lifts the signal above the thermal noise,
 * but the excess noise F(M) multiplies the shot noise too, so Q rises,
 * peaks and falls. The peak is the optimum gain; a smaller kA gives a higher,
 * later peak.
 */

const W = 280
const H = 170
const P = -30
const KAS = [{ value: 0.7, label: 'kA = 0.7' }, { value: 0.2, label: 'kA = 0.2' }]

export default function RxApd() {
  const [kA, setKa] = useState(0.7)
  const pW = dbmToW(P)
  const s = scales({ W, H, padL: 26, padR: 10, padT: 10, padB: 26, x0: 1, x1: 60, y0: 0, y1: 13 })
  const q = (m) => apdBudget(PIN_DEFAULT, pW, m, kA).q
  const best = optimumGain(PIN_DEFAULT, pW, kA)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Multiplication material" options={KAS} value={kA} onChange={setKa} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`With kA ${kA} the best gain at minus 30 dBm is ${num(best.m, 1)}, giving Q ${num(best.q, 2)}.`}>
        <Axes s={s} xTicks={[1, 20, 40, 60]} yTicks={[0, 6, 12]} xLabel="gain M" yLabel="Q" />
        <line x1={s.left} y1={s.sy(6)} x2={s.right} y2={s.sy(6)} stroke="var(--text-secondary)" strokeDasharray="3 3" />
        <text x={s.right - 2} y={s.sy(6) - 3} fontSize="7.5" textAnchor="end" fill="var(--text-secondary)">Q = 6</text>
        <path d={path(q, 1, 60, s.sx, s.sy, 240)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <circle cx={s.sx(best.m)} cy={s.sy(best.q)} r="3.5" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Q with no gain: <b>{num(q(1), 2)}</b></span>
        <span>Best gain: <b>{num(best.m, 1)}</b></span>
        <span>Q at the best gain: <b>{num(best.q, 2)}</b></span>
        <span>Excess noise there: <b>{num(excessNoise(best.m, kA), 2)}</b></span>
      </p>
    </div>
  )
}
