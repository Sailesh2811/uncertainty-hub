import { useState } from 'react'
import { attenuation, rayleigh, infrared, BANDS, lossMinimum } from '../../../lib/comm/fibres.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num, whole } from './nlShared.js'

/**
 * Fig. - The attenuation of silica fibre against wavelength (a model).
 *
 * The total loss (solid) is Rayleigh scattering, falling as 1/λ⁴, plus the
 * infrared absorption edge, rising steeply past 1.6 µm (both dashed), plus an
 * optional water peak near 1383 nm. The O, C and L bands are shaded.
 */

const W = 290
const H = 170

export default function FbLoss() {
  const [water, setWater] = useState(true)
  const s = scales({ W, H, padL: 28, padR: 10, padT: 8, padB: 26, x0: 0.8, x1: 1.7, y0: 0, y1: 2.5 })
  const min = lossMinimum()
  const band = (b, tone) => (
    <g key={b.name}>
      <rect x={s.sx(b.lo / 1000)} y={s.top} width={s.sx(b.hi / 1000) - s.sx(b.lo / 1000)} height={s.bottom - s.top} fill={tone} opacity="0.35" />
      <text x={(s.sx(b.lo / 1000) + s.sx(b.hi / 1000)) / 2} y={s.top + 9} fontSize="7" textAnchor="middle" fill="var(--text-muted)">{b.name.split(' ')[0]}</text>
    </g>
  )

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Water peak" options={[{ value: true, label: 'Older fibre (water peak)' }, { value: false, label: 'Low-water fibre' }]} value={water} onChange={setWater} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`Model attenuation: ${num(attenuation(1.31, { water }), 2)} decibels per kilometre at 1310 nanometres, ${num(attenuation(1.55, { water }), 2)} at 1550, lowest near ${whole(min.lambda * 1000)} nanometres.`}>
        {band(BANDS.O, 'var(--surface-soft)')}
        {band(BANDS.C, 'var(--surface-muted)')}
        {band(BANDS.L, 'var(--surface-soft)')}
        <Axes s={s} xTicks={[0.8, 1.1, 1.4, 1.7]} fmtX={(t) => `${Math.round(t * 1000)}`} yTicks={[0, 1, 2]} xLabel="λ (nm)" yLabel="α (dB/km)" />
        <path d={path((l) => rayleigh(l), 0.8, 1.7, s.sx, s.sy, 120, 0, 2.5)} fill="none" stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <path d={path((l) => infrared(l), 0.8, 1.7, s.sx, s.sy, 120, 0, 2.5)} fill="none" stroke="var(--text-secondary)" strokeDasharray="1 3" />
        <path d={path((l) => attenuation(l, { water }), 0.8, 1.7, s.sx, s.sy, 360, 0, 2.5)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
      </svg>
      <p className="fig-dm-readout">
        <span>850 nm: <b>{num(attenuation(0.85, { water }), 2)} dB/km</b></span>
        <span>1310 nm: <b>{num(attenuation(1.31, { water }), 2)} dB/km</b></span>
        <span>1383 nm: <b>{num(attenuation(1.383, { water }), 2)} dB/km</b></span>
        <span>1550 nm: <b>{num(attenuation(1.55, { water }), 2)} dB/km</b></span>
      </p>
    </div>
  )
}
