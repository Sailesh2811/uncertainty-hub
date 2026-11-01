import { useState } from 'react'
import { TOFFOLI, FREDKIN, permutation, bitsOf } from '../../../lib/complexity/turing.js'
import { svgStyle } from './snScales.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. - Two reversible gates as permutations of eight strings.
 *
 * Each row is an input string a b c and the string the gate turns it into.
 * The Toffoli flips c when a and b are both 1, so it swaps 110 and 111 and
 * leaves the other six alone. The Fredkin swaps b and c when a is 1, so it
 * swaps 101 and 110. Every output appears exactly once: no information is
 * lost, and running the gate twice gives back the input.
 */

const GATES = {
  toffoli: { name: 'Toffoli', gate: TOFFOLI(0, 1, 2) },
  fredkin: { name: 'Fredkin', gate: FREDKIN(0, 1, 2) },
}

export default function TuGates() {
  const [key, setKey] = useState('toffoli')
  const perm = permutation([GATES[key].gate], 3)
  const str = (i) => bitsOf(i, 3).join('')
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Gate" options={Object.entries(GATES).map(([k, v]) => ({ value: k, label: v.name }))} value={key} onChange={setKey} />
      </div>
      <svg viewBox="0 0 160 200" style={svgStyle(11)} role="img"
        aria-label={`${GATES[key].name}: ${perm.map((p, i) => (p !== i ? `${str(i)} goes to ${str(p)}` : null)).filter(Boolean).join(', ')}; the other six are unchanged.`}>
        <text x={40} y={12} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">in a b c</text>
        <text x={120} y={12} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">out</text>
        {perm.map((p, i) => {
          const y = 30 + i * 21
          const hit = p !== i
          return (
            <g key={i}>
              {hit && <rect x={14} y={y - 12} width={132} height={17} fill="var(--surface-muted)" />}
              <text x={40} y={y} fontSize="11" textAnchor="middle" fontFamily="var(--font-mono)" fill="var(--text-primary)">{str(i)}</text>
              <line x1={62} y1={y - 4} x2={96} y2={y - 4} stroke={hit ? 'var(--ch-accent, var(--accent))' : 'var(--border-strong)'} strokeWidth={hit ? 1.6 : 1} />
              <path d={`M96 ${y - 7}L101 ${y - 4}L96 ${y - 1}Z`} fill={hit ? 'var(--ch-accent, var(--accent))' : 'var(--border-strong)'} />
              <text x={120} y={y} fontSize="11" textAnchor="middle" fontFamily="var(--font-mono)"
                fill={hit ? 'var(--ch-accent, var(--accent))' : 'var(--text-primary)'} fontWeight={hit ? 700 : 400}>{str(p)}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
