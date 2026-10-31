import { useState } from 'react'
import { AND_TABLE, XOR_TABLE, TOFFOLI, permutation, bitsLost, landauer, joulesToEv } from '../../../lib/complexity/turing.js'
import { svgStyle } from './snScales.js'
import { Chips } from './snShared.jsx'
import { num, sci } from './nlShared.js'

/**
 * Fig. - Bits destroyed, and the least heat they cost.
 *
 * Bars: the information a gate destroys on random inputs. AND maps four
 * inputs to one bit whose entropy is 0.811, so it destroys 1.19 bits; XOR
 * destroys 1; a Toffoli is a permutation and destroys none. The chips set
 * the temperature, and the readout gives Landauer's kT ln 2 per bit and the
 * least heat per AND: 2.87 × 10⁻²¹ J per bit at 300 K, 15,000 times less
 * at 20 mK.
 */

const GATES = [
  ['AND', bitsLost(AND_TABLE)],
  ['XOR', bitsLost(XOR_TABLE)],
  ['Toffoli', bitsLost(permutation([TOFFOLI(0, 1, 2)], 3))],
]
const TEMPS = [[300, '300 K'], [4, '4 K'], [0.02, '20 mK']]

export default function TuErase() {
  const [T, setT] = useState(300)
  const bar = (b) => 150 * (b / 1.25)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Temperature" options={TEMPS.map(([v, l]) => ({ value: v, label: l }))} value={T} onChange={setT} />
      </div>
      <svg viewBox="0 0 250 92" style={svgStyle(17)} role="img"
        aria-label="Bits destroyed: AND 1.19, XOR 1.00, Toffoli 0.">
        {GATES.map(([name, b], i) => (
          <g key={name}>
            <text x={52} y={22 + i * 26} fontSize="9" textAnchor="end" fill="var(--text-primary)">{name}</text>
            <rect x={58} y={12 + i * 26} width={Math.max(bar(b), 0.5)} height={14} fill="var(--ch-accent, var(--accent))" />
            <text x={62 + bar(b)} y={22 + i * 26} fontSize="9" fill="var(--text-secondary)">{num(b, 2)} bits</text>
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>kT ln 2: <b>{sci(landauer(T), 2)} J</b></span>
        <span>In eV: <b>{sci(joulesToEv(landauer(T)), 2)}</b></span>
        <span>Least heat per AND: <b>{sci(bitsLost(AND_TABLE) * landauer(T), 2)} J</b></span>
      </p>
    </div>
  )
}
