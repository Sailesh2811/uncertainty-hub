import { useState } from 'react'
import { dosTB, dosConeCell, densityFromEF, gatePerVolt } from '../../../lib/materials/twoD.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Graphene's density of states, and filling it with a gate.
 *
 * The tight-binding density of states per cell per spin, binned over the
 * whole zone, with the cone's straight line g ∝ |E| on top. It vanishes at
 * E = 0 and peaks at ±t (the van Hove points, from the saddles at M). The
 * slider sets the Fermi level and the readout gives the carrier density and
 * the gate voltage across 300 nm of silicon dioxide, using the measured
 * velocity 1.0 × 10⁶ m/s.
 */

const VIEWS = [{ value: 'all', label: 'Whole band' }, { value: 'near', label: 'Near zero' }]
const W = 280
const H = 170
let cache = null
const table = () => (cache ??= dosTB({ N: 240, bins: 120 }))

export default function TdDos() {
  const [view, setView] = useState('all')
  const [EF, setEF] = useState(0.1)
  const e = view === 'all' ? 9 : 1.2
  const ymax = view === 'all' ? 0.34 : 0.06
  const s = scales({ W, H, padL: 28, padR: 8, padT: 8, padB: 26, x0: -e, x1: e, y0: 0, y1: ymax })
  const bars = table().filter((b) => Math.abs(b.E) <= e)
  const n = densityFromEF(EF)
  const g = gatePerVolt()
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Range" options={VIEWS} value={view} onChange={setView} />
        <OsSlider label="Fermi level" value={EF} min={0} max={0.3} step={0.05} onChange={setEF} aria="Fermi level above the Dirac point in electronvolts" show={(v) => `${num(v, 2)} eV`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label="Density of states of graphene from tight binding, zero at the Dirac point and peaked at plus and minus t, with the straight line of the cone.">
        <Axes s={s} xTicks={view === 'all' ? [-8.1, -2.7, 0, 2.7, 8.1] : [-1, 0, 1]} fmtX={(v) => (v < 0 ? `−${-v}` : String(v))} yTicks={[0]} xLabel="E (eV)" yLabel="g(E)" />
        <path d={bars.map((b, i) => `${i ? 'L' : 'M'}${s.sx(b.E).toFixed(1)} ${s.sy(Math.min(b.g, ymax)).toFixed(1)}`).join('')}
          fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.6" />
        <path d={path((x) => dosConeCell(x), -e, e, s.sx, s.sy, 120, 0, ymax)} fill="none" stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <line x1={s.sx(EF)} y1={s.top} x2={s.sx(EF)} y2={s.bottom} stroke="var(--signal)" strokeWidth="1.2" />
      </svg>
      <p className="fig-dm-readout">
        <span>Carriers: <b>{num(n * 1e-16, 2)} × 10¹² per cm²</b></span>
        <span>Gate on 300 nm SiO₂: <b>{num(n / g, 1)} V</b></span>
      </p>
    </div>
  )
}
