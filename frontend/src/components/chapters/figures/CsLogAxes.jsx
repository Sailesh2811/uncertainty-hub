import { Pow10 } from './snShared.jsx'

/**
 * Log-log axes for the Classical Sensing and Noise figures (Cs...). `sx` and
 * `sy` come from logScale in snScales.js; the ticks are whole decades from
 * x0 to x1 and y0 to y1, labelled as powers of ten.
 */
export default function CsLogAxes({ sx, sy, x0, x1, y0, y1, left, right, top, bottom, xLabel, yLabel, every = 1 }) {
  const decades = (lo, hi) => {
    const out = []
    for (let e = Math.ceil(Math.log10(lo) - 1e-9); e <= Math.floor(Math.log10(hi) + 1e-9); e += every) out.push(e)
    return out
  }
  return (
    <g>
      <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
      <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
      {decades(x0, x1).map((e) => <Pow10 key={`x${e}`} x={sx(10 ** e)} y={bottom + 11} e={e} />)}
      {decades(y0, y1).map((e) => <Pow10 key={`y${e}`} x={left - 4} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
      {xLabel && <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">{xLabel}</text>}
      {yLabel && <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">{yLabel}</text>}
    </g>
  )
}
