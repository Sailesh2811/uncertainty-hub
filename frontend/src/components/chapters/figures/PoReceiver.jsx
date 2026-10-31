import { useState } from 'react'
import { STATES, passiveReceiver } from '../../../lib/qcomm/polarisation.js'
import { svgStyle } from './snScales.js'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - The passive BB84 receiver.
 *
 * One photon meets a 50:50 beam splitter, which picks the basis at random.
 * The transmitted arm has a PBS in H/V; the reflected arm has a half wave
 * plate at 22.5° and a PBS, so it measures D/A. The bars are the
 * probabilities of the four detectors. H fires the H detector with 0.50,
 * never V, and D or A with 0.25 each; the D/A clicks are discarded in
 * sifting, so half the photons survive.
 */

const DETS = ['H', 'V', 'D', 'A']

export default function PoReceiver() {
  const [input, setInput] = useState('H')
  const p = passiveReceiver(STATES[input])
  const x = (i) => 28 + i * 52
  const right = ['H', 'V'].includes(input) ? p.H + p.V : p.D + p.A
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Alice sends" options={DETS.map((k) => ({ value: k, label: k }))} value={input} onChange={setInput} />
      </div>
      <svg viewBox="0 0 236 110" style={svgStyle(19)} role="img"
        aria-label={`Input ${input}: detectors H ${num(p.H, 2)}, V ${num(p.V, 2)}, D ${num(p.D, 2)}, A ${num(p.A, 2)}.`}>
        <line x1={14} y1={90} x2={226} y2={90} stroke="var(--border-strong)" />
        <text x={x(0) + 44} y={12} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">H/V arm</text>
        <text x={x(2) + 44} y={12} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">D/A arm</text>
        {DETS.map((d, i) => (
          <g key={d}>
            <rect x={x(i)} y={90 - 140 * p[d]} width={36} height={140 * p[d]} fill="var(--ch-accent, var(--accent))" />
            <text x={x(i) + 18} y={86 - 140 * p[d]} fontSize="8" textAnchor="middle" fill="var(--text-primary)">{num(p[d], 2)}</text>
            <text x={x(i) + 18} y={102} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{d}</text>
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Clicks in Alice&apos;s basis: <b>{num(right, 2)}</b></span>
        <span>Kept after sifting: <b>half</b></span>
      </p>
    </div>
  )
}
