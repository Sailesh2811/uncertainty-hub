import { useState } from 'react'
import { slabModes, slabField } from '../../../lib/comm/fibres.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - The guided modes of a slab waveguide.
 *
 * A core of thickness d (n1 = 1.48) between claddings (n2 = 1.46) at
 * 1550 nm. Each guided TE mode is drawn as its transverse field: a cosine or
 * sine inside the core, a decaying exponential outside. Thicker slabs hold
 * more modes, one more each time Vs = k0 d NA passes a multiple of π.
 */

const THICK = [1, 2, 4, 6, 10]
const N1 = 1.48
const N2 = 1.46
const LAMBDA = 1.55
const W = 300
const ROW = 38

export default function FbSlab() {
  const [d, setD] = useState(4)
  const s = slabModes(d, N1, N2, LAMBDA)
  const span = Math.max(d, 4) * 1.6
  const sx = (x) => 20 + ((W - 40) * (x + span / 2)) / span
  const H = 18 + ROW * s.count
  const coreL = sx(-d / 2)
  const coreR = sx(d / 2)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Slab thickness" options={THICK.map((t) => ({ value: t, label: `${t} µm` }))} value={d} onChange={setD} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`A slab ${d} micrometres thick at 1550 nanometres guides ${s.count} mode${s.count === 1 ? '' : 's'}; Vs is ${num(s.Vs, 2)}.`}>
        <rect x={coreL} y={4} width={coreR - coreL} height={H - 8} fill="var(--surface-soft)" stroke="var(--border-strong)" />
        <text x={coreR + 3} y={12} fontSize="8" fill="var(--text-muted)">cladding</text>
        <text x={(coreL + coreR) / 2} y={12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">core</text>
        {s.modes.map((m, i) => {
          const base = 18 + ROW * i + ROW / 2
          let path = ''
          for (let j = 0; j <= 160; j += 1) {
            const x = -span / 2 + (span * j) / 160
            const y = base - (ROW / 2 - 4) * slabField(m, x, d)
            path += `${j ? 'L' : 'M'}${sx(x).toFixed(1)} ${y.toFixed(1)}`
          }
          return (
            <g key={m.m}>
              <line x1={20} y1={base} x2={W - 20} y2={base} stroke="var(--border)" />
              <path d={path} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" />
              <text x={W - 18} y={base + 3} fontSize="8" fill="var(--text-secondary)">m = {m.m}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Vs = k<sub>0</sub>d NA: <b>{num(s.Vs, 2)}</b></span>
        <span>Guided modes: <b>{s.count}</b></span>
        <span>Rule ⌊Vs/π⌋ + 1: <b>{Math.floor(s.Vs / Math.PI) + 1}</b></span>
      </p>
    </div>
  )
}
