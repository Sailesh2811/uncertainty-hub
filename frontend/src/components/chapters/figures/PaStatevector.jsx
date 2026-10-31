import { useState } from 'react'
import { BELL_STEPS } from '../../../lib/programming/algorithms.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. the statevector simulator, one line at a time.
 *
 * The four bars are the entries of psi, labelled |q0 q1⟩ in the chapter's
 * order (left qubit first). Each step is one line of the program in Part 08:
 * start in |00⟩, apply kron(H, I), apply CNOT. The bar height is the
 * amplitude; the number under it is its square, the probability.
 */

const W = 240
const H = 130
const LABELS = ['|00⟩', '|01⟩', '|10⟩', '|11⟩']

export default function PaStatevector() {
  const [step, setStep] = useState(2)
  const { amps, code } = BELL_STEPS[step]
  const base = H - 34
  const sy = (a) => base - a * (base - 12)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Step" value={step} onChange={setStep} options={BELL_STEPS.map((s, i) => ({ value: i, label: s.label }))} />
      </div>
      <p className="fig-dm-readout"><code>{code}</code></p>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(16)} role="img"
        aria-label={`After ${BELL_STEPS[step].label}: amplitudes ${amps.map((a, i) => `${LABELS[i]} ${a.toFixed(4)}`).join(', ')}.`}>
        <line x1="14" y1={base} x2={W - 14} y2={base} stroke="var(--border-strong)" />
        {amps.map((a, i) => {
          const x = 26 + i * 52
          return (
            <g key={LABELS[i]}>
              {a > 0 && <rect x={x} y={sy(a)} width="32" height={base - sy(a)} fill="var(--ch-accent)" opacity="0.85" />}
              <text x={x + 16} y={sy(a) - 4} fontSize="8.5" textAnchor="middle" fill="var(--text-secondary)">{a.toFixed(4)}</text>
              <text x={x + 16} y={base + 12} fontSize="9" textAnchor="middle" fill="var(--text-primary)">{LABELS[i]}</text>
              <text x={x + 16} y={base + 24} fontSize="8" textAnchor="middle" fill="var(--signal)">{(a * a).toFixed(2)}</text>
            </g>
          )
        })}
      </svg>
      <SettledReadout text={`After ${BELL_STEPS[step].label}: probabilities ${amps.map((a) => (a * a).toFixed(2)).join(', ')}.`} />
    </div>
  )
}
