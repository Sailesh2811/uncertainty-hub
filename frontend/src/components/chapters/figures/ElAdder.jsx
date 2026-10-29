import { useState } from 'react'
import { rippleAdd, toBits, bitString } from '../../../lib/lab/electronics.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle } from './snScales.js'

/**
 * Fig. - a 2-bit ripple adder: a half adder on bit 0 and a full adder on
 * bit 1, with the carry passing between them. Choose A and B (0 to 3) and
 * read every wire.
 */

const W = 300
const H = 130
const VALUES = [0, 1, 2, 3].map((v) => ({ value: v, label: `${v} (${bitString(toBits(v, 2))})` }))

function Block({ x, title, ins, outs }) {
  return (
    <g>
      <rect x={x} y={34} width={96} height={56} rx="5" fill="var(--surface-soft)" stroke="var(--border-strong)" />
      <text x={x + 48} y={48} fontSize="8.5" textAnchor="middle" fill="var(--text-primary)">{title}</text>
      {ins.map((t, i) => (
        <text key={t} x={x + 48} y={62 + 10 * i} fontSize="7.5" textAnchor="middle" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{t}</text>
      ))}
      {outs.map((t, i) => (
        <text key={t} x={x + 48} y={104 + 10 * i} fontSize="8" textAnchor="middle" fill="var(--signal)" fontFamily="var(--font-mono)">{t}</text>
      ))}
    </g>
  )
}

export default function ElAdder() {
  const [a, setA] = useState(3)
  const [b, setB] = useState(2)
  const A = toBits(a, 2)
  const B = toBits(b, 2)
  const r = rippleAdd(A, B)
  const total = bitString([...r.sum, r.carry])

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="A" options={VALUES} value={a} onChange={setA} />
        <Chips label="B" options={VALUES} value={b} onChange={setB} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`A is ${bitString(A)} and B is ${bitString(B)}. Bit 0: half adder gives sum ${r.sum[0]}, carry ${r.carries[1]}. Bit 1: full adder gives sum ${r.sum[1]}, carry ${r.carry}. Result ${total}, which is ${r.value}.`}>
        <text x={W / 2} y={14} fontSize="9" textAnchor="middle" fill="var(--text-primary)" fontFamily="var(--font-mono)">
          {bitString(A)} + {bitString(B)} = {total}  ({a} + {b} = {r.value})
        </text>
        <Block x={168} title="Half adder, bit 0" ins={[`a0 = ${A[0]}, b0 = ${B[0]}`, 'XOR and AND']} outs={[`s0 = ${r.sum[0]}`, `c1 = ${r.carries[1]}`]} />
        <Block x={36} title="Full adder, bit 1" ins={[`a1 = ${A[1]}, b1 = ${B[1]}`, `carry in c1 = ${r.carries[1]}`]} outs={[`s1 = ${r.sum[1]}`, `carry out = ${r.carry}`]} />
        <path d="M168 62 L136 62 M140 58 L136 62 L140 66" fill="none" stroke="var(--ch-accent)" strokeWidth="1.4" />
        <text x={152} y={56} fontSize="7" textAnchor="middle" fill="var(--ch-accent)">c1</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Sum bits <b className="font-mono">{total}</b></span>
        <span>Value <b>{r.value}</b></span>
        <span>Gates <b>7</b></span>
      </p>
      <SettledReadout text={`${a} plus ${b}: ${total}, which is ${r.value}.`} />
    </div>
  )
}
