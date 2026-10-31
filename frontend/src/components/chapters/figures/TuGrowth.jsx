import { useState } from 'react'
import { seconds, YEAR } from '../../../lib/complexity/turing.js'
import { svgStyle, logScale } from './snScales.js'
import { Chips, Pow10 } from './snShared.jsx'
import { duration } from './tuShared.js'

/**
 * Fig. - Five growth rates at a billion operations a second.
 *
 * Time to run n, n log n, n², n³ and 2ⁿ operations against n from 1 to 100,
 * on a log time axis. The dashed lines mark one second and one year. The
 * polynomials stay under a millisecond at n = 100; 2ⁿ passes a second near
 * n = 30, a year near n = 55, and is 4.02 × 10¹³ years at n = 100.
 */

const RATES = [
  ['n', 'n'],
  ['nlogn', 'n log n'],
  ['n2', 'n²'],
  ['n3', 'n³'],
  ['exp', '2ⁿ'],
]
const W = 280
const H = 190
const Y0 = 1e-9
const Y1 = 1e22

export default function TuGrowth() {
  const [n, setN] = useState(60)
  const left = 30
  const right = W - 34
  const top = 8
  const bottom = H - 26
  const sx = (v) => left + ((right - left) * (v - 1)) / 99
  const sy = logScale(Y0, Y1, bottom, top)
  const curve = (f) => {
    let d = ''
    for (let v = 1; v <= 100; v += 1) {
      const t = Math.min(Y1, Math.max(Y0, seconds(f, v)))
      d += `${v === 1 ? 'M' : 'L'}${sx(v).toFixed(1)} ${sy(t).toFixed(1)}`
    }
    return d
  }
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Input size" options={[20, 40, 60, 100].map((v) => ({ value: v, label: `n = ${v}` }))} value={n} onChange={setN} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At n = ${n}: n squared takes ${duration(seconds('n2', n))}, two to the n takes ${duration(seconds('exp', n))}.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[-9, -3, 3, 9, 15, 21].map((e) => <Pow10 key={e} x={left - 4} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">time (s)</text>
        {[0, 25, 50, 75, 100].map((v) => (
          <text key={v} x={sx(Math.max(1, v))} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">input size n</text>
        {[[1, '1 s'], [YEAR, '1 year']].map(([t, l]) => (
          <g key={l}>
            <line x1={left} y1={sy(t)} x2={right} y2={sy(t)} stroke="var(--text-muted)" strokeDasharray="4 3" />
            <text x={right + 3} y={sy(t) + 3} fontSize="7" fill="var(--text-muted)">{l}</text>
          </g>
        ))}
        {RATES.map(([f, label], i) => (
          <g key={f}>
            <path d={curve(f)} fill="none" stroke={f === 'exp' ? 'var(--ch-accent, var(--accent))' : 'var(--text-secondary)'}
              strokeWidth={f === 'exp' ? 1.8 : 1} strokeDasharray={i % 2 ? '3 2' : undefined} />
            <text x={right + 3} y={sy(Math.min(Y1, seconds(f, 100))) + (f === 'nlogn' ? -2 : 3)} fontSize="7"
              fill={f === 'exp' ? 'var(--ch-accent, var(--accent))' : 'var(--text-secondary)'}>{label}</text>
          </g>
        ))}
        <line x1={sx(n)} y1={top} x2={sx(n)} y2={bottom} stroke="var(--border-strong)" />
      </svg>
      <p className="fig-dm-readout">
        <span>n²: <b>{duration(seconds('n2', n))}</b></span>
        <span>n³: <b>{duration(seconds('n3', n))}</b></span>
        <span>2ⁿ: <b>{duration(seconds('exp', n))}</b></span>
      </p>
    </div>
  )
}
