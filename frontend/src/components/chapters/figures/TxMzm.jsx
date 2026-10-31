import { useState } from 'react'
import { mzmTransfer, mzmLevels } from '../../../lib/comm/transmitters.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - The Mach-Zehnder modulator's transfer curve.
 *
 * Output power over input power against drive voltage, ½(1 + v cos(πV/Vπ))
 * with Vπ = 4 V. The bias sits at quadrature, 2 V, where the curve is
 * steepest and most nearly straight. The shaded band is the voltage swing;
 * where it meets the curve are the levels sent for a 1 and a 0.
 */

const W = 280
const H = 160
const VPI = 4
const BIAS = 2

export default function TxMzm() {
  const [swing, setSwing] = useState(2)
  const [v, setV] = useState(1)
  const lv = mzmLevels(BIAS, swing, VPI, v)
  const s = scales({ W, H, padL: 26, padR: 8, padT: 10, padB: 26, x0: 0, x1: 8, y0: 0, y1: 1.05 })
  const lo = BIAS - swing / 2
  const hi = BIAS + swing / 2
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Swing" options={[1, 2, 4].map((x) => ({ value: x, label: `${x} V` }))} value={swing} onChange={setSwing} />
        <Chips label="Visibility" options={[1, 0.99, 0.95].map((x) => ({ value: x, label: `v = ${x}` }))} value={v} onChange={setV} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Bias 2 volts, swing ${swing} volts, visibility ${v}: levels ${num(lv.hi, 3)} and ${num(lv.lo, 3)}.`}>
        <rect x={s.sx(lo)} y={s.top} width={s.sx(hi) - s.sx(lo)} height={s.bottom - s.top} fill="var(--ch-accent)" opacity="0.1" />
        <Axes s={s} xTicks={[0, 2, 4, 6, 8]} yTicks={[0, 0.5, 1]} xLabel="voltage (V)" yLabel="transmission" />
        <path d={path((V) => mzmTransfer(V, VPI, v), 0, 8, s.sx, s.sy, 200)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <line x1={s.sx(BIAS)} y1={s.bottom} x2={s.sx(BIAS)} y2={s.top} stroke="var(--text-secondary)" strokeDasharray="3 2" />
        <circle cx={s.sx(lo)} cy={s.sy(lv.hi)} r="3" fill="var(--text-primary)" />
        <circle cx={s.sx(hi)} cy={s.sy(lv.lo)} r="3" fill="var(--text-primary)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Level for 1: <b>{num(lv.hi, 3)}</b></span>
        <span>Level for 0: <b>{num(lv.lo, 3)}</b></span>
        <span>Extinction: <b>{Number.isFinite(lv.erDb) ? `${num(lv.erDb, 1)} dB` : 'infinite'}</b></span>
      </p>
    </div>
  )
}
