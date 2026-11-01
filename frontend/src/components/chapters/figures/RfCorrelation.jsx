import { useMemo } from 'react'
import { crossCorrelate } from '../../../lib/lab/rf.js'
import { svgStyle, lin, logScale } from './snScales.js'
import { Pow10 } from './snShared.jsx'
import { num } from './rfShared.js'

/**
 * Fig. - A signal found under the noise by cross-correlation.
 *
 * Two channels see one signal of variance 0.01 through independent noise of
 * variance 1 each, so the signal is 20 dB below either channel's noise. The
 * cross-correlation estimate, with its standard error bar, against the number
 * of samples n: −0.0523 ± 0.0319 at 1000 samples, 0.0098 ± 0.0010 at a
 * million. The dashed line is the true 0.01.
 */

const W = 300
const H = 170
const NS = [1e3, 1e4, 1e5, 1e6]

export default function RfCorrelation() {
  const pts = useMemo(() => NS.map((n) => ({ n, ...crossCorrelate({ n }) })), [])
  const left = 40
  const right = W - 14
  const top = 10
  const bottom = H - 28
  const sx = logScale(5e2, 2e6, left, right)
  const sy = lin(-0.1, 0.05, bottom, top)
  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Cross-correlation estimates: ${pts.map((p) => `${num(p.cross, 4)} plus or minus ${num(p.stderr, 4)}`).join('; ')}. True value 0.01.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[-0.1, -0.05, 0, 0.05].map((v) => (
          <text key={v} x={left - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{num(v, 2)}</text>
        ))}
        {[3, 4, 5, 6].map((e) => <Pow10 key={e} x={sx(10 ** e)} y={bottom + 11} e={e} />)}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">samples n</text>
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">cross-correlation</text>
        <line x1={left} y1={sy(0)} x2={right} y2={sy(0)} stroke="var(--border)" />
        <line x1={left} y1={sy(0.01)} x2={right} y2={sy(0.01)} stroke="var(--text-primary)" strokeDasharray="4 3" />
        {pts.map((p) => (
          <g key={p.n}>
            <line x1={sx(p.n)} x2={sx(p.n)} y1={sy(p.cross - p.stderr)} y2={sy(p.cross + p.stderr)} stroke="var(--ch-accent, var(--accent))" />
            <circle cx={sx(p.n)} cy={sy(p.cross)} r="3" fill="var(--ch-accent, var(--accent))" />
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        {pts.map((p) => (
          <span key={p.n}>n = 10<sup>{Math.round(Math.log10(p.n))}</sup>: <b>{num(p.cross, 4)} ± {num(p.stderr, 4)}</b></span>
        ))}
      </p>
    </div>
  )
}
