import { useState } from 'react'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './qnShared.js'
import { qrnnTraceCircuit } from '../../../lib/ml/qnn.js'

/**
 * Fig. - a QRNN cell, as a sketch. One memory qubit carries information
 * from step to step. At each step the input bit sets a fresh input qubit,
 * a controlled RY(α) turns the memory when the bit is 1, and the input
 * qubit is reset. The dots are ⟨Z⟩ of the memory after each step. Click a
 * bit to flip it. α = π gives the parity of the bits so far.
 */

const W = 300
const H = 130
const ALPHAS = [
  { value: Math.PI, label: 'α = π' },
  { value: Math.PI / 2, label: 'α = π/2' },
  { value: Math.PI / 4, label: 'α = π/4' },
]

export default function QnQrnn() {
  const [bits, setBits] = useState([1, 0, 1, 1, 0, 1])
  const [alpha, setAlpha] = useState(Math.PI)
  const z = qrnnTraceCircuit(bits, alpha)
  const sx = (i) => 40 + i * 42
  const sy = (v) => 104 - 30 * (v + 1)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Turn per 1, α" value={alpha} onChange={setAlpha} options={ALPHAS} />
        <div className="fig-dm-row" role="group" aria-label="Input bits">
          {bits.map((b, i) => (
            <button key={i} type="button" className={`fig-dm-chip${b ? ' is-on' : ''}`} aria-pressed={b === 1}
              aria-label={`Bit ${i + 1} is ${b}`} onClick={() => setBits(bits.map((v, j) => (j === i ? 1 - v : v)))}>
              {b}
            </button>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Memory reading after each of the 6 bits ${bits.join(' ')}: ${z.map((v) => fmt(v, 2)).join(', ')}.`}>
        <text x={6} y={14} fontSize="8" fill="var(--text-secondary)">input</text>
        <text x={6} y={108} fontSize="8" fill="var(--text-secondary)">⟨Z⟩ memory</text>
        <line x1={30} y1={sy(0)} x2={W - 8} y2={sy(0)} stroke="var(--border)" />
        {bits.map((b, i) => (
          <g key={i}>
            <rect x={sx(i) - 13} y={4} width={26} height={16} rx={3} fill={b ? 'var(--ch-accent)' : 'var(--surface-soft)'} opacity={b ? 0.35 : 1} stroke="var(--border-strong)" />
            <text x={sx(i)} y={15} fontSize="8.5" textAnchor="middle" fill="var(--text-primary)">{b}</text>
            <line x1={sx(i)} y1={20} x2={sx(i)} y2={sy(z[i])} stroke="var(--border)" strokeDasharray="2 2" />
            {i > 0 && <line x1={sx(i - 1)} y1={sy(z[i - 1])} x2={sx(i)} y2={sy(z[i])} stroke="var(--ch-accent)" strokeWidth="1.5" />}
            <circle cx={sx(i)} cy={sy(z[i])} r="3.5" fill="var(--ch-accent)" />
            <text x={sx(i)} y={sy(z[i]) - 6} fontSize="7.5" textAnchor="middle" fill="var(--text-secondary)">{fmt(z[i], 2)}</text>
          </g>
        ))}
      </svg>
      <SettledReadout text={`Bits ${bits.join(' ')}, alpha ${fmt(alpha, 2)}: final memory reading ${fmt(z[z.length - 1], 2)}.`} />
    </div>
  )
}
