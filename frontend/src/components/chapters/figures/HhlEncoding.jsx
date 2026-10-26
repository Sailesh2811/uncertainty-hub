import { useState } from 'react'
import { normalise, qubitsFor, ENCODE_EXAMPLE } from '../../../lib/quantum/hhlLesson.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - amplitude encoding.
 *
 * Top: the example b = (4, 2, 2, 1), divided by its length 5, becomes the
 * amplitudes of a two-qubit state; the bars show amplitudes and probabilities.
 * Bottom: the size slider. N numbers need only log₂ N qubits, but a general
 * state of that size needs on the order of N gates to prepare.
 */

const W = 280
const H = 130
const PAD = 26
const amps = normalise(ENCODE_EXAMPLE)
const LABELS = ['|00⟩', '|01⟩', '|10⟩', '|11⟩']

export default function HhlEncoding() {
  const [k, setK] = useState(20)
  const N = 2 ** k
  const q = qubitsFor(N)
  const bw = (W - 2 * PAD) / 4
  const sy = (v) => H - PAD - (H - 2 * PAD) * v

  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 320, width: '100%', display: 'block', margin: '0 auto' }}
        aria-label="b = (4, 2, 2, 1) encoded as amplitudes 0.8, 0.4, 0.4, 0.2 on two qubits; probabilities 0.64, 0.16, 0.16, 0.04.">
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        {amps.map((a, i) => (
          <g key={LABELS[i]}>
            <rect x={PAD + i * bw + 6} y={sy(a)} width={bw / 2 - 6} height={sy(0) - sy(a)} fill="var(--ch-accent)" />
            <rect x={PAD + i * bw + bw / 2} y={sy(a * a)} width={bw / 2 - 6} height={sy(0) - sy(a * a)} fill="var(--signal)" opacity="0.7" />
            <text x={PAD + i * bw + bw / 2} y={H - PAD + 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{LABELS[i]}</text>
            <text x={PAD + i * bw + bw / 4 + 3} y={sy(a) - 3} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{a.toFixed(1)}</text>
          </g>
        ))}
        <text x={PAD} y={12} fontSize="9" fill="var(--ch-accent)">amplitude</text>
        <text x={PAD + 60} y={12} fontSize="9" fill="var(--signal)">probability</text>
      </svg>

      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Exponent k, N = 2ᵏ</span>
          <input type="range" min="1" max="40" step="1" value={k} onChange={(e) => setK(Number(e.target.value))}
            aria-label="Exponent k of the vector size" aria-valuetext={`${k}`} />
          <b>{k}</b>
        </label>
      </div>

      <p className="fig-dm-readout">
        <span>Entries N: <b>{N.toLocaleString('en-US')}</b></span>
        <span>Qubits: <b>{q}</b></span>
        <span>Gates for a general state: <b>about {N.toLocaleString('en-US')}</b></span>
      </p>
      <SettledReadout text={`${N} entries fit in ${q} qubits, but a general state of that size needs on the order of ${N} gates.`} />
    </div>
  )
}
