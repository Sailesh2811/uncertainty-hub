import { useState } from 'react'
import { concentrationTable, haarVariance, CONC_QUBITS, BANDWIDTHS } from '../../../lib/ml/quantumKernels.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { thousands } from './kqShared.js'

/**
 * Fig. - exponential concentration, and the bandwidth that holds it off.
 *
 * The spread (standard deviation) of the ZZ kernel between random pairs of
 * inputs, against the number of qubits, on a log scale. The dashed line is
 * the spread for Haar-random states. At bandwidth 1 the map follows it down;
 * a small bandwidth keeps the spread up by keeping the states close together.
 */

const W = 300
const H = 170
const PL = 36
const PR = 10
const PT = 10
const PB = 26
const LO = -3
const HI = 0
const sx = (n) => PL + ((W - PL - PR) * (n - 2)) / 6
const sy = (v) => PT + ((H - PT - PB) * (HI - Math.log10(v))) / (HI - LO)
const STYLE = {
  1: { stroke: 'var(--ch-accent)', dash: null },
  0.1: { stroke: 'var(--ch-accent)', dash: '1 3' },
  0.02: { stroke: 'var(--text-secondary)', dash: null },
}
const TICK = { 0: '1', '-1': '0.1', '-2': '0.01', '-3': '0.001' }

export default function KqConcentration() {
  const [c, setC] = useState(1)
  const rows = concentrationTable(c)
  const at8 = rows[rows.length - 1]
  const line = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p[0]).toFixed(1)} ${sy(p[1]).toFixed(1)}`).join('')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Bandwidth" options={BANDWIDTHS.map((b) => ({ value: b, label: `c = ${b}` }))} value={c} onChange={setC} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Spread of the ZZ kernel at bandwidth ${c}: ${rows.map((r) => `${r.n} qubits ${r.sd.toFixed(4)}`).join(', ')}.`}>
        <line x1={PL} y1={H - PB} x2={W - PR} y2={H - PB} stroke="var(--border-strong)" />
        <line x1={PL} y1={PT} x2={PL} y2={H - PB} stroke="var(--border-strong)" />
        {[0, -1, -2, -3].map((e) => (
          <g key={e}>
            <line x1={PL} y1={sy(10 ** e)} x2={W - PR} y2={sy(10 ** e)} stroke="var(--border)" strokeDasharray="2 3" />
            <text x={PL - 4} y={sy(10 ** e) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{TICK[e]}</text>
          </g>
        ))}
        {CONC_QUBITS.map((n) => <text key={n} x={sx(n)} y={H - PB + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{n}</text>)}
        <text x={W - PR} y={H - 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">qubits n</text>
        <text x={PL + 3} y={PT + 7} fontSize="8" fill="var(--text-secondary)">spread of k</text>
        <path d={line(CONC_QUBITS.map((n) => [n, Math.sqrt(haarVariance(n))]))} fill="none" stroke="var(--text-muted)" strokeDasharray="5 3" />
        {BANDWIDTHS.map((b) => (
          <path key={b} d={line(concentrationTable(b).map((r) => [r.n, r.sd]))} fill="none" stroke={STYLE[b].stroke}
            strokeWidth={b === c ? 2.2 : 1} strokeOpacity={b === c ? 1 : 0.45} strokeDasharray={STYLE[b].dash ?? undefined} />
        ))}
        {rows.map((r) => <circle key={r.n} cx={sx(r.n)} cy={sy(r.sd)} r="2.6" fill={STYLE[c].stroke} />)}
      </svg>
      <p className="fig-dm-readout">
        <span>At 8 qubits, c = {c}: spread <b>{at8.sd.toFixed(4)}</b> around a mean of <b>{at8.mean.toFixed(4)}</b></span>
        <span>Shots per entry to tell entries apart: <b>{thousands(at8.shotsToResolve)}</b></span>
      </p>
    </div>
  )
}
