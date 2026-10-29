import { useState } from 'react'
import { worstSteps } from '../../../lib/programming/algorithms.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'
import { Pow10 } from './snShared.jsx'

/**
 * Fig. how step counts grow with n.
 *
 * Worst-case steps of the four algorithms in the chapter against the input
 * size n, both axes logarithmic: binary search (bit_length of n), linear
 * search (n), merge sort (about n log2 n) and insertion sort (n(n − 1)/2).
 * The slider moves a marker along n and reads the four counts there.
 */

const W = 280
const H = 190
const PAD = { l: 34, r: 12, t: 10, b: 26 }
const X0 = 1
const X1 = 20 // log2 n from 2 to 2^20
const Y1 = 12 // log10 steps up to 10^12
const sx = (lg2) => PAD.l + ((W - PAD.l - PAD.r) * (lg2 - X0)) / (X1 - X0)
const sy = (steps) => H - PAD.b - ((H - PAD.t - PAD.b) * Math.log10(Math.max(1, steps))) / Y1

const CURVES = [
  { key: 'binary', label: 'binary search', dash: '' },
  { key: 'linear', label: 'linear search', dash: '4 3' },
  { key: 'merge', label: 'merge sort', dash: '' },
  { key: 'insertion', label: 'insertion sort', dash: '4 3' },
]

function curve(key) {
  let d = ''
  for (let k = X0; k <= X1; k += 0.25) {
    const n = Math.round(2 ** k)
    d += `${d ? 'L' : 'M'}${sx(k).toFixed(1)} ${sy(worstSteps(n)[key]).toFixed(1)}`
  }
  return d
}

export default function PaGrowth() {
  const [k, setK] = useState(10)
  const n = 2 ** k
  const s = worstSteps(n)
  const fmt = (v) => v.toLocaleString('en-US')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>n</span>
          <input type="range" min="1" max="20" step="1" value={k} onChange={(e) => setK(Number(e.target.value))}
            aria-label="Input size n, as a power of two" aria-valuetext={fmt(n)} />
          <b>{fmt(n)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(19)} role="img"
        aria-label={`At n = ${fmt(n)}: binary search ${fmt(s.binary)} probes, linear search ${fmt(s.linear)}, merge sort ${fmt(s.merge)} comparisons, insertion sort ${fmt(s.insertion)}.`}>
        <line x1={PAD.l} y1={H - PAD.b} x2={W - PAD.r} y2={H - PAD.b} stroke="var(--border-strong)" />
        <line x1={PAD.l} y1={PAD.t} x2={PAD.l} y2={H - PAD.b} stroke="var(--border-strong)" />
        {[0, 3, 6, 9, 12].map((e) => <Pow10 key={e} x={PAD.l - 4} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
        {[1, 5, 10, 15, 20].map((lg) => (
          <g key={lg}>
            <text x={sx(lg)} y={H - PAD.b + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">2<tspan dy="-3" fontSize="6">{lg}</tspan></text>
          </g>
        ))}
        <text x={W - PAD.r} y={H - 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">n</text>
        <text x={PAD.l + 3} y={PAD.t + 7} fontSize="8" fill="var(--text-secondary)">steps</text>
        {CURVES.map((c, i) => (
          <g key={c.key}>
            <path d={curve(c.key)} fill="none" stroke={i % 2 ? 'var(--text-secondary)' : 'var(--ch-accent)'} strokeWidth="1.6" strokeDasharray={c.dash} />
            <text x={W - PAD.r - 2} y={sy(worstSteps(2 ** X1)[c.key]) - 3} fontSize="7.5" textAnchor="end" fill="var(--text-secondary)">{c.label}</text>
          </g>
        ))}
        <line x1={sx(k)} y1={PAD.t} x2={sx(k)} y2={H - PAD.b} stroke="var(--signal)" strokeDasharray="2 2" />
        {CURVES.map((c) => <circle key={c.key} cx={sx(k)} cy={sy(s[c.key])} r="2.6" fill="var(--signal)" />)}
      </svg>

      <p className="fig-dm-readout">
        <span>Binary search: <b>{fmt(s.binary)}</b></span>
        <span>Linear search: <b>{fmt(s.linear)}</b></span>
        <span>Merge sort: <b>{fmt(s.merge)}</b></span>
        <span>Insertion sort: <b>{fmt(s.insertion)}</b></span>
      </p>
      <SettledReadout text={`n = ${fmt(n)}: binary ${fmt(s.binary)}, linear ${fmt(s.linear)}, merge ${fmt(s.merge)}, insertion ${fmt(s.insertion)}.`} />
    </div>
  )
}
