import { useState } from 'react'
import { factorDecision, primeFactors } from '../../../lib/quantum/complexityClasses.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - factoring as a yes or no question, with a certificate either way.
 *
 * "Does N have a factor d with 1 < d ≤ k?" A yes is certified by such a d; a
 * no by the full prime factorisation, every prime above k. Both checks are
 * fast, which puts the problem in NP and in coNP (factorDecision in
 * lib/quantum/complexityClasses.js).
 */

const NS = [91, 221, 3233]
const W = 300
const H = 90
const PAD = 20
const KMAX = 80

export default function CcFactoring() {
  const [N, setN] = useState(91)
  const [k, setK] = useState(10)
  const d = factorDecision(N, k)
  const fs = primeFactors(N)
  const sx = (v) => PAD + ((W - 2 * PAD) * (v - 2)) / (KMAX - 2)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Number N">
          {NS.map((v) => (
            <button key={v} type="button" className={`fig-dm-chip${N === v ? ' is-on' : ''}`} aria-pressed={N === v} onClick={() => setN(v)}>N = {v}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>Bound k</span>
          <input type="range" min="2" max={KMAX} step="1" value={k} onChange={(e) => setK(Number(e.target.value))}
            aria-label="Bound k" aria-valuetext={String(k)} />
          <b>{k}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ width: '100%', maxWidth: '22rem', display: 'block', margin: '0 auto' }}
        aria-label={`Prime factors of ${N}: ${fs.join(' and ')}. Bound k is ${k}. The answer is ${d.answer}.`}>
        <line x1={PAD} y1={50} x2={W - PAD} y2={50} stroke="var(--border-strong)" />
        <rect x={PAD} y={42} width={Math.max(0, sx(k) - PAD)} height={16} fill="var(--surface-muted)" />
        {[2, 20, 40, 60, 80].map((t) => (
          <text key={t} x={sx(t)} y={74} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        <line x1={sx(k)} y1={30} x2={sx(k)} y2={62} stroke="var(--text-primary)" strokeWidth="1.5" />
        <text x={sx(k)} y={24} fontSize="9" textAnchor="middle" fill="var(--text-primary)">k</text>
        {fs.map((f) => (
          <g key={f}>
            <circle cx={sx(Math.min(f, KMAX))} cy={50} r="5" fill={f <= k ? 'var(--ch-accent)' : 'var(--surface-soft)'} stroke="var(--ch-accent)" strokeWidth="1.5" />
            <text x={sx(Math.min(f, KMAX))} y={38} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{f}</text>
          </g>
        ))}
        <text x={W / 2} y={H - 2} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">prime factors of N on the number line</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Factor at most {k}? <b>{d.answer}</b></span>
        <span>Certificate <b>{d.certificate.join(', ')}</b></span>
        <span>Check: {d.check}</span>
      </p>
      <SettledReadout text={`N ${N}, k ${k}: the answer is ${d.answer}. Check: ${d.check}.`} />
    </div>
  )
}
