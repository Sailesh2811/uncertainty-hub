import { useState } from 'react'
import { repeatProbability } from '../../../lib/sensing/measurementTheory.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { svgStyle, scales, path } from './deShared.js'

/**
 * Fig. - repeat a measurement of σz after a wait t.
 *
 * QND (cyan): the Hamiltonian is (ω/2)σz, which commutes with σz, so the
 * second reading always repeats the first. Not QND (accent): the
 * Hamiltonian is (ω/2)σx, the state precesses away, and the repeat
 * probability is (1 + cos ωt)/2. ω/2π = 1 MHz.
 */

const W = 280
const H = 140
const OMEGA = 2 * Math.PI // per µs: ω/2π = 1 MHz

export default function MtQnd() {
  const [ns, setNs] = useState(100)
  const t = ns / 1000
  const s = scales({ W, H, padL: 28, padB: 26, x0: 0, x1: 1, y0: 0, y1: 1.05 })
  const non = repeatProbability('non', OMEGA, t)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="wait t (ns)" value={ns} min={0} max={1000} step={50} onChange={setNs} aria="Wait between the two measurements in nanoseconds" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`After ${ns} nanoseconds the QND reading repeats with probability 1 and the other with probability ${non.toFixed(3)}.`}>
        <Axes s={s} xTicks={[0, 0.25, 0.5, 0.75, 1]} yTicks={[0, 0.5, 1]} xLabel="t (µs)" yLabel="P(same result)" />
        <path d={path(() => 1, 0, 1, s.sx, s.sy)} fill="none" stroke="var(--signal)" strokeWidth="2" />
        <path d={path((x) => repeatProbability('non', OMEGA, x), 0, 1, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.sx(t)} y1={s.top} x2={s.sx(t)} y2={s.bottom} stroke="var(--border)" strokeDasharray="2 3" />
        <circle cx={s.sx(t)} cy={s.sy(non)} r="4" fill="var(--ch-accent)" />
        <text x={s.sx(0.62)} y={s.sy(1) - 4} fontSize="8" fill="var(--signal)">H along σz: QND</text>
        <text x={s.sx(0.27)} y={s.sy(0.08)} fontSize="8" fill="var(--ch-accent)">H along σx</text>
      </svg>
      <p className="fig-dm-readout">
        <span>QND repeats: <b>1.000</b></span>
        <span>Not QND repeats: <b>{non.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Wait ${ns} nanoseconds: QND repeats with probability 1, the other with ${non.toFixed(3)}.`} />
    </div>
  )
}
