import { useState } from 'react'
import { pathGKMG, bandEnergy, points, T_HOP } from '../../../lib/materials/twoD.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Graphene's bands along Γ to K to M to Γ.
 *
 * Nearest-neighbour tight binding with hopping t and a sublattice mass Δ:
 * E = ±√(Δ² + t²|f(k)|²). With Δ = 0 the two bands touch at K; Δ opens a
 * gap 2Δ there. TdBandPlot is reused by GrapheneLab.
 */

export function TdBandPlot({ t, delta, W = 280, H = 210, emax = 9 }) {
  const { samples, ticks, length } = pathGKMG(90)
  const s = scales({ W, H, padL: 26, padR: 8, padT: 8, padB: 24, x0: 0, x1: length, y0: -emax, y1: emax })
  const line = (sign) => samples
    .map((p, i) => `${i ? 'L' : 'M'}${s.sx(p.s).toFixed(1)} ${s.sy(sign * bandEnergy(p.kx, p.ky, { t, delta })).toFixed(1)}`)
    .join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(19)} role="img"
      aria-label={`Graphene bands along gamma, K, M, gamma for t = ${t} electronvolts and mass ${delta} electronvolts.`}>
      <Axes s={s} yTicks={[-9, -6, -3, 0, 3, 6, 9]} fmtY={(v) => (v < 0 ? `−${-v}` : String(v))} yLabel="E (eV)" y0Line={0} />
      {ticks.map((tk) => (
        <g key={tk.label + tk.s}>
          <line x1={s.sx(tk.s)} y1={s.top} x2={s.sx(tk.s)} y2={s.bottom} stroke="var(--border)" />
          <text x={s.sx(tk.s)} y={s.bottom + 11} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{tk.label}</text>
        </g>
      ))}
      <path d={line(1)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
      <path d={line(-1)} fill="none" stroke="var(--text-primary)" strokeWidth="1.8" />
    </svg>
  )
}

export default function TdBands() {
  const [t, setT] = useState(T_HOP)
  const [delta, setDelta] = useState(0)
  const P = points()
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Hopping t" value={t} min={2.4} max={3.0} step={0.1} onChange={setT} aria="Hopping t in electronvolts" show={(v) => `${num(v, 1)} eV`} />
        <OsSlider label="Mass Δ" value={delta} min={0} max={1.5} step={0.5} onChange={setDelta} aria="Sublattice mass delta in electronvolts" show={(v) => `${num(v, 1)} eV`} />
      </div>
      <TdBandPlot t={t} delta={delta} />
      <p className="fig-dm-readout">
        <span>At Γ: <b>±{num(bandEnergy(0, 0, { t, delta }), 2)} eV</b></span>
        <span>At M: <b>±{num(bandEnergy(...P.M, { t, delta }), 2)} eV</b></span>
        <span>Gap at K: <b>{num(2 * bandEnergy(...P.K, { t, delta }), 2)} eV</b></span>
      </p>
    </div>
  )
}
