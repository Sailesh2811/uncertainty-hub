import { useState } from 'react'
import { readoutPosterior, READOUT } from '../../../lib/toolkit/probability.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - Bayes' rule as a tree.
 *
 * First split: the qubit is in 1 (prior) or in 0. Second split: the readout
 * says 1 or 0, with the readout's own error rates. Each leaf is the product of
 * the two branches on its path. Given a reading of 1, only the two "read 1"
 * leaves remain, and the chance the qubit was in 1 is the first leaf's share.
 */

const svgStyle = { maxWidth: '24rem', display: 'block', margin: '0 auto', width: '100%' }
const f2 = (x) => x.toFixed(2)
const f3 = (x) => x.toFixed(3)

export default function ProbBayesTree() {
  const [prior, setPrior] = useState(0.5)
  const { hit, falseOne } = READOUT
  const r = readoutPosterior({ prior, hit, falseOne })

  const leaves = [
    { y: 22, label: 'in 1, read 1', branch: hit, val: prior * hit, on: true },
    { y: 62, label: 'in 1, read 0', branch: 1 - hit, val: prior * (1 - hit), on: false },
    { y: 102, label: 'in 0, read 1', branch: falseOne, val: (1 - prior) * falseOne, on: true },
    { y: 142, label: 'in 0, read 0', branch: 1 - falseOne, val: (1 - prior) * (1 - falseOne), on: false },
  ]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Prior p(in 1)</span>
          <input type="range" min="0.01" max="0.99" step="0.01" value={prior} onChange={(e) => setPrior(Number(e.target.value))}
            aria-label="Prior probability the qubit is in 1" aria-valuetext={f2(prior)} />
          <b>{f2(prior)}</b>
        </label>
      </div>

      <svg viewBox="0 0 300 160" style={svgStyle} role="img"
        aria-label={`Prior ${f2(prior)}. Read 1 with probability ${f3(r.read1)}. Given a reading of 1, the qubit was in 1 with probability ${f3(r.posterior)}.`}>
        <circle cx="16" cy="82" r="5" fill="var(--text-primary)" />
        {[{ y: 42, p: prior, t: 'in 1' }, { y: 122, p: 1 - prior, t: 'in 0' }].map((m) => (
          <g key={m.t}>
            <line x1="16" y1="82" x2="96" y2={m.y} stroke="var(--border-strong)" />
            <text x="52" y={(82 + m.y) / 2 + (m.y < 82 ? -4 : 12)} fontSize="9" textAnchor="middle" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{f2(m.p)}</text>
            <circle cx="96" cy={m.y} r="4" fill="var(--ch-accent)" />
            <text x="96" y={m.y + (m.y < 82 ? -8 : 16)} fontSize="9" textAnchor="middle" fill="var(--text-primary)">{m.t}</text>
          </g>
        ))}
        {leaves.map((l, i) => {
          const from = i < 2 ? 42 : 122
          return (
            <g key={l.label}>
              <line x1="96" y1={from} x2="176" y2={l.y} stroke={l.on ? 'var(--signal)' : 'var(--border)'} strokeWidth={l.on ? 2 : 1} />
              <text x="140" y={(from + l.y) / 2 - 3} fontSize="9" textAnchor="middle" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{f2(l.branch)}</text>
              <text x="182" y={l.y + 3} fontSize="9" fill={l.on ? 'var(--text-primary)' : 'var(--text-muted)'}>{l.label}</text>
              <text x="296" y={l.y + 3} fontSize="9" textAnchor="end" fill={l.on ? 'var(--text-primary)' : 'var(--text-muted)'} fontFamily="var(--font-mono)">{f3(l.val)}</text>
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>p(read 1): <b>{f3(r.read1)}</b></span>
        <span>p(in 1 | read 1): <b>{f3(r.posterior)}</b></span>
      </p>
      <SettledReadout text={`Prior ${f2(prior)}: given a reading of 1, the qubit was in 1 with probability ${f3(r.posterior)}.`} />
    </div>
  )
}
