import { useState } from 'react'
import { kronVec, fmt, LABELS_2 } from '../../../lib/toolkit/tensorProducts.js'
import { AmpBars } from './tensorShared.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the tensor product of two one-qubit vectors, as a multiplication
 * table read row by row.
 *
 * The first qubit is (a, b) = (cos θ1, sin θ1), the second (c, d) =
 * (cos θ2, sin θ2). The 2 × 2 table holds every product of one entry from
 * each; reading it row by row gives (ac, ad, bc, bd), the four amplitudes of
 * |00⟩, |01⟩, |10⟩, |11⟩. The bars below are those four numbers.
 */

const rad = (d) => (d * Math.PI) / 180
const vec = (t) => [Math.cos(rad(t)), Math.sin(rad(t))]

function Slider({ label, value, onChange }) {
  return (
    <label className="fig-dm-slider">
      <span>{label}</span>
      <input type="range" min="0" max="180" step="5" value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={`${value} degrees`} />
      <b>{value}°</b>
    </label>
  )
}

export default function TensorVectors() {
  const [t1, setT1] = useState(45)
  const [t2, setT2] = useState(0)
  const u = vec(t1)
  const v = vec(t2)
  const w = kronVec(u, v)
  const cell = 62
  const x0 = 70
  const y0 = 40

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Slider label="First θ1" value={t1} onChange={setT1} />
        <Slider label="Second θ2" value={t2} onChange={setT2} />
      </div>

      <svg viewBox="0 0 220 175" role="img" style={{ maxWidth: 260, display: 'block', margin: '0 auto' }}
        aria-label={`Multiplication table. First vector (${fmt(u[0])}, ${fmt(u[1])}), second (${fmt(v[0])}, ${fmt(v[1])}).`}>
        <text x={x0 + cell} y="14" fontSize="10" textAnchor="middle" fill="var(--text-muted)">second (c, d)</text>
        <text x="12" y={y0 + cell} fontSize="10" fill="var(--text-muted)" transform={`rotate(-90 12 ${y0 + cell})`} textAnchor="middle">first (a, b)</text>
        {[0, 1].map((j) => (
          <text key={`c${j}`} x={x0 + cell * j + cell / 2} y={y0 - 8} fontSize="10" textAnchor="middle" fill="var(--ch-accent-text)" fontFamily="var(--font-mono)">
            {j ? 'd' : 'c'} = {fmt(v[j], 2)}
          </text>
        ))}
        {[0, 1].map((i) => (
          <text key={`r${i}`} x={x0 - 6} y={y0 + cell * i + cell / 2 + 3} fontSize="10" textAnchor="end" fill="var(--ch-accent-text)" fontFamily="var(--font-mono)">
            {i ? 'b' : 'a'} = {fmt(u[i], 2)}
          </text>
        ))}
        {[0, 1].map((i) => [0, 1].map((j) => {
          const k = 2 * i + j
          return (
            <g key={k}>
              <rect x={x0 + cell * j} y={y0 + cell * i} width={cell - 4} height={cell - 4} rx="3"
                fill="var(--surface-soft)" stroke="var(--border)" />
              <text x={x0 + cell * j + cell / 2 - 2} y={y0 + cell * i + 22} fontSize="10" textAnchor="middle" fill="var(--text-muted)" fontFamily="var(--font-mono)">
                {['ac', 'ad', 'bc', 'bd'][k]} · |{LABELS_2[k]}⟩
              </text>
              <text x={x0 + cell * j + cell / 2 - 2} y={y0 + cell * i + 40} fontSize="12" textAnchor="middle" fill="var(--text-primary)" fontFamily="var(--font-mono)">
                {fmt(w[k])}
              </text>
            </g>
          )
        }))}
      </svg>

      <AmpBars amps={w} labels={LABELS_2} />

      <p className="fig-dm-readout">
        <span>Read row by row: <b>({w.map((z) => fmt(z)).join(', ')})</b></span>
      </p>
      <SettledReadout text={`The product is ${w.map((z, i) => `${LABELS_2[i]} ${fmt(z)}`).join(', ')}.`} />
    </div>
  )
}
