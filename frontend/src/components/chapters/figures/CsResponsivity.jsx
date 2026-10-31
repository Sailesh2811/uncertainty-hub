import { useState } from 'react'
import { responsivity, photonEnergyEv } from '../../../lib/sensing/classicalNoise.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - responsivity against wavelength.
 *
 * R = ηe/hν = ηeλ/hc grows in proportion to the wavelength: a redder photon
 * carries less energy, so a watt of it holds more photons, and each freed
 * electron is the same charge. Dashed: η = 1. Solid: the chosen η. The dot
 * is the chosen wavelength. A real photodiode follows the line only inside
 * its material's band; this figure draws the ideal relation.
 */

const W = 280
const H = 160
const s = scales({ W, H, x0: 400, x1: 1700, y0: 0, y1: 1.4 })

export default function CsResponsivity() {
  const [eta, setEta] = useState(0.8)
  const [lam, setLam] = useState(1550)
  const r = responsivity(eta, lam)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Wavelength λ (nm)" value={lam} min={400} max={1700} step={10} onChange={setLam} aria="Wavelength in nanometres" />
        <OsSlider label="Quantum efficiency η" value={eta} min={0.1} max={1} step={0.05} onChange={setEta} aria="Quantum efficiency" show={(v) => v.toFixed(2)} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Responsivity against wavelength. At ${lam} nanometres and efficiency ${eta.toFixed(2)}, R is ${r.toFixed(3)} amperes per watt.`}>
        <Axes s={s} xTicks={[400, 800, 1200, 1600]} yTicks={[0, 0.5, 1]} xLabel="λ (nm)" yLabel="R (A/W)" />
        <path d={path((x) => responsivity(1, x), 400, 1700, s.sx, s.sy, 60)} fill="none" stroke="var(--text-secondary)" strokeDasharray="3 3" />
        <path d={path((x) => responsivity(eta, x), 400, 1700, s.sx, s.sy, 60)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={s.sx(lam)} cy={s.sy(r)} r="4" fill="var(--signal)" />
        <text x={s.sx(420)} y={s.sy(1.25)} fontSize="8" fill="var(--text-secondary)">η = 1</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Photon energy: <b>{photonEnergyEv(lam).toFixed(3)} eV</b></span>
        <span>Responsivity: <b>{r.toFixed(3)} A/W</b></span>
        <span>Current from 1 mW: <b>{r.toFixed(3)} mA</b></span>
      </p>
      <SettledReadout text={`${lam} nanometres, efficiency ${eta.toFixed(2)}: responsivity ${r.toFixed(3)} amperes per watt.`} />
    </div>
  )
}
