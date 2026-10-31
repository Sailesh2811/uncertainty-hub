import { useState } from 'react'
import { pinBandwidth, bestWidth } from '../../../lib/comm/receivers.js'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { svgStyle, scales, path } from './deShared.js'
import { num } from './rxShared.js'

/**
 * Fig. - How fast a PIN photodiode can be. A 30 µm diameter InGaAs diode
 * (εr = 12.9) into 50 Ω, carriers at 10⁵ m/s. A wider depletion layer W
 * makes carriers take longer to cross (τtr = W/vd) but lowers the
 * capacitance, so the RC time falls (τRC = Rε A/W). The bandwidth
 * 1/(2π(τtr + τRC)) peaks where the two times are equal.
 */

const AREA = Math.PI * (15e-6) ** 2
const W = 280
const H = 170

export default function RxSpeed() {
  const [wUm, setW] = useState(1)
  const b = pinBandwidth({ widthM: wUm * 1e-6, areaM2: AREA })
  const best = bestWidth({ areaM2: AREA }) * 1e6
  const s = scales({ W, H, padL: 26, padR: 10, padT: 10, padB: 26, x0: 0.2, x1: 4, y0: 0, y1: 14 })
  const f3 = (x) => pinBandwidth({ widthM: x * 1e-6, areaM2: AREA }).f3 / 1e9

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Depletion width W" value={wUm} min={0.25} max={4} step={0.25} onChange={setW}
          aria="Depletion width in micrometres" show={(v) => `${num(v, 2)} µm`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At a depletion width of ${wUm} micrometres the bandwidth is ${num(b.f3 / 1e9, 1)} gigahertz.`}>
        <Axes s={s} xTicks={[1, 2, 3, 4]} yTicks={[0, 5, 10]} xLabel="W (µm)" yLabel="Bandwidth (GHz)" />
        <path d={path(f3, 0.2, 4, s.sx, s.sy, 200)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" />
        <line x1={s.sx(best)} y1={s.top} x2={s.sx(best)} y2={s.bottom} stroke="var(--text-secondary)" strokeDasharray="3 3" />
        <text x={s.sx(best) + 3} y={s.top + 8} fontSize="7.5" fill="var(--text-secondary)">best W</text>
        <circle cx={s.sx(wUm)} cy={s.sy(b.f3 / 1e9)} r="3.5" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Transit time: <b>{num(b.tTr * 1e12, 2)} ps</b></span>
        <span>Capacitance: <b>{num(b.cap * 1e15, 1)} fF</b></span>
        <span>RC time: <b>{num(b.tRc * 1e12, 2)} ps</b></span>
        <span>Bandwidth: <b>{num(b.f3 / 1e9, 2)} GHz</b></span>
      </p>
    </div>
  )
}
