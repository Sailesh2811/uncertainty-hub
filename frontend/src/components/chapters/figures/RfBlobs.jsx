import { useMemo, useState } from 'react'
import { iqPoints, shots } from '../../../lib/lab/rf.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { pct } from './rfShared.js'

/**
 * Fig. - Single-shot readout in the IQ plane.
 *
 * 1000 seeded shots prepared in each state, integrated for τ (400 of each are
 * drawn). The resonator gives the point (0.369, −0.483) for state 0 and
 * (0.369, 0.483) for state 1, 0.965 apart. Each shot lands a Gaussian
 * distance from its point, of width 0.25/√(τ in µs) per quadrature; a few
 * state 1 shots decay during the readout and land between. The dashed line
 * is the threshold half way. At τ = 1 µs: 30 and 33 shots on the wrong side,
 * fidelity 96.85%.
 */

const W = 260
const H = 260

export default function RfBlobs() {
  const [tau, setTau] = useState(1)
  const full = useMemo(() => shots(tau), [tau])
  const { p0, p1 } = iqPoints()
  const sx = lin(-0.4, 1.1, 14, W - 10)
  const sy = lin(-1.1, 1.1, H - 14, 10)
  const midY = sy((p0[1] + p1[1]) / 2)
  const zero = full.zero.slice(0, 400)
  const one = full.one.slice(0, 400)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Integration time" options={[0.5, 1, 2].map((v) => ({ value: v, label: `${v} µs` }))} value={tau} onChange={setTau} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(17)} role="img"
        aria-label={`IQ plane at ${tau} microseconds: ${full.wrong0} of 1000 state 0 shots and ${full.wrong1} of 1000 state 1 shots on the wrong side.`}>
        <line x1={sx(-0.4)} y1={sy(0)} x2={sx(1.1)} y2={sy(0)} stroke="var(--border)" />
        <line x1={sx(0)} y1={sy(-1.1)} x2={sx(0)} y2={sy(1.1)} stroke="var(--border)" />
        <text x={sx(1.1) - 2} y={sy(0) - 4} fontSize="9" textAnchor="end" fill="var(--text-secondary)">I</text>
        <text x={sx(0) + 4} y={sy(1.1) + 8} fontSize="9" fill="var(--text-secondary)">Q</text>
        {zero.map((p, i) => <circle key={`a${i}`} cx={sx(p[0])} cy={sy(p[1])} r="1.3" fill="var(--text-muted)" opacity="0.55" />)}
        {one.map((p, i) => <circle key={`b${i}`} cx={sx(p[0])} cy={sy(p[1])} r="1.3" fill="var(--ch-accent, var(--accent))" opacity="0.55" />)}
        <line x1={sx(-0.4)} y1={midY} x2={sx(1.1)} y2={midY} stroke="var(--text-primary)" strokeDasharray="4 3" />
        <circle cx={sx(p0[0])} cy={sy(p0[1])} r="3.5" fill="none" stroke="var(--text-primary)" />
        <circle cx={sx(p1[0])} cy={sy(p1[1])} r="3.5" fill="none" stroke="var(--text-primary)" />
        <text x={sx(p0[0]) + 10} y={sy(p0[1]) + 16} fontSize="9" fill="var(--text-secondary)">state 0</text>
        <text x={sx(p1[0]) + 10} y={sy(p1[1]) - 10} fontSize="9" fill="var(--text-secondary)">state 1</text>
      </svg>
      <p className="fig-dm-readout">
        <span>State 0 called 1: <b>{full.wrong0} of 1000</b></span>
        <span>State 1 called 0: <b>{full.wrong1} of 1000</b></span>
        <span>Fidelity: <b>{pct(full.fidelity)}</b></span>
      </p>
    </div>
  )
}
