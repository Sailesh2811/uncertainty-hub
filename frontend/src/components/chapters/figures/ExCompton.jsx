import { useState } from 'react'
import { comptonShiftPm, LAMBDA_C_PM, MO_KALPHA_PM, photonKev } from '../../../lib/lab/quantumExperiments.js'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'
import ExPlot from './ExPlot.jsx'

/**
 * Fig. - the Compton shift against scattering angle.
 *
 * The curve is λ' − λ = (h/mₑc)(1 − cos θ) for X-rays scattering off a free
 * electron; it runs from 0 at θ = 0 to twice the Compton wavelength at 180°.
 * The dot is the chosen angle. Below: what the shift means for a molybdenum
 * Kα photon (71.07 pm, 17.45 keV).
 */

export default function ExCompton() {
  const [deg, setDeg] = useState(90)
  const shift = comptonShiftPm(deg)
  const out = MO_KALPHA_PM + shift
  const lost = photonKev(MO_KALPHA_PM) - photonKev(out)
  const text = `At ${deg} degrees the wavelength grows by ${shift.toFixed(3)} picometres to ${out.toFixed(2)}; the photon gives ${lost.toFixed(2)} keV to the electron.`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Angle θ" value={deg} min={0} max={180} step={5} onChange={setDeg} aria="Scattering angle in degrees" show={(v) => `${v}°`} />
      </div>
      <ExPlot label={`Compton shift against scattering angle. ${text}`}
        curve={(t) => comptonShiftPm(t)} x0={0} x1={180} y0={0} y1={5.2}
        xTicks={[0, 45, 90, 135, 180]} yTicks={[0, 1, 2, 3, 4, 5]} xLabel="θ, degrees" yLabel="shift, pm">
        {(s) => (
          <g>
            <line x1={s.left} y1={s.sy(LAMBDA_C_PM)} x2={s.right} y2={s.sy(LAMBDA_C_PM)} stroke="var(--text-muted)" strokeDasharray="2 3" />
            <text x={s.left + 4} y={s.sy(LAMBDA_C_PM) - 3} fontSize="7.5" fill="var(--text-muted)">h/mₑc = 2.426 pm</text>
            <circle cx={s.sx(deg)} cy={s.sy(shift)} r="3.4" fill="var(--signal)" />
          </g>
        )}
      </ExPlot>
      <p className="fig-dm-readout">
        <span>Shift: <b>{shift.toFixed(3)} pm</b></span>
        <span>Scattered: <b>{out.toFixed(2)} pm</b></span>
        <span>Energy to the electron: <b>{lost.toFixed(2)} keV</b></span>
      </p>
      <SettledReadout text={text} />
    </div>
  )
}
