import { useState } from 'react'
import { groverLog2, classicalLog2, groverYears } from '../../../lib/crypto/lwe.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - Grover against a symmetric key, with the parallel penalty.
 *
 * Three bars on a log2 scale: classical search (half the keys on average,
 * 2^(k−1)), one Grover machine ((π/4) 2^(k/2)), and the serial run of each of
 * M machines sharing the work ((π/4) √(2^k / M)). Dragging M shows the third
 * bar shorten by only half as many powers of two as M grows. The years
 * assume, generously, one microsecond per Grover iteration.
 */

const KEYS = [128, 192, 256]
const W = 300
const H = 128
const L = 92
const R = 14
const MAX = 260
const sx = (v) => L + (W - L - R) * (v / MAX)

// Plain text for the screen-reader sentence; JSX with a superscript for the readout.
const yearsText = (y) => (y >= 1e6 ? y.toExponential(1).replace('e+', ' times 10 to the ') : Math.round(y).toLocaleString('en-GB'))
function Years({ y }) {
  if (y < 1e6) return Math.round(y).toLocaleString('en-GB')
  const [mant, exp] = y.toExponential(1).split('e+')
  return <>{mant} × 10<sup>{exp}</sup></>
}

export default function PqcGrover() {
  const [k, setK] = useState(128)
  const [logM, setLogM] = useState(0)
  const M = 2 ** logM
  const bars = [
    { label: 'Classical', v: classicalLog2(k) },
    { label: 'Grover, 1 machine', v: groverLog2(k) },
    { label: 'Grover, each machine', v: groverLog2(k, M) },
  ]
  const y = groverYears(k, M, 1e-6)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Key length">
          {KEYS.map((n) => (
            <button key={n} type="button" className={`fig-dm-chip${n === k ? ' is-on' : ''}`} aria-pressed={n === k} onClick={() => setK(n)}>
              AES-{n}
            </button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>m, for 2<sup>m</sup> machines</span>
          <input type="range" min="0" max="40" step="1" value={logM} onChange={(e) => setLogM(Number(e.target.value))}
            aria-label="log2 of the number of machines" aria-valuetext={`2 to the ${logM}`} />
          <b>{logM}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '24rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`AES-${k}: classical search 2 to the ${classicalLog2(k)}, Grover 2 to the ${groverLog2(k).toFixed(1)} iterations, each of 2 to the ${logM} machines 2 to the ${groverLog2(k, M).toFixed(1)}.`}>
        {bars.map((b, i) => (
          <g key={b.label}>
            <text x={L - 6} y={22 + i * 28} fontSize="8.5" textAnchor="end" fill="var(--text-secondary)">{b.label}</text>
            <rect x={L} y={12 + i * 28} width={sx(b.v) - L} height="14" fill={i === 0 ? 'var(--border-strong)' : 'var(--ch-accent)'} opacity={i === 1 ? 0.55 : 1} />
            <text x={sx(b.v) + 3} y={22 + i * 28} fontSize="8.5" fill="var(--text-primary)">2<tspan dy="-3" fontSize="6.5">{b.v.toFixed(1)}</tspan></text>
          </g>
        ))}
        <line x1={L} y1="96" x2={W - R} y2="96" stroke="var(--border)" />
        {[0, 64, 128, 192, 256].map((t) => (
          <text key={t} x={sx(t)} y="108" fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={(L + W - R) / 2} y="122" fontSize="9" textAnchor="middle" fill="var(--text-secondary)">log<tspan dy="2" fontSize="6.5">2</tspan><tspan dy="-2"> of the steps</tspan></text>
      </svg>

      <p className="fig-dm-readout">
        <span>Each machine, at 1 µs an iteration: <b><Years y={y} /> years</b></span>
      </p>
      <SettledReadout text={`AES-${k} with 2 to the ${logM} machines: each runs 2 to the ${groverLog2(k, M).toFixed(1)} iterations, ${yearsText(y)} years at one microsecond each.`} />
    </div>
  )
}
