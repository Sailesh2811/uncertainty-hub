import { useState } from 'react'
import { spectrum, linewidth } from '../../../lib/optics/coherence.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './ocShared.js'

/**
 * Fig. - the spectrum is the Fourier transform of g1 (Wiener-Khinchin).
 * Both line shapes for one coherence time τc: the shorter τc, the wider the
 * line. Detuning in THz, τc in ps, so Δν τc is a plain number.
 */

const W = 300
const H = 160

export default function OcSpectrum() {
  const [tc, setTc] = useState(1)
  const wl = linewidth('lorentzian', tc * 1e-12) / 1e12
  const wg = linewidth('gaussian', tc * 1e-12) / 1e12
  const s = scales({ W, H, x0: -1, x1: 1, y0: 0, y1: 1.05 })
  const lor = (d) => spectrum('lorentzian', d * 1e12, tc * 1e-12)
  const gau = (d) => spectrum('gaussian', d * 1e12, tc * 1e-12)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Coherence time τc (ps)" value={tc} min={0.5} max={4} step={0.5} onChange={setTc} aria="Coherence time in picoseconds" show={(v) => v.toFixed(1)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Power spectra for a coherence time of ${tc.toFixed(1)} picoseconds: Lorentzian full width ${fmt(wl, 3)} terahertz, Gaussian ${fmt(wg, 3)} terahertz.`}>
        <Axes s={s} xTicks={[-1, -0.5, 0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="ν − ν0 (THz)" yLabel="S(ν)" fmtX={(v) => (v < 0 ? `−${-v}` : String(v))} fmtY={(v) => v.toFixed(1)} />
        <line x1={s.left} y1={s.sy(0.5)} x2={s.right} y2={s.sy(0.5)} stroke="var(--border)" strokeDasharray="2 3" />
        <path d={path(lor, -1, 1, s.sx, s.sy, 300)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path(gau, -1, 1, s.sx, s.sy, 300)} fill="none" stroke="var(--text-secondary)" strokeWidth="2" strokeDasharray="5 3" />
        <text x={s.right} y={s.top + 10} fontSize="8" textAnchor="end" fill="var(--ch-accent)">Lorentzian</text>
        <text x={s.right} y={s.top + 21} fontSize="8" textAnchor="end" fill="var(--text-secondary)">Gaussian (dashed)</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Lorentzian width: <b>{fmt(wl, 3)} THz</b></span>
        <span>Gaussian width: <b>{fmt(wg, 3)} THz</b></span>
        <span>Δν τc: <b>0.318</b> and <b>0.664</b></span>
      </p>
      <SettledReadout text={`Coherence time ${tc.toFixed(1)} picoseconds: widths ${fmt(wl, 3)} and ${fmt(wg, 3)} terahertz.`} />
    </div>
  )
}
