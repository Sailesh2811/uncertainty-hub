import { useState } from 'react'
import { log2Work, yearsFor } from '../../../lib/pqc/rsa.js'
import { Chips } from './snShared.jsx'
import { svgStyle } from './deShared.js'
import { yearsText } from './rsShared.js'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - the work to factor a b-bit modulus, as bars on a scale of powers of
 * two (each step right doubles the work). Trial division and Pollard rho
 * are exponential in b; the number field sieve is sub-exponential; Shor's
 * Toffoli count grows as b cubed. Numbers from lib/pqc/rsa.js, which takes
 * the sieve and Shor's count from the Shor's Algorithm lesson's model.
 */

const SIZES = [512, 1024, 2048, 4096]
const ROWS = [
  ['trial', 'Trial division'],
  ['rho', 'Pollard rho'],
  ['gnfs', 'Number field sieve'],
  ['shor', 'Shor (gates)'],
]

export default function RsCost() {
  const [bits, setBits] = useState(2048)
  const w = log2Work(bits)
  const MAX = 300
  const W = 320
  const H = 128
  const x = (v) => 104 + ((W - 116) * Math.min(v, MAX)) / MAX

  return (
    <div className="fig-dm-panel">
      <Chips label="Key size" options={SIZES.map((s) => ({ value: s, label: `${s} bits` }))} value={bits} onChange={setBits} />
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Work for ${bits} bits, as powers of two: trial division ${w.trial.toFixed(0)}, Pollard rho ${w.rho.toFixed(0)}, number field sieve ${w.gnfs.toFixed(1)}, Shor ${w.shor.toFixed(1)}.`}>
        {ROWS.map(([k, label], i) => {
          const y = 12 + i * 26
          const over = w[k] > MAX
          return (
            <g key={k}>
              <text x={0} y={y + 11} fontSize="9" fill="var(--text-secondary)">{label}</text>
              <rect x={104} y={y} width={x(w[k]) - 104} height={14} fill={k === 'shor' ? 'var(--signal)' : 'var(--ch-accent)'} opacity="0.85" />
              <text x={Math.min(x(w[k]) + 4, W - 40)} y={y + 11} fontSize="9" fill="var(--text-primary)">
                2<tspan dy="-3" fontSize="7">{w[k].toFixed(k === 'trial' || k === 'rho' ? 0 : 1)}</tspan>{over ? ' (off scale)' : ''}
              </text>
            </g>
          )
        })}
        <text x={104} y={H - 4} fontSize="8" fill="var(--text-muted)">0</text>
        <text x={W - 12} y={H - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">2 to the 300</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Sieve at 10<sup>12</sup> operations a second: <b>{yearsText(yearsFor(w.gnfs))}</b></span>
      </p>
      <SettledReadout text={`${bits} bits: the number field sieve needs 2 to the ${w.gnfs.toFixed(1)} operations, about ${yearsText(yearsFor(w.gnfs))} at a million million a second. Shor needs about 2 to the ${w.shor.toFixed(1)} gates.`} />
    </div>
  )
}
