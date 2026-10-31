import { useState } from 'react'
import { zeemanSplitting, zeemanFrequency, curieX } from '../../../lib/materials/magnetism.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import { num, sci } from './nlShared.js'

/**
 * Fig. - A spin in a field. The two levels of a g = 2 spin sit at ±μB B and
 * split linearly with B. The bars on the right are the Boltzmann populations
 * at the chosen temperature: the upper over the lower is exp(−2μB B/kT).
 */

const TEMPS = [1, 4, 300]
const W = 280
const H = 170
const TOP = 0.5788 // μB × 10 T, in meV

export default function MgZeeman() {
  const [B, setB] = useState(1)
  const [T, setT] = useState(300)
  const s = scales({ W, H, padL: 30, padR: 70, padT: 10, padB: 26, x0: 0, x1: 10, y0: -0.65, y1: 0.65 })
  const split = zeemanSplitting(B) * 1e3
  const x = curieX(B, T)
  const up = Math.exp(-x) / (Math.exp(x) + Math.exp(-x))
  const down = 1 - up
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Field B" value={B} min={0} max={10} step={0.5} onChange={setB} aria="Magnetic field in tesla" show={(v) => `${num(v, 1)} T`} />
        <Chips label="Temperature" options={TEMPS.map((t) => ({ value: t, label: `${t} K` }))} value={T} onChange={setT} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At ${B} tesla the levels are ${num(split, 3)} millielectronvolts apart; at ${T} kelvin ${num(down * 100, 1)} percent of spins are in the lower level.`}>
        <Axes s={s} xTicks={[0, 5, 10]} yTicks={[-0.5, 0, 0.5]} fmtY={(v) => (v < 0 ? `−${-v}` : String(v))} xLabel="B (T)" yLabel="E (meV)" y0Line={0} />
        <line x1={s.sx(0)} y1={s.sy(0)} x2={s.sx(10)} y2={s.sy(-TOP)} stroke="var(--ch-accent)" strokeWidth="1.5" />
        <line x1={s.sx(0)} y1={s.sy(0)} x2={s.sx(10)} y2={s.sy(TOP)} stroke="var(--text-secondary)" strokeWidth="1.5" />
        <line x1={s.sx(B)} y1={s.top} x2={s.sx(B)} y2={s.bottom} stroke="var(--border-strong)" strokeDasharray="3 3" />
        <text x={s.sx(10) - 2} y={s.sy(TOP) + 12} fontSize="8" textAnchor="end" fill="var(--text-secondary)">moment against B</text>
        <text x={s.sx(10) - 2} y={s.sy(-TOP) - 5} fontSize="8" textAnchor="end" fill="var(--text-secondary)">moment along B</text>
        <rect x={W - 62} y={s.sy(split / 2) - 5} width={50 * up} height={10} fill="var(--text-secondary)" />
        <rect x={W - 62} y={s.sy(-split / 2) - 5} width={50 * down} height={10} fill="var(--ch-accent)" />
        <text x={W - 62} y={s.top + 4} fontSize="8" fill="var(--text-muted)">population</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Splitting: <b>{num(split, 3)} meV</b></span>
        <span>Frequency: <b>{num(zeemanFrequency(B), 1)} GHz</b></span>
        <span>Upper over lower: <b>{sci(Math.exp(-2 * x), 2)}</b></span>
      </p>
    </div>
  )
}
