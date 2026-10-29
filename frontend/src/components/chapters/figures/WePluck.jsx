import { useState } from 'react'
import { pluckShape, pluckCoefficients, modeSum, pluckEnergyShare } from '../../../lib/toolkit/waveEquation.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - building a plucked string out of modes.
 *
 * Top: the triangle the string makes when pulled to height h at x = a
 * (dashed), and the sum of its first N modes (solid). Bottom: the Fourier
 * sine coefficients b1 to b10 in units of h, positive up, negative down.
 * A mode with a node at the pluck point gets a coefficient of exactly 0.
 * Length is measured in units of L here, so a is a fraction of the string.
 */

const L = 1
const W = 300
const H1 = 120
const H2 = 90
const PAD = 22
const sx = (x) => PAD + ((W - 2 * PAD) * x) / L
const sy = (u) => H1 - 18 - 80 * u
const svgStyle = { maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }
const xs = Array.from({ length: 201 }, (_, i) => (i * L) / 200)
const f3 = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

export default function WePluck() {
  const [a, setA] = useState(0.5)
  const [N, setN] = useState(3)
  const tri = pluckShape(a, L)
  const coeffs = pluckCoefficients(N, a, L)
  const bars = pluckCoefficients(10, a, L)
  const pathOf = (fn) => xs.map((x, i) => `${i ? 'L' : 'M'} ${sx(x).toFixed(1)} ${sy(fn(x)).toFixed(1)}`).join(' ')
  const bw = (W - 2 * PAD) / 10
  const by = (b) => H2 / 2 - 44 * b

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>a / L</span>
          <input type="range" min="0.05" max="0.95" step="0.05" value={a} onChange={(e) => setA(Number(e.target.value))}
            aria-label="Pluck position as a fraction of the length" aria-valuetext={a.toFixed(2)} />
          <b>{a.toFixed(2)}</b>
        </label>
        <div className="fig-dm-row" role="group" aria-label="Modes in the sum">
          {[1, 3, 10, 30].map((k) => (
            <button key={k} type="button" className={`fig-dm-chip${k === N ? ' is-on' : ''}`} aria-pressed={k === N} onClick={() => setN(k)}>
              {k} {k === 1 ? 'mode' : 'modes'}
            </button>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H1}`} style={svgStyle} role="img"
        aria-label={`A string plucked at ${a.toFixed(2)} of its length, and the sum of its first ${N} modes.`}>
        <line x1={sx(0)} y1={sy(0)} x2={sx(L)} y2={sy(0)} stroke="var(--border)" />
        <path d={pathOf(tri)} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" />
        <path d={pathOf((x) => modeSum(coeffs, x, 0, 1, L))} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(a)} cy={sy(1)} r="3.5" fill="var(--signal)" />
        <text x={sx(a)} y={sy(1) - 7} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">h</text>
      </svg>
      <svg viewBox={`0 0 ${W} ${H2}`} style={svgStyle} role="img"
        aria-label={`Coefficients b1 to b10: ${bars.map((b) => f3(b)).join(', ')}.`}>
        <line x1={PAD} y1={H2 / 2} x2={W - PAD} y2={H2 / 2} stroke="var(--border-strong)" />
        {bars.map((b, i) => {
          const x = PAD + i * bw + bw * 0.2
          const top = Math.min(by(b), H2 / 2)
          return (
            <g key={i}>
              <rect x={x} y={top} width={bw * 0.6} height={Math.abs(by(b) - H2 / 2)} fill="var(--ch-accent)" opacity={i < N ? 0.85 : 0.3} />
              <text x={x + bw * 0.3} y={H2 - 2} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{i + 1}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>b<sub>1</sub>: <b>{f3(bars[0])}</b></span>
        <span>b<sub>2</sub>: <b>{f3(bars[1])}</b></span>
        <span>b<sub>3</sub>: <b>{f3(bars[2])}</b></span>
        <span>Energy in mode 1: <b>{f3(pluckEnergyShare(1, a, L))}</b></span>
      </p>
      <SettledReadout text={`Pluck at ${a.toFixed(2)}: b1 ${f3(bars[0])}, b2 ${f3(bars[1])}, b3 ${f3(bars[2])}, energy share of mode 1 ${f3(pluckEnergyShare(1, a, L))}.`} />
    </div>
  )
}
