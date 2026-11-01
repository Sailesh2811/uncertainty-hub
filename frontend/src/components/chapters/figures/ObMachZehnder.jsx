import { useState } from 'react'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { scales, path, svgStyle } from './deShared.js'
import { machZehnder, mzVisibility } from '../../../lib/lab/optics.js'

/**
 * Fig. - the two outputs of a Mach-Zehnder.
 *
 * Port A is (1 + V cos φ)/2 and port B is (1 − V cos φ)/2, drawn against the
 * phase φ, with the current phase marked. Turning the polarisation in one
 * arm by β lowers the visibility to cos β; the two ports still add to 1.
 */

export default function ObMachZehnder() {
  const [phi, setPhi] = useState(60)
  const [beta, setBeta] = useState(0)
  const V = mzVisibility(0, 1, beta)
  const { a, b } = machZehnder(phi, V)
  const s = scales({ W: 300, H: 150, padL: 30, x0: 0, x1: 360, y0: 0, y1: 1 })

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Phase φ" value={phi} min={0} max={360} step={15} onChange={setPhi} aria="Phase phi in degrees" show={(v) => `${v}°`} />
        <OsSlider label="Polarisation turn β" value={beta} min={0} max={90} step={15} onChange={setBeta} aria="Polarisation turn beta in degrees" show={(v) => `${v}°`} />
      </div>
      <svg viewBox="0 0 300 150" style={svgStyle(22)} role="img"
        aria-label={`Phase ${phi} degrees, polarisation turn ${beta} degrees: port A ${a.toFixed(3)}, port B ${b.toFixed(3)}, visibility ${V.toFixed(3)}.`}>
        <Axes s={s} xTicks={[0, 90, 180, 270, 360]} yTicks={[0, 0.5, 1]} fmtX={(v) => `${v}°`} xLabel="φ" yLabel="share" />
        <path d={path((x) => machZehnder(x, V).a, 0, 360, s.sx, s.sy, 180)} fill="none" stroke="var(--signal)" strokeWidth="1.8" />
        <path d={path((x) => machZehnder(x, V).b, 0, 360, s.sx, s.sy, 180)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" strokeDasharray="4 3" />
        <line x1={s.sx(phi)} y1={s.top} x2={s.sx(phi)} y2={s.bottom} stroke="var(--text-muted)" />
        <circle cx={s.sx(phi)} cy={s.sy(a)} r="3.5" fill="var(--signal)" />
        <circle cx={s.sx(phi)} cy={s.sy(b)} r="3.5" fill="var(--ch-accent)" />
        <text x={s.right - 2} y={s.top + 8} fontSize="8" textAnchor="end" fill="var(--text-secondary)">solid A, dashed B</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Port A: <b>{a.toFixed(3)}</b></span>
        <span>Port B: <b>{b.toFixed(3)}</b></span>
        <span>A + B: <b>{(a + b).toFixed(3)}</b></span>
        <span>Visibility: <b>{V.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Phase ${phi} degrees: port A ${a.toFixed(3)}, port B ${b.toFixed(3)}, visibility ${V.toFixed(3)}.`} />
    </div>
  )
}
