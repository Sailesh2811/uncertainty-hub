import { useState } from 'react'
import { liPower, thresholdCurrent, slopeEfficiency, dBm } from '../../../lib/comm/transmitters.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - The laser's light-current (LI) curve.
 *
 * Output power against drive current for the lesson's laser: nothing below
 * the threshold Ith = 14.29 mA, then a straight line of slope η0 hν/q =
 * 0.240 mW per mA. The slider places a working point and reads its power in
 * milliwatts and dBm.
 */

const W = 280
const H = 160

export default function TxLi() {
  const [mA, setMA] = useState(30)
  const Ith = thresholdCurrent() * 1e3
  const P = liPower(mA / 1e3) * 1e3
  const s = scales({ W, H, padL: 26, padR: 8, padT: 10, padB: 26, x0: 0, x1: 40, y0: 0, y1: 7 })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Current" value={mA} min={0} max={40} step={1} onChange={setMA} aria="Drive current in milliamps" show={(v) => `${v} mA`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`LI curve: threshold ${num(Ith, 2)} milliamps; at ${mA} milliamps the output is ${num(P, 2)} milliwatts.`}>
        <Axes s={s} xTicks={[0, 10, 20, 30, 40]} yTicks={[0, 2, 4, 6]} xLabel="current (mA)" yLabel="power (mW)" />
        <path d={path((i) => liPower(i / 1e3) * 1e3, 0, 40, s.sx, s.sy, 160)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <line x1={s.sx(Ith)} y1={s.bottom} x2={s.sx(Ith)} y2={s.top} stroke="var(--text-secondary)" strokeDasharray="3 2" />
        <text x={s.sx(Ith) + 3} y={s.top + 8} fontSize="8" fill="var(--text-secondary)">threshold</text>
        <circle cx={s.sx(mA)} cy={s.sy(P)} r="3" fill="var(--text-primary)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Threshold: <b>{num(Ith, 2)} mA</b></span>
        <span>Slope: <b>{num(slopeEfficiency(), 3)} mW/mA</b></span>
        <span>Power: <b>{num(P, 2)} mW</b>{P > 0 ? <> = <b>{num(dBm(P), 2)} dBm</b></> : null}</span>
      </p>
    </div>
  )
}
