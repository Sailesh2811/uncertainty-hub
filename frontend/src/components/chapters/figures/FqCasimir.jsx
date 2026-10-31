import { useState } from 'react'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'
import CsLogAxes from './CsLogAxes.jsx'
import { svgStyle } from './deShared.js'
import { logScale } from './snScales.js'
import { fqNum as sci } from './fqShared.js'
import { casimirPressure, casimirForce } from '../../../lib/optics/fieldQuantisation.js'

/**
 * Fig. - the Casimir pressure between two ideal mirrors.
 *
 * P = π² ħ c / (240 d⁴): a straight line of slope −4 on log axes. Drag the
 * spacing d; the readout gives the pressure and the force on two 1 cm²
 * plates.
 */

const W = 280
const HH = 170
const box = { left: 34, right: W - 10, top: 10, bottom: HH - 28 }
const sx = logScale(1e-8, 1e-5, box.left, box.right)
const sy = logScale(1e-8, 1e6, box.bottom, box.top)

export default function FqCasimir() {
  const [lg, setLg] = useState(-6)
  const d = 10 ** lg
  const P = casimirPressure(d)
  const dText = d >= 1e-6 ? `${(d * 1e6).toFixed(d >= 1e-6 && lg % 1 === 0 ? 0 : 2)} µm` : `${(d * 1e9).toFixed(0)} nm`
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="d" value={lg} min={-8} max={-5} step={0.5} onChange={setLg} aria="Plate spacing d, as a power of ten in metres"
          show={() => dText} valueText={dText} />
      </div>
      <svg viewBox={`0 0 ${W} ${HH}`} style={svgStyle(21)} role="img"
        aria-label={`Casimir pressure against plate spacing. At ${dText} the pressure is ${sci(P)} pascals.`}>
        <CsLogAxes sx={sx} sy={sy} x0={1e-8} x1={1e-5} y0={1e-8} y1={1e6} {...box} xLabel="d (m)" yLabel="pressure (Pa)" every={2} />
        <line x1={sx(1e-8)} y1={sy(casimirPressure(1e-8))} x2={sx(1e-5)} y2={sy(casimirPressure(1e-5))} stroke="var(--ch-accent)" strokeWidth="1.6" />
        <circle cx={sx(d)} cy={sy(P)} r="3.5" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Pressure: <b>{sci(P)} Pa</b></span>
        <span>Force on 1 cm²: <b>{sci(casimirForce(d, 1e-4))} N</b></span>
      </p>
      <SettledReadout text={`Spacing ${dText}: pressure ${sci(P)} pascals.`} />
    </div>
  )
}
