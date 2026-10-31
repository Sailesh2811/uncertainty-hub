import { useState } from 'react'
import { t2Of } from '../../../lib/qm/openSystems.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - T1 and T2 from the closed-form solution.
 *
 * Accent: the excited population of a qubit that starts in |1⟩,
 * e^(−t/T1). Cyan: the coherence of a qubit that starts in |+⟩, as a
 * fraction of its starting value, e^(−t/T2), with 1/T2 = 1/(2T1) + 1/Tφ.
 * The last stop of the Tφ slider is "∞": no pure dephasing, T2 = 2T1.
 */

const W = 280
const H = 160
const TMAX = 300
const s = scales({ W, H, x0: 0, x1: TMAX, y0: 0, y1: 1 })
const TP_INF = 1000
const showTp = (v) => (v >= TP_INF ? '∞' : String(v))

export default function OsDecay() {
  const [t1, setT1] = useState(100)
  const [tpRaw, setTp] = useState(200)
  const tp = tpRaw >= TP_INF ? Infinity : tpRaw
  const t2 = t2Of(t1, tp)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="T1 (µs)" value={t1} min={20} max={200} step={10} onChange={setT1} aria="T1 in microseconds" />
        <OsSlider label="Tφ (µs)" value={tpRaw} min={20} max={TP_INF} step={20} onChange={setTp} aria="Pure dephasing time in microseconds" show={showTp}
          valueText={tpRaw >= TP_INF ? 'infinite' : `${tpRaw} microseconds`} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Population and coherence decay. T1 ${t1}, T phi ${showTp(tpRaw)}, T2 ${t2.toFixed(1)} microseconds.`}>
        <Axes s={s} xTicks={[0, 100, 200, 300]} yTicks={[0, 0.5, 1]} xLabel="t (µs)" />
        <path d={path((x) => Math.exp(-x / t1), 0, TMAX, s.sx, s.sy, 150)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path((x) => Math.exp(-x / t2), 0, TMAX, s.sx, s.sy, 150)} fill="none" stroke="var(--signal)" strokeWidth="2" />
        <text x={s.sx(8)} y={s.top + 18} fontSize="8" fill="var(--ch-accent)">P(1) from |1⟩</text>
        <text x={s.sx(8)} y={s.top + 30} fontSize="8" fill="var(--signal)">coherence from |+⟩</text>
      </svg>

      <p className="fig-dm-readout">
        <span>T2: <b>{t2.toFixed(1)} µs</b></span>
        <span>T2 / 2T1: <b>{(t2 / (2 * t1)).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`T1 ${t1}, T phi ${showTp(tpRaw)}: T2 is ${t2.toFixed(1)} microseconds.`} />
    </div>
  )
}
