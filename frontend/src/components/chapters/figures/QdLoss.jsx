import { useState } from 'react'
import { measuredSqueezing, squeezingLimit, etaNeeded, fmt } from '../../../lib/sensing/photodetection.js'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { svgStyle, scales, path } from './deShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - measured squeezing against detection efficiency.
 *
 * The solid curve is the squeezing a homodyne detector of efficiency η reads
 * when the chosen amount is injected. The dashed curve is the floor
 * 10 log10(1 − η): the best any amount of squeezing can show at that η.
 * The cyan line marks the efficiency below which 15 dB cannot be seen at all,
 * 0.968.
 */

const W = 300
const H = 160

export default function QdLoss() {
  const [inj, setInj] = useState(10)
  const [eta, setEta] = useState(0.9)
  const s = scales({ W, H, padL: 32, x0: 0.5, x1: 1, y0: -20, y1: 0 })
  const m = measuredSqueezing(inj, eta)
  const need = etaNeeded(15)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Injected" value={inj} min={3} max={20} step={1} onChange={setInj} aria="Injected squeezing in decibels" show={(v) => `${v} dB`} />
        <OsSlider label="η" value={eta} min={0.5} max={0.99} step={0.01} onChange={setEta} aria="Detection efficiency eta" show={(v) => v.toFixed(2)} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`${inj} dB injected, efficiency ${eta.toFixed(2)}: ${fmt(m.squeezed, 2)} dB measured.`}>
        <Axes s={s} xTicks={[0.5, 0.6, 0.7, 0.8, 0.9, 1]} yTicks={[-20, -15, -10, -5, 0]} fmtX={(t) => t.toFixed(1)}
          fmtY={(t) => (t < 0 ? `−${-t}` : `${t}`)} xLabel="η" yLabel="measured dB" />
        <path d={path((e) => squeezingLimit(e), 0.5, 0.999, s.sx, s.sy, 200, -20, 0)} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" />
        <path d={path((e) => measuredSqueezing(inj, e).squeezed, 0.5, 1, s.sx, s.sy, 200, -20, 0)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.sx(need)} y1={s.top} x2={s.sx(need)} y2={s.bottom} stroke="var(--signal)" />
        <text x={s.sx(need) - 3} y={s.top + 8} fontSize="8" textAnchor="end" fill="var(--text-secondary)">15 dB needs η above 0.968</text>
        <circle cx={s.sx(eta)} cy={s.sy(Math.max(-20, m.squeezed))} r="4" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Measured squeezing: <b>{fmt(m.squeezed, 2)} dB</b></span>
        <span>Measured anti-squeezing: <b>{fmt(m.anti, 2)} dB</b></span>
        <span>Floor at this η: <b>{fmt(squeezingLimit(eta), 2)} dB</b></span>
      </p>
      <SettledReadout text={`${inj} dB injected at efficiency ${eta.toFixed(2)}: ${fmt(m.squeezed, 2)} dB measured, floor ${fmt(squeezingLimit(eta), 2)} dB.`} />
    </div>
  )
}
