import { useState } from 'react'
import { ABSORPTION, transmission } from '../../../lib/materials/twoD.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Counting layers with light.
 *
 * Each graphene layer absorbs πα of visible light, so N layers pass
 * (1 − πα) to the N. The bars show the transmitted fraction for 0 to 6
 * layers; the slider picks one stack and the readout gives its numbers.
 */

const W = 280
const H = 160

export default function TdLayers() {
  const [n, setN] = useState(1)
  const s = scales({ W, H, padL: 30, padR: 8, padT: 10, padB: 26, x0: -0.5, x1: 6.5, y0: 0.85, y1: 1 })
  const bw = (s.sx(1) - s.sx(0)) * 0.6
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Layers" value={n} min={0} max={6} step={1} onChange={setN} aria="Number of graphene layers" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Fraction of light transmitted by 0 to 6 graphene layers; ${n} layers pass ${num(transmission(n) * 100, 1)} percent.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3, 4, 5, 6]} yTicks={[0.85, 0.9, 0.95, 1]} fmtY={(v) => v.toFixed(2)} xLabel="layers N" yLabel="transmitted" />
        {[0, 1, 2, 3, 4, 5, 6].map((k) => (
          <rect key={k} x={s.sx(k) - bw / 2} y={s.sy(transmission(k))} width={bw} height={s.bottom - s.sy(transmission(k))}
            fill={k === n ? 'var(--signal)' : 'var(--ch-accent, var(--accent))'} fillOpacity={k === n ? 0.8 : 0.3} />
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Absorbed per layer, πα: <b>{num(ABSORPTION * 100, 2)}%</b></span>
        <span>Transmitted by {n}: <b>{num(transmission(n) * 100, 1)}%</b></span>
        <span>Absorbed by {n}: <b>{num((1 - transmission(n)) * 100, 1)}%</b></span>
      </p>
    </div>
  )
}
