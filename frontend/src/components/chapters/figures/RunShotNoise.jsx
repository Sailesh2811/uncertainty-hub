import { useState } from 'react'
import { standardError, shotsForError } from '../../../lib/quantum/readoutMitigation.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - shot noise.
 *
 * The standard error √(p(1 − p)/N) of an estimated probability against the
 * shot count N on a logarithmic axis, for the chosen p. The dot is the chosen
 * N; the readout gives the error there, at four times the shots, and the shots
 * needed for ±0.01.
 */

const W = 300
const H = 160
const PAD = 34
const N_MIN = 10
const N_MAX = 100000
const SHOTS = [100, 250, 1000, 4000, 10000]
const lx = (N) => PAD + ((Math.log10(N) - 1) / 4) * (W - 2 * PAD)
const sy = (e) => H - PAD - (e / 0.16) * (H - 2 * PAD)

export default function RunShotNoise() {
  const [p, setP] = useState(0.5)
  const [N, setN] = useState(1000)
  const se = standardError(p, N)
  const curve = []
  for (let k = 0; k <= 60; k += 1) {
    const n = N_MIN * 10 ** ((4 * k) / 60)
    curve.push(`${k ? 'L' : 'M'}${lx(n).toFixed(1)},${sy(Math.min(0.16, standardError(p, n))).toFixed(1)}`)
  }
  const need = shotsForError(p, 0.01)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Probability p</span>
          <input type="range" min="0.05" max="0.95" step="0.05" value={p} onChange={(e) => setP(Number(e.target.value))}
            aria-label="Probability p" aria-valuetext={p.toFixed(2)} />
          <b>{p.toFixed(2)}</b>
        </label>
        <div className="fig-dm-row" role="group" aria-label="Shots N">
          {SHOTS.map((n) => (
            <button key={n} type="button" className={`fig-dm-chip${N === n ? ' is-on' : ''}`} aria-pressed={N === n} onClick={() => setN(n)}>
              N = {n.toLocaleString('en-US')}
            </button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ display: 'block', margin: '0 auto', maxWidth: '22rem' }}
        aria-label={`Standard error against shots. At p ${p.toFixed(2)} and N ${N}, the error is ${se.toFixed(4)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD - 10} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[10, 100, 1000, 10000, 100000].map((n) => (
          <text key={n} x={lx(n)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">
            {n >= 1000 ? `${n / 1000}k` : n}
          </text>
        ))}
        {[0, 0.05, 0.1, 0.15].map((e) => (
          <text key={e} x={PAD - 4} y={sy(e) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{e.toFixed(2)}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">shots N (log scale)</text>
        <path d={curve.join(' ')} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={lx(N)} x2={lx(N)} y1={sy(se)} y2={H - PAD} stroke="var(--border-strong)" strokeDasharray="2 3" />
        <circle cx={lx(N)} cy={sy(se)} r="4.5" fill="var(--ch-accent)" />
        {N * 4 <= N_MAX && <circle cx={lx(N * 4)} cy={sy(se / 2)} r="3.5" fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" />}
      </svg>

      <p className="fig-dm-readout">
        <span>error at N = {N.toLocaleString('en-US')}: <b>±{se.toFixed(4)}</b></span>
        <span>at 4N: <b>±{(se / 2).toFixed(4)}</b></span>
        <span>shots for ±0.01: <b>{need.toLocaleString('en-US')}</b></span>
      </p>
      <SettledReadout text={`p ${p.toFixed(2)}, ${N} shots: standard error ${se.toFixed(4)}. Four times the shots halves it to ${(se / 2).toFixed(4)}.`} />
    </div>
  )
}
