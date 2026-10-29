import { useState } from 'react'
import { transmission, plob, FIBRE_DB_PER_KM } from '../../../lib/info/capacity.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - the repeaterless bound against fibre length.
 *
 * The vertical axis is log₁₀ of the bound −log₂(1 − η) in bits per use, for
 * fibre at 0.2 dB/km. It is a straight line falling one decade every 50 km:
 * the bound is about 1.44 η, and η itself falls tenfold every 50 km.
 */

const W = 280
const H = 170
const KM = 500
const s = scales({ W, H, padL: 34, x0: 0, x1: KM, y0: -10, y1: 1 })
const log = (km) => Math.log10(plob(transmission(km)))
const sci = (v) => {
  if (v >= 0.01) return v.toFixed(4)
  const e = Math.floor(Math.log10(v))
  return `${(v / 10 ** e).toFixed(2)} × 10${String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`
}

export default function CapLoss() {
  const [km, setKm] = useState(100)
  const eta = transmission(km)
  const b = plob(eta)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Fibre length (km)" value={km} min={0} max={KM} step={10} onChange={setKm} aria="Fibre length in kilometres" />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Repeaterless bound against fibre length at ${FIBRE_DB_PER_KM} dB per km. At ${km} km the transmission is ${sci(eta)} and the bound ${sci(b)} bits per use.`}>
        <Axes s={s} xTicks={[0, 100, 200, 300, 400, 500]} yTicks={[0, -2, -4, -6, -8, -10]} xLabel="km" yLabel="log₁₀ bits per use"
          fmtY={(v) => (v < 0 ? `−${-v}` : String(v))} />
        <path d={path((x) => (x === 0 ? 1 : log(x)), 1, KM, s.sx, s.sy, 200, -10, 1)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {km > 0 && <circle cx={s.sx(km)} cy={s.sy(Math.max(-10, log(km)))} r="4" fill="var(--signal)" />}
      </svg>

      <p className="fig-dm-readout">
        <span>η: <b>{sci(eta)}</b></span>
        <span>Bound: <b>{km === 0 ? 'unbounded' : sci(b)}</b> bits per use</span>
      </p>
      <SettledReadout text={`${km} km: transmission ${sci(eta)}, bound ${km === 0 ? 'unbounded' : sci(b)} bits per use.`} />
    </div>
  )
}
