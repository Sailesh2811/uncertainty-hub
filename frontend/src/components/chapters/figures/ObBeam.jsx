import { useState } from 'react'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { scales, path, svgStyle } from './deShared.js'
import { rayleighRange, beamRadius, divergence } from '../../../lib/lab/optics.js'

/**
 * Fig. - a laser beam is a Gaussian beam.
 *
 * The beam radius w(z) = w0 √(1 + (z/zR)²) against distance from the waist,
 * drawn as the upper and lower edge of the beam, for a HeNe at 632.8 nm. The
 * dashed lines mark ±zR, inside which the beam stays nearly parallel.
 */

const LAMBDA = 632.8e-9
const Z = 10

export default function ObBeam() {
  const [w0mm, setW0] = useState(0.5)
  const w0 = w0mm * 1e-3
  const zR = rayleighRange(w0, LAMBDA)
  const w5 = beamRadius(5, w0, LAMBDA) * 1e3
  const div = divergence(w0, LAMBDA) * 1e3
  const s = scales({ W: 300, H: 170, padL: 34, x0: -Z, x1: Z, y0: -6, y1: 6 })
  const up = (z) => beamRadius(z, w0, LAMBDA) * 1e3
  const dn = (z) => -beamRadius(z, w0, LAMBDA) * 1e3

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Waist w0" value={w0mm} min={0.25} max={2} step={0.25} onChange={setW0}
          aria="Beam waist in millimetres" show={(v) => `${v.toFixed(2)} mm`} />
      </div>
      <svg viewBox="0 0 300 170" style={svgStyle(22)} role="img"
        aria-label={`A Gaussian beam with waist ${w0mm.toFixed(2)} millimetres. Rayleigh range ${zR.toFixed(2)} metres; radius at 5 metres ${w5.toFixed(2)} millimetres.`}>
        <Axes s={s} xTicks={[-10, -5, 0, 5, 10]} yTicks={[-6, 0, 6]} xLabel="z (m)" yLabel="w (mm)" y0Line={0} fmtY={(v) => (v < 0 ? `−${-v}` : String(v))} fmtX={(v) => (v < 0 ? `−${-v}` : String(v))} />
        <path d={`${path(up, -Z, Z, s.sx, s.sy, 200, -6, 6)}`} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <path d={`${path(dn, -Z, Z, s.sx, s.sy, 200, -6, 6)}`} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        {zR < Z && [-zR, zR].map((z) => (
          <line key={z} x1={s.sx(z)} y1={s.top} x2={s.sx(z)} y2={s.bottom} stroke="var(--text-muted)" strokeDasharray="3 3" />
        ))}
        {zR < Z && <text x={s.sx(zR) + 3} y={s.top + 8} fontSize="8" fill="var(--text-secondary)">zR</text>}
      </svg>
      <p className="fig-dm-readout">
        <span>Rayleigh range zR: <b>{zR < 100 ? `${zR.toFixed(2)} m` : `${Math.round(zR)} m`}</b></span>
        <span>Radius at 5 m: <b>{w5.toFixed(2)} mm</b></span>
        <span>Divergence: <b>{div.toFixed(2)} mrad</b></span>
      </p>
      <SettledReadout text={`Waist ${w0mm.toFixed(2)} millimetres: Rayleigh range ${zR.toFixed(2)} metres.`} />
    </div>
  )
}
