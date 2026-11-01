import { useState } from 'react'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { scales, path, svgStyle } from './deShared.js'
import { SOURCES, sourceLc, michelson, visibilityAt } from '../../../lib/lab/optics.js'

/**
 * Fig. - fringes in a Michelson, and how a short coherence length washes
 * them out.
 *
 * The plot shows the detector intensity over three wavelengths of extra path
 * around the chosen path difference Δ. For the HeNe laser the fringes stay
 * full across the slider; for the LED they fade within tens of micrometres,
 * because the visibility is exp(−Δ/Lc).
 */

export default function ObMichelson() {
  const [src, setSrc] = useState('led')
  const [um, setUm] = useState(0)
  const { lambda } = SOURCES[src]
  const Lc = sourceLc(src)
  const delta = um * 1e-6
  const V = visibilityAt(delta, Lc)
  const span = 3 * lambda
  const s = scales({ W: 300, H: 150, padL: 30, x0: -span, x1: span, y0: 0, y1: 1 })
  const f = (x) => michelson(delta + x, lambda, Lc)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Source" value={src} onChange={setSrc}
          options={Object.entries(SOURCES).map(([k, v]) => ({ value: k, label: v.label }))} />
        <OsSlider label="Path difference Δ" value={um} min={0} max={60} step={1} onChange={setUm} aria="Path difference in micrometres" show={(v) => `${v} µm`} />
      </div>
      <svg viewBox="0 0 300 150" style={svgStyle(22)} role="img"
        aria-label={`${SOURCES[src].label} at a path difference of ${um} micrometres: fringe visibility ${V.toFixed(3)}.`}>
        <Axes s={s} xTicks={[-span, 0, span]} yTicks={[0, 0.5, 1]} fmtX={(v) => (v === 0 ? 'Δ' : v < 0 ? '−3λ' : '+3λ')} fmtY={(v) => String(v)} xLabel="extra path" yLabel="intensity" />
        <path d={path(f, -span, span, s.sx, s.sy, 300)} fill="none" stroke="var(--signal)" strokeWidth="1.6" />
        <line x1={s.left} y1={s.sy(0.5)} x2={s.right} y2={s.sy(0.5)} stroke="var(--text-muted)" strokeDasharray="3 3" />
      </svg>
      <p className="fig-dm-readout">
        <span>Coherence length Lc: <b>{Lc >= 0.01 ? `${(Lc * 100).toFixed(0)} cm` : Lc >= 1e-4 ? `${(Lc * 1e3).toFixed(2)} mm` : `${(Lc * 1e6).toFixed(1)} µm`}</b></span>
        <span>Visibility: <b>{V.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`${SOURCES[src].label}, path difference ${um} micrometres: visibility ${V.toFixed(3)}.`} />
    </div>
  )
}
