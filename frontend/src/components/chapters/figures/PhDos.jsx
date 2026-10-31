import { useState } from 'react'
import { allowedK, monoOmega, dos1d, dosDebye } from '../../../lib/solid/phonons.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num, curve } from './phShared.js'

/**
 * Fig. - the density of states.
 *
 * 1D chain: the bars count the frequencies of a ring of 400 atoms in 20 bins,
 * per atom per unit ω; the curve is g(ω) = (2/π)/√(ωmax² − ω²), which piles
 * up at the zone edge (a van Hove singularity) because the band is flat
 * there. Debye 3D: g(ω) = 9ω²/ωD³ up to the cutoff ωD = 2, the low-frequency
 * shape that gives the T³ law.
 */

const W = 300
const H = 140
const MODELS = [
  { value: '1d', label: '1D chain' },
  { value: 'debye', label: 'Debye, 3D' },
]
const BINS = 20
const N = 400

/** A histogram of the chain's frequencies: per atom per unit ω. */
const HIST = (() => {
  const w = allowedK(N).map((k) => monoOmega(k))
  const counts = new Array(BINS).fill(0)
  for (const x of w) counts[Math.min(BINS - 1, Math.floor((x / 2) * BINS))] += 1
  return counts.map((c) => c / N / (2 / BINS))
})()

export default function PhDos() {
  const [model, setModel] = useState('1d')
  const s = scales({ W, H, x0: 0, x1: 2.2, y0: 0, y1: model === '1d' ? 2.2 : 3.6 })
  const f = model === '1d' ? (w) => dos1d(w) : (w) => dosDebye(w, 2)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Model" options={MODELS} value={model} onChange={setModel} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={model === '1d'
          ? 'The 1D density of states is flat near zero frequency and rises steeply at the band top, where the dispersion is flat.'
          : 'The Debye density of states grows as the square of the frequency up to the cutoff.'}>
        <Axes s={s} xTicks={[0, 1, 2]} yTicks={model === '1d' ? [0, 1, 2] : [0, 1, 2, 3]} xLabel="ω (√(C/M))" yLabel="g(ω) per atom" fmtX={(v) => num(v, 0)} fmtY={(v) => num(v, 0)} />
        {model === '1d' && HIST.map((h, i) => {
          const x0 = (i * 2) / BINS
          const x1 = ((i + 1) * 2) / BINS
          const top = Math.min(h, 2.2)
          return <rect key={i} x={s.sx(x0) + 0.5} y={s.sy(top)} width={s.sx(x1) - s.sx(x0) - 1} height={s.sy(0) - s.sy(top)} fill="var(--ch-accent)" opacity="0.25" />
        })}
        <path d={curve((w) => Math.min(f(w), model === '1d' ? 2.2 : 3.6), 0.001, model === '1d' ? 1.999 : 1.999, s.sx, s.sy, 300)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.sx(2)} y1={s.top} x2={s.sx(2)} y2={s.bottom} stroke="var(--border)" strokeDasharray="3 3" />
      </svg>
      <p className="fig-dm-readout">
        {model === '1d' ? (
          <>
            <span>g at ω = 0: <b>{num(dos1d(1e-9))}</b></span>
            <span>g at ω = 1: <b>{num(dos1d(1))}</b></span>
            <span>g at ω = 1.99: <b>{num(dos1d(1.99))}</b></span>
          </>
        ) : (
          <>
            <span>g at ω = 1: <b>{num(dosDebye(1, 2))}</b></span>
            <span>g at ω = 2, the cutoff: <b>{num(dosDebye(1.9999, 2), 2)}</b></span>
          </>
        )}
      </p>
    </div>
  )
}
