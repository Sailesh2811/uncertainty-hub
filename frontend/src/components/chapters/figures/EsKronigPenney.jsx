import { useState } from 'react'
import { KP_DEFAULT, kpBands, kpGaps, kpDispersion, foldedFree, C_E } from '../../../lib/solid/electrons.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Kronig-Penney bands.
 *
 * Wells 0.4 nm wide, barriers 0.1 nm wide (period a = 0.5 nm), barrier
 * height V0. E(k) in the reduced zone 0 ≤ k ≤ π/a, with the gaps shaded
 * and the free-electron parabola folded into the zone (dashed). At V0 = 0 the
 * bands are the folded parabola with no gaps; raising V0 opens gaps at
 * k = 0 and k = π/a and flattens the bands.
 */

const V0S = [0, 1, 2, 4, 8]
const EMAX = 9
const W = 260
const H = 220

const line = (pts, s) => pts.map((p, i) => `${i ? 'L' : 'M'}${s.sx(p[0]).toFixed(1)} ${s.sy(p[1]).toFixed(1)}`).join('')

export function KpPlot({ params, s, emax = EMAX }) {
  const a = params.b + params.c
  const bands = kpBands(params, emax)
  const gaps = kpGaps(bands)
  const curves = kpDispersion(params, emax)
  const free = [0, 1, 2, 3].map((m) => {
    const pts = []
    for (let i = 0; i <= 60; i += 1) {
      const k = (Math.PI / a) * (i / 60)
      pts.push([k, Math.min(foldedFree(k, m, a, C_E), emax)])
    }
    return pts
  })
  return (
    <g>
      {gaps.map((g) => (
        <rect key={g.lower} x={s.left} y={s.sy(g.upper)} width={s.right - s.left} height={s.sy(g.lower) - s.sy(g.upper)}
          fill="var(--text-muted)" fillOpacity="0.12" />
      ))}
      {free.map((p, i) => <path key={i} d={line(p, s)} fill="none" stroke="var(--text-muted)" strokeDasharray="3 3" />)}
      {curves.map((p, i) => <path key={i} d={line(p, s)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />)}
    </g>
  )
}

export default function EsKronigPenney() {
  const [V0, setV0] = useState(4)
  const params = { ...KP_DEFAULT, V0 }
  const a = params.b + params.c
  const bands = kpBands(params, EMAX)
  const gaps = kpGaps(bands)
  const s = scales({ W, H, padL: 26, padR: 10, padT: 8, padB: 26, x0: 0, x1: Math.PI / a, y0: 0, y1: EMAX })

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Barrier height" options={V0S.map((v) => ({ value: v, label: `V0 = ${v} eV` }))} value={V0} onChange={setV0} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`Kronig-Penney bands for barrier height ${V0} electronvolts: ${gaps.length} gaps below ${EMAX} electronvolts.`}>
        <Axes s={s} xTicks={[0, Math.PI / a]} fmtX={(t) => (t === 0 ? '0' : 'π/a')} yTicks={[0, 3, 6, 9]} xLabel="k" yLabel="E (eV)" />
        <KpPlot params={params} s={s} />
      </svg>
      <p className="fig-dm-readout">
        <span>Band 1: <b>{bands[0].open ? `from ${num(bands[0].bottom, 3)} with no gap` : `${num(bands[0].bottom, 3)} to ${num(bands[0].top, 3)}`}</b> eV</span>
        <span>Gap 1: <b>{gaps[0] ? num(gaps[0].width, 3) : '0'}</b> eV</span>
        <span>Gap 2: <b>{gaps[1] ? num(gaps[1].width, 3) : '0'}</b> eV</span>
      </p>
    </div>
  )
}
