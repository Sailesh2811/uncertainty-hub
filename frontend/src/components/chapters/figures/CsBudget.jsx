import { useState } from 'react'
import { shotNoise, johnsonCurrent, quadrature, crossoverCurrent, si } from '../../../lib/sensing/classicalNoise.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { logScale, svgStyle } from './snScales.js'
import CsLogAxes from './CsLogAxes.jsx'

/**
 * Fig. - the noise budget of a photodiode on a load resistor, in 1 MHz.
 *
 * Against the photocurrent on log axes: shot noise √(2eIΔf) rises with
 * slope ½ (cyan), Johnson noise √(4kTΔf/R) is flat (dashed), and the total
 * is their quadrature sum (accent). The dot marks the crossover current
 * 2kT/(eR), where the two are equal; to its right the detector is shot
 * noise limited.
 */

const W = 280
const H = 170
const DF = 1e6
const X0 = 1e-9
const X1 = 1e-2
const Y0 = 1e-12
const Y1 = 1e-7
const box = { left: 34, right: W - 10, top: 10, bottom: H - 28 }
const sx = logScale(X0, X1, box.left, box.right)
const sy = logScale(Y0, Y1, box.bottom, box.top)
const LOADS = [
  { value: 1e3, label: '1 kΩ' },
  { value: 1e5, label: '100 kΩ' },
  { value: 1e6, label: '1 MΩ' },
]
const TEMPS = [
  { value: 300, label: '300 K' },
  { value: 4, label: '4 K' },
]

const line = (f) => {
  let d = ''
  for (let i = 0; i <= 70; i += 1) {
    const x = 10 ** (Math.log10(X0) + ((Math.log10(X1) - Math.log10(X0)) * i) / 70)
    const y = Math.min(Y1, Math.max(Y0, f(x)))
    d += `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`
  }
  return d
}

export default function CsBudget() {
  const [ohms, setOhms] = useState(1e3)
  const [tK, setT] = useState(300)
  const j = johnsonCurrent(tK, ohms, DF)
  const ix = crossoverCurrent(tK, ohms)
  const inPlot = ix >= X0 && ix <= X1

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Load resistance" options={LOADS} value={ohms} onChange={setOhms} />
        <Chips label="Temperature" options={TEMPS} value={tK} onChange={setT} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Noise current against photocurrent in a 1 megahertz bandwidth. Load ${si(ohms, 'Ω')} at ${tK} kelvin: Johnson noise ${si(j, 'A')}, crossover at ${si(ix, 'A')}.`}>
        <CsLogAxes sx={sx} sy={sy} x0={X0} x1={X1} y0={Y0} y1={Y1} {...box} xLabel="photocurrent I (A)" yLabel="noise current (A rms)" />
        <path d={line(() => j)} fill="none" stroke="var(--text-secondary)" strokeDasharray="3 3" />
        <path d={line((x) => shotNoise(x, DF))} fill="none" stroke="var(--signal)" strokeWidth="1.5" />
        <path d={line((x) => quadrature(shotNoise(x, DF), j))} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {inPlot && <circle cx={sx(ix)} cy={sy(shotNoise(ix, DF) * Math.SQRT2)} r="4" fill="var(--ch-accent)" />}
        <text x={sx(3e-4)} y={sy(2e-8) - 6} fontSize="8" fill="var(--signal)">shot</text>
        <text x={box.left + 6} y={sy(j) - 4} fontSize="8" fill="var(--text-secondary)">Johnson</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Johnson noise: <b>{si(j, 'A')}</b></span>
        <span>Crossover current: <b>{si(ix, 'A')}</b></span>
      </p>
      <SettledReadout text={`Load ${si(ohms, 'Ω')} at ${tK} kelvin: shot noise wins above ${si(ix, 'A')}.`} />
    </div>
  )
}
