import { useState } from 'react'
import SettledReadout from './SettledReadout'
import { bits, bvStages } from '../../../lib/quantum/queryComplexity.js'

/**
 * Fig. - Bernstein-Vazirani on three qubits, one stage at a time.
 *
 * The input register's eight amplitudes after the first H layer (all
 * 1/√8 ≈ 0.354), after the single query with the target in |−⟩ (the same
 * sizes, with signs (−1)^(s·x)), and after the second H layer (everything on
 * s). Bars above the line are positive amplitudes, below are negative.
 */

const N = 3
const STAGES = [
  { id: 'spread', label: 'After H' },
  { id: 'marked', label: 'After the query' },
  { id: 'final', label: 'After H again' },
]
const W = 300
const H = 170
const PAD = 26
const MID = (H - 20) / 2 + 6
const SCALE = (H - 20) / 2 - 14

export default function QueryBv() {
  const [s, setS] = useState(0b101)
  const [stage, setStage] = useState('marked')
  const amps = bvStages(N, s)[stage]
  const bw = (W - 2 * PAD) / 8
  const flip = (i) => setS((v) => v ^ (1 << (N - 1 - i)))
  const label = bits(s, N)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Hidden string s">
          <span className="fig-dm-note">s =</span>
          {label.split('').map((c, i) => (
            <button key={i} type="button" className={`fig-dm-chip${c === '1' ? ' is-on' : ''}`} aria-pressed={c === '1'}
              aria-label={`Bit ${i + 1} of s`} onClick={() => flip(i)}>{c}</button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="Stage">
          {STAGES.map((st) => (
            <button key={st.id} type="button" className={`fig-dm-chip${stage === st.id ? ' is-on' : ''}`} aria-pressed={stage === st.id} onClick={() => setStage(st.id)}>
              {st.label}
            </button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: '22rem', display: 'block', margin: '0 auto' }}
        aria-label={`Amplitudes of the input register, ${STAGES.find((x) => x.id === stage).label}, for s = ${label}.`}>
        <line x1={PAD} y1={MID} x2={W - PAD} y2={MID} stroke="var(--border-strong)" />
        <text x={PAD - 4} y={MID - SCALE + 4} fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>
        <text x={PAD - 4} y={MID + SCALE + 4} fontSize="9" textAnchor="end" fill="var(--text-muted)">−1</text>
        {amps.map((a, x) => {
          const h = Math.abs(a) * SCALE
          const isS = x === s
          return (
            <g key={x}>
              <rect x={PAD + x * bw + 4} y={a >= 0 ? MID - h : MID} width={bw - 8} height={Math.max(h, 0.5)}
                fill={isS && stage === 'final' ? 'var(--signal)' : 'var(--ch-accent)'} opacity={a < 0 ? 0.6 : 1} />
              <text x={PAD + x * bw + bw / 2} y={H - 4} fontSize="9" textAnchor="middle"
                fill={isS ? 'var(--text-primary)' : 'var(--text-muted)'}>{bits(x, N)}</text>
              {Math.abs(a) > 1e-9 && (
                <text x={PAD + x * bw + bw / 2} y={a >= 0 ? MID - h - 3 : MID + h + 10} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">
                  {a < 0 ? '−' : ''}{Math.abs(a).toFixed(stage === 'final' ? 0 : 3)}
                </text>
              )}
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>s = <b>{label}</b></span>
        <span>{stage === 'final' ? <>Measured: <b>{label}</b> with probability 1</> : stage === 'marked' ? <>Signs are (−1)<sup>s·x</sup></> : 'All amplitudes 1/√8'}</span>
      </p>
      <SettledReadout text={`s ${label}. ${STAGES.find((x) => x.id === stage).label}: amplitudes ${amps.map((a) => a.toFixed(2)).join(', ')}.`} />
    </div>
  )
}
