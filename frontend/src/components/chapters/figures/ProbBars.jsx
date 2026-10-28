import { useState } from 'react'
import { LABELS2, PRESETS, normalise, sum } from '../../../lib/toolkit/probability.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a distribution over two bits as a bar chart.
 *
 * Four weights, one per outcome 00, 01, 10, 11. The bars show the weights
 * divided by their total, so whatever the sliders say, every bar is between
 * 0 and 1 and the four bars add to 1. The presets are the three the lab uses.
 */

const W = 280
const H = 160
const PAD = 28
const BW = 40
const sy = (p) => H - PAD - (H - 2 * PAD) * p
const svgStyle = { maxWidth: '20rem', display: 'block', margin: '0 auto', width: '100%' }

export default function ProbBars() {
  const [w, setW] = useState(PRESETS.bell.p)
  const p = normalise(w)
  const total = sum(p)
  const gap = (W - 2 * PAD - 4 * BW) / 3

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Preset distribution">
          {Object.entries(PRESETS).map(([k, v]) => (
            <button key={k} type="button" className={`fig-dm-chip${sum(v.p.map((x, i) => Math.abs(x - p[i]))) < 1e-9 ? ' is-on' : ''}`}
              aria-pressed={sum(v.p.map((x, i) => Math.abs(x - p[i]))) < 1e-9} onClick={() => setW(v.p)}>
              {v.label}
            </button>
          ))}
        </div>
        {LABELS2.map((l, i) => (
          <label key={l} className="fig-dm-slider">
            <span>Weight {l}</span>
            <input type="range" min="0" max="1" step="0.01" value={w[i]}
              onChange={(e) => setW(w.map((x, j) => (j === i ? Number(e.target.value) : x)))}
              aria-label={`Weight of ${l}`} aria-valuetext={w[i].toFixed(2)} />
            <b>{w[i].toFixed(2)}</b>
          </label>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img"
        aria-label={`Bar chart. ${LABELS2.map((l, i) => `p(${l}) = ${p[i].toFixed(2)}`).join(', ')}. They add to ${total.toFixed(2)}.`}>
        <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border-strong)" />
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={PAD} y1={sy(t)} x2={W - PAD} y2={sy(t)} stroke="var(--border)" strokeDasharray={t ? '2 3' : undefined} />
            <text x={PAD - 4} y={sy(t) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{t}</text>
          </g>
        ))}
        {p.map((x, i) => {
          const x0 = PAD + i * (BW + gap)
          return (
            <g key={LABELS2[i]}>
              <rect x={x0} y={sy(x)} width={BW} height={sy(0) - sy(x)} fill="var(--ch-accent)" opacity="0.85" />
              <text x={x0 + BW / 2} y={sy(x) - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{x.toFixed(2)}</text>
              <text x={x0 + BW / 2} y={H - PAD + 13} fontSize="10" textAnchor="middle" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{LABELS2[i]}</text>
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>Total weight: <b>{sum(w).toFixed(2)}</b></span>
        <span>Sum of probabilities: <b>{total.toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`${LABELS2.map((l, i) => `p(${l}) ${p[i].toFixed(2)}`).join(', ')}. Sum 1.`} />
    </div>
  )
}
