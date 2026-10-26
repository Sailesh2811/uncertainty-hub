import { useState } from 'react'
import { standardError, shotsFor } from '../../../lib/toolkit/probability.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the error bar on a frequency shrinks as one over root N.
 *
 * Left: the standard error √(p(1 − p)/N) against N on log axes, a straight
 * line of slope −½. Right: the 95% band, p ± 2 standard errors, at the chosen
 * N. Each step to the right multiplies N by 4 and halves the error.
 */

const W = 300
const H = 170
const PAD = 34
const NS = [10, 40, 160, 640, 2560, 10240]
const lx = (n) => PAD + ((190 - PAD) * (Math.log10(n) - 1)) / (Math.log10(10240) - 1)
const ly = (e) => H - PAD - ((H - 2 * PAD) * (Math.log10(e) + 3)) / 2.3
const by = (f) => H - PAD - (H - 2 * PAD) * f
const svgStyle = { maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }

export default function ProbErrorBars() {
  const [p, setP] = useState(0.5)
  const [k, setK] = useState(3)
  const n = NS[k]
  const se = standardError(p, n)
  const curve = Array.from({ length: 41 }, (_, i) => 10 ** (1 + (i * (Math.log10(10240) - 1)) / 40))
    .map((x) => `${lx(x)},${ly(Math.max(standardError(p, x), 1e-3))}`).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>p</span>
          <input type="range" min="0.05" max="0.95" step="0.05" value={p} onChange={(e) => setP(Number(e.target.value))}
            aria-label="Probability p" aria-valuetext={p.toFixed(2)} />
          <b>{p.toFixed(2)}</b>
        </label>
        <div className="fig-dm-row" role="group" aria-label="Shots N">
          {NS.map((x, i) => (
            <button key={x} type="button" className={`fig-dm-chip${i === k ? ' is-on' : ''}`} aria-pressed={i === k} onClick={() => setK(i)}>
              {x.toLocaleString('en-US')}
            </button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img"
        aria-label={`Standard error at p ${p.toFixed(2)} and ${n} shots: ${se.toFixed(4)}. The 95% band is ${(p - 2 * se).toFixed(3)} to ${(p + 2 * se).toFixed(3)}.`}>
        <line x1={PAD} y1={H - PAD} x2={190} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[0.001, 0.01, 0.1].map((e) => (
          <text key={e} x={PAD - 3} y={ly(e) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{e}</text>
        ))}
        {[10, 100, 1000, 10000].map((x) => (
          <text key={x} x={lx(x)} y={H - PAD + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{x.toLocaleString('en-US')}</text>
        ))}
        <text x={(PAD + 190) / 2} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">shots N (log)</text>
        <text x={PAD} y={PAD - 8} fontSize="9" fill="var(--text-secondary)">standard error (log)</text>
        <polyline points={curve} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
        <circle cx={lx(n)} cy={ly(Math.max(se, 1e-3))} r="4" fill="var(--ch-accent)" />

        <line x1={220} y1={by(0)} x2={220} y2={by(1)} stroke="var(--border)" />
        {[0, 0.5, 1].map((t) => (
          <text key={t} x={216} y={by(t) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{t}</text>
        ))}
        <rect x={240} y={by(p)} width="30" height={by(0) - by(p)} fill="var(--ch-accent)" opacity="0.3" />
        <line x1={255} y1={by(Math.min(1, p + 2 * se))} x2={255} y2={by(Math.max(0, p - 2 * se))} stroke="var(--signal)" strokeWidth="2" />
        <line x1={248} y1={by(Math.min(1, p + 2 * se))} x2={262} y2={by(Math.min(1, p + 2 * se))} stroke="var(--signal)" strokeWidth="2" />
        <line x1={248} y1={by(Math.max(0, p - 2 * se))} x2={262} y2={by(Math.max(0, p - 2 * se))} stroke="var(--signal)" strokeWidth="2" />
        <text x={255} y={H - PAD + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">95% band</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Standard error: <b>{se.toFixed(4)}</b></span>
        <span>95% band: <b>{(p - 2 * se).toFixed(3)} to {(p + 2 * se).toFixed(3)}</b></span>
        <span>Shots for ±0.01: <b>{shotsFor(p, 0.01).toLocaleString('en-US')}</b></span>
      </p>
      <SettledReadout text={`p ${p.toFixed(2)}, ${n} shots: standard error ${se.toFixed(4)}.`} />
    </div>
  )
}
