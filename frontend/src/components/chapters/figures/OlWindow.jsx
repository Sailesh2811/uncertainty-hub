import { useState } from 'react'
import { silicaLoss, rayleighLoss, infraredLoss, bandOf, BANDS } from '../../../lib/comm/links.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { Chips } from './snShared.jsx'
import { num, curve } from './phShared.js'

/**
 * Fig. - the loss window of silica fibre.
 *
 * Loss in dB/km against wavelength from 0.8 to 1.7 µm, from the chapter's
 * illustrative model: Rayleigh scattering falling as 1/λ⁴, infrared
 * absorption rising steeply past 1.6 µm, a small constant floor, and in older
 * fibre a water (OH) peak at 1.383 µm. The bands O to U are strips along the
 * top. The minimum sits near 1550 nm, in the C band.
 */

const W = 300
const H = 170
const WATER = 1 // dB/km of extra loss at the peak, in older fibre

export default function OlWindow() {
  const [lam, setLam] = useState(1.55)
  const [fibre, setFibre] = useState('low')
  const water = fibre === 'old' ? WATER : 0
  const s = scales({ W, H, padT: 24, x0: 0.8, x1: 1.7, y0: 0, y1: 2 })
  const loss = silicaLoss(lam, { water })
  const band = bandOf(lam * 1000)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Fibre" value={fibre} onChange={setFibre}
          options={[{ value: 'low', label: 'Low water peak' }, { value: 'old', label: 'Older fibre' }]} />
        <OsSlider label="λ" value={lam} min={0.8} max={1.7} step={0.01} onChange={setLam} aria="Wavelength in micrometres" show={(v) => `${num(v * 1000, 0)} nm`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`At ${num(lam * 1000, 0)} nanometres the fibre loses ${num(loss, 3)} decibels per kilometre${band ? `, in the ${band.key} band` : ''}.`}>
        {BANDS.map((b) => (
          <g key={b.key}>
            <rect x={s.sx(b.lo / 1000)} y={6} width={s.sx(b.hi / 1000) - s.sx(b.lo / 1000)} height={10}
              fill={b.key === 'C' ? 'var(--ch-accent)' : 'var(--text-muted)'} opacity={b.key === 'C' ? 0.5 : 0.2} />
            <text x={(s.sx(b.lo / 1000) + s.sx(b.hi / 1000)) / 2} y={14} fontSize="7" textAnchor="middle" fill="var(--text-secondary)">{b.key}</text>
          </g>
        ))}
        <Axes s={s} xTicks={[0.8, 1.1, 1.4, 1.7]} yTicks={[0, 0.5, 1, 1.5, 2]} xLabel="λ (µm)" yLabel="dB/km" fmtX={(v) => num(v, 1)} fmtY={(v) => num(v, 1)} />
        <path d={curve((x) => Math.min(2, rayleighLoss(x)), 0.8, 1.7, s.sx, s.sy)} fill="none" stroke="var(--text-secondary)" strokeWidth="1" strokeDasharray="4 3" />
        <path d={curve((x) => Math.min(2, infraredLoss(x)), 1.3, 1.7, s.sx, s.sy)} fill="none" stroke="var(--text-secondary)" strokeWidth="1" strokeDasharray="1.5 2" />
        <path d={curve((x) => Math.min(2, silicaLoss(x, { water })), 0.8, 1.7, s.sx, s.sy, 360)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.sx(lam)} y1={s.top} x2={s.sx(lam)} y2={s.bottom} stroke="var(--signal)" strokeWidth="1" />
        <circle cx={s.sx(lam)} cy={s.sy(Math.min(2, loss))} r="3.5" fill="var(--signal)" />
        <text x={s.sx(0.82)} y={s.sy(1.85)} fontSize="7" fill="var(--text-muted)">Rayleigh, dashed</text>
        <text x={s.sx(1.38)} y={s.sy(1.05)} fontSize="7" fill="var(--text-muted)">infrared, dotted</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Loss: <b>{num(loss, 3)} dB/km</b></span>
        <span>Band: <b>{band ? band.key : 'none'}</b></span>
        <span>Rayleigh part: <b>{num(rayleighLoss(lam), 3)} dB/km</b></span>
      </p>
    </div>
  )
}
