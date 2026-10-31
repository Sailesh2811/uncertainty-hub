import { useState } from 'react'
import { timingAttack, ALPHABET, SECRET, NOISE } from '../../../lib/pqc/standards.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. - one step of the timing attack: the mean time of each of the 16
 * guesses for the first character of the toy secret, averaged over the
 * chosen number of samples (seed 1, noise 3 time units). In the leaky
 * comparison the right character takes one unit longer; in the
 * constant-time comparison every guess takes the same time.
 */

const W = 300
const H = 160
const L = 30
const R = 8
const TOP = 12
const BOT = 26

export default function NsTiming() {
  const [mode, setMode] = useState('leaky')
  const [samples, setSamples] = useState(100)
  const run = timingAttack({ mode, samples, seed: 1 })
  const means = run.steps[0].means
  const lo = 17
  const hi = 31
  const sy = (t) => H - BOT - ((H - TOP - BOT) * (Math.min(hi, Math.max(lo, t)) - lo)) / (hi - lo)
  const bw = (W - L - R) / ALPHABET.length
  const chosen = run.steps[0].chosen
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Comparison" value={mode} onChange={setMode}
          options={[{ value: 'leaky', label: 'Stops at first mismatch' }, { value: 'constant', label: 'Constant time' }]} />
        <Chips label="Samples per guess" value={samples} onChange={setSamples}
          options={[1, 10, 100].map((v) => ({ value: v, label: `${v} samples` }))} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Mean time for each first-character guess. The attacker picks ${chosen}; the secret starts with ${SECRET[0]}.`}>
        <line x1={L} y1={H - BOT} x2={W - R} y2={H - BOT} stroke="var(--border-strong)" />
        {[18, 22, 26, 30].map((t) => (
          <g key={t}>
            <line x1={L} y1={sy(t)} x2={W - R} y2={sy(t)} stroke="var(--border)" />
            <text x={L - 4} y={sy(t) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{t}</text>
          </g>
        ))}
        {[...ALPHABET].map((c, i) => {
          const x = L + i * bw
          const right = c === SECRET[0]
          return (
            <g key={c}>
              <rect x={x + 2} y={sy(means[i])} width={bw - 4} height={H - BOT - sy(means[i])}
                fill={right ? 'var(--ch-accent)' : 'var(--text-secondary)'} opacity={c === chosen ? 1 : 0.55} />
              <text x={x + bw / 2} y={H - BOT + 11} fontSize="8" textAnchor="middle" fontFamily="var(--font-mono)"
                fill={c === chosen ? 'var(--text-primary)' : 'var(--text-muted)'}>{c}</text>
            </g>
          )
        })}
        <text x={L} y={9} fontSize="8" fill="var(--text-secondary)">mean time (units)</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Picked: <b>{chosen}</b></span>
        <span>Secret starts: <b>{SECRET[0]}</b></span>
        <span>Noise per timing: <b>±{NOISE}</b> units</span>
      </p>
    </div>
  )
}
