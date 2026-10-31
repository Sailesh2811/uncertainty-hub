import { useState } from 'react'
import { ADDER_PRESETS, WIRES, adderReport, adderRun } from '../../../lib/complexity/turing.js'
import { svgStyle } from './snScales.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. - Compute, copy, uncompute.
 *
 * A reversible full adder on six wires, run on a = b = c = 1. Dots are
 * controls and ⊕ a flipped target. Compute (two Toffolis, two CNOTs) puts
 * the sum on c and the carry on d, and leaves a ⊕ b on b. Copy writes sum
 * and carry onto the fresh wires s and co. Uncompute runs compute
 * backwards, and b, c and d return to their starting values: three garbage
 * wires become none, for ten gates instead of six.
 */

const W = 290
const H = 150
const X0 = 30
const ROW = 20

export default function TuBennett() {
  const [key, setKey] = useState('bennett')
  const { gates } = ADDER_PRESETS[key]
  const rep = adderReport(gates)
  const out = adderRun(gates, 1, 1, 1)
  const start = [1, 1, 1, 0, 0, 0]
  const y = (w) => 16 + w * ROW
  const dx = (W - X0 - 50) / 10
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Stage" options={Object.entries(ADDER_PRESETS).map(([k, v]) => ({ value: k, label: v.name }))} value={key} onChange={setKey} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`${ADDER_PRESETS[key].name}: ${rep.gates} gates, ${rep.garbage} garbage wires, outputs s = ${out[4]} and co = ${out[5]}.`}>
        {WIRES.map((name, w) => (
          <g key={name}>
            <text x={4} y={y(w) + 3} fontSize="9" fontFamily="var(--font-mono)" fill="var(--text-secondary)">{name}={start[w]}</text>
            <line x1={X0} y1={y(w)} x2={W - 40} y2={y(w)} stroke="var(--border-strong)" />
            <text x={W - 36} y={y(w) + 3} fontSize="9" fontFamily="var(--font-mono)"
              fill={w < 4 && out[w] !== start[w] ? 'var(--ch-accent, var(--accent))' : 'var(--text-primary)'}
              fontWeight={w >= 4 ? 700 : 400}>{out[w]}</text>
          </g>
        ))}
        {gates.map((g, i) => {
          const x = X0 + 10 + i * dx
          const wires = [...g.controls, g.target]
          return (
            <g key={i}>
              <line x1={x} y1={y(Math.min(...wires))} x2={x} y2={y(Math.max(...wires))} stroke="var(--text-primary)" />
              {g.controls.map((c) => <circle key={c} cx={x} cy={y(c)} r="2.6" fill="var(--text-primary)" />)}
              <circle cx={x} cy={y(g.target)} r="5" fill="var(--surface)" stroke="var(--text-primary)" />
              <line x1={x - 5} y1={y(g.target)} x2={x + 5} y2={y(g.target)} stroke="var(--text-primary)" />
              <line x1={x} y1={y(g.target) - 5} x2={x} y2={y(g.target) + 5} stroke="var(--text-primary)" />
            </g>
          )
        })}
        <text x={W - 36} y={H - 12} fontSize="7" fill="var(--text-muted)">end</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Gates: <b>{rep.gates}</b></span>
        <span>Sum and carry on s, co: <b>{rep.correct ? 'yes' : 'no'}</b></span>
        <span>Garbage wires: <b>{rep.garbage}</b></span>
      </p>
    </div>
  )
}
