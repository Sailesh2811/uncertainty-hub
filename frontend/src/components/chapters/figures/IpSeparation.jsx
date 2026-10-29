import { useState } from 'react'
import { rmsSeparation, exchangeTerm, KINDS, KIND_NAMES } from '../../../lib/qm/identicalParticles.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'

/**
 * Fig. - the exchange term in ⟨(x1 − x2)²⟩.
 *
 * For a chosen pair of levels, one bar per kind of particle: the
 * root-mean-square separation √⟨(x1 − x2)²⟩ in units of the box width.
 * Bosons sit closer than distinguishable particles and fermions further
 * apart, by the exchange term 2|⟨x⟩ab|², which is zero when a − b is even.
 */

const PAIRS = [[1, 2], [2, 3], [1, 3]]
const W = 260
const H = 130
const PAD = 30
const BW = 50
const sy = (v) => H - 24 - ((H - 40) * v) / 0.5

export default function IpSeparation() {
  const [pair, setPair] = useState(0)
  const [a, b] = PAIRS[pair]
  const vals = KINDS.map((k) => rmsSeparation(a, b, k))
  const ex = exchangeTerm(a, b)
  const gap = (W - 2 * PAD - 3 * BW) / 2

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Levels">
        {PAIRS.map(([p, q], i) => (
          <button key={`${p}${q}`} type="button" className={`fig-dm-chip${pair === i ? ' is-on' : ''}`} aria-pressed={pair === i} onClick={() => setPair(i)}>levels {p} and {q}</button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Root-mean-square separation for levels ${a} and ${b}: ${KINDS.map((k, i) => `${KIND_NAMES[k]} ${vals[i].toFixed(3)}`).join(', ')}.`}>
        <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border-strong)" />
        {[0, 0.25, 0.5].map((t) => (
          <text key={t} x={PAD - 4} y={sy(t) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{t}</text>
        ))}
        {KINDS.map((k, i) => {
          const x = PAD + i * (BW + gap)
          return (
            <g key={k}>
              <rect x={x} y={sy(vals[i])} width={BW} height={sy(0) - sy(vals[i])} fill={k === 'dist' ? 'var(--text-muted)' : 'var(--ch-accent)'} opacity="0.85" />
              <text x={x + BW / 2} y={sy(vals[i]) - 4} fontSize="9" textAnchor="middle" fill="var(--text-primary)">{vals[i].toFixed(3)}</text>
              <text x={x + BW / 2} y={H - 10} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{KIND_NAMES[k]}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Exchange term 2|⟨x⟩ab|²: <b>{ex.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Levels ${a} and ${b}: exchange term ${ex.toFixed(4)}.`} />
    </div>
  )
}
