import { useState } from 'react'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { svgStyle, scales, path } from './deShared.js'
import { planck, rayleighJeans, peakFrequency, C } from '../../../lib/optics/fieldQuantisation.js'

/**
 * Fig. - Planck's spectrum against Rayleigh-Jeans.
 *
 * Both are the number of modes per frequency times the energy per mode. In
 * Rayleigh-Jeans every mode holds kT, so the curve rises as ν² forever. In
 * Planck a mode holds h ν n̄, which dies away once h ν passes k T, so the
 * curve turns over at Wien's peak. Frequency is in units of the peak, energy
 * density in units of Planck's maximum, so the shape is the same at every T.
 */

const TEMPS = [
  { value: 300, label: '300 K' },
  { value: 3000, label: '3000 K' },
  { value: 5800, label: '5800 K' },
]
const s = scales({ W: 280, H: 160, x0: 0, x1: 4, y0: 0, y1: 1.6 })

export default function FqPlanck() {
  const [T, setT] = useState(5800)
  const nuP = peakFrequency(T)
  const top = planck(nuP, T)
  const pl = (x) => planck(Math.max(1e-9, x) * nuP, T) / top
  const rj = (x) => rayleighJeans(x * nuP, T) / top
  const lam = C / nuP
  const lamText = lam >= 1e-6 ? `${(lam * 1e6).toFixed(2)} µm` : `${(lam * 1e9).toFixed(0)} nm`
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Temperature" options={TEMPS} value={T} onChange={setT} />
      </div>
      <svg viewBox="0 0 280 160" style={svgStyle(21)} role="img"
        aria-label={`Planck and Rayleigh-Jeans spectra at ${T} kelvin. Planck peaks at ${(nuP / 1e12).toFixed(1)} terahertz; Rayleigh-Jeans keeps rising.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3, 4]} yTicks={[0, 1]} xLabel="ν / ν peak" yLabel="u(ν)" />
        <path d={path(rj, 0, 4, s.sx, s.sy, 120, 0, 1.6)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.4" strokeDasharray="4 3" />
        <path d={path(pl, 0, 4, s.sx, s.sy, 200, 0, 1.6)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
        <text x={s.sx(1.6)} y={s.sy(1.45)} fontSize="8" fill="var(--text-secondary)">Rayleigh-Jeans</text>
        <text x={s.sx(2.2)} y={s.sy(0.62)} fontSize="8" fill="var(--ch-accent-text)">Planck</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Peak: <b>{(nuP / 1e12).toFixed(1)} THz</b></span>
        <span>c / ν peak: <b>{lamText}</b></span>
      </p>
      <SettledReadout text={`${T} kelvin: Planck peaks at ${(nuP / 1e12).toFixed(1)} terahertz.`} />
    </div>
  )
}
