import { useState } from 'react'
import { undetected, bitsToCatch } from '../../../lib/quantum/qkdAttacks.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - how many sampled bits it takes to see an attack.
 *
 * The vertical axis is logarithmic: the chance that k revealed sifted bits
 * all agree although Eve intercepted a fraction f, (1 − f/4)^k. Each bit
 * multiplies it by the same factor, so on a log scale it is a straight line
 * falling from 1. The dashed line is a target of one in a billion; the mark
 * is where the line first crosses it.
 */

const W = 300
const H = 170
const PAD = 32
const KMAX = 200
const sx = (k) => PAD + ((W - 2 * PAD) * k) / KMAX
const sy = (p) => PAD - 10 + ((H - 2 * PAD + 10) * -Math.log10(Math.max(p, 1e-13))) / 12

export default function QkdSample() {
  const [f, setF] = useState(1)
  const [k, setK] = useState(72)
  const p = undetected(f, k)
  const need = bitsToCatch(f, 1e-9)
  const pts = []
  for (let i = 0; i <= KMAX; i += 4) pts.push(`${sx(i)},${sy(undetected(f, i))}`)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Eve intercepts f</span>
          <input type="range" min="0.1" max="1" step="0.05" value={f} onChange={(e) => setF(Number(e.target.value))}
            aria-label="Eve intercepts f" aria-valuetext={f.toFixed(2)} />
          <b>{f.toFixed(2)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Sampled bits k</span>
          <input type="range" min="0" max={KMAX} step="1" value={k} onChange={(e) => setK(Number(e.target.value))}
            aria-label="Sampled bits k" aria-valuetext={String(k)} />
          <b>{k}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" style={{ maxWidth: '22rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`Chance an attack on ${f.toFixed(2)} of qubits passes ${k} sampled bits: ${p.toExponential(1)}. One in a billion needs ${need} bits.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD - 10} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[0, 3, 6, 9, 12].map((d) => (
          <text key={d} x={PAD - 4} y={sy(10 ** -d) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{d === 0 ? '1' : `1e−${d}`}</text>
        ))}
        <line x1={PAD} y1={sy(1e-9)} x2={W - PAD} y2={sy(1e-9)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        {[0, 50, 100, 150, 200].map((t) => (
          <text key={t} x={sx(t)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">sampled bits k</text>
        <polyline points={pts.join(' ')} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {need <= KMAX && <line x1={sx(need)} y1={sy(1e-9) - 6} x2={sx(need)} y2={sy(1e-9) + 6} stroke="var(--signal)" strokeWidth="2" />}
        <circle cx={sx(k)} cy={sy(p)} r="4.5" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>(1 − f/4)<sup>k</sup> = <b>{p.toExponential(2)}</b></span>
        <span>Bits for one in a billion: <b>{need}</b></span>
      </p>
      <SettledReadout text={`Eve on ${f.toFixed(2)}, ${k} sampled bits: an attack goes unseen with probability ${p.toExponential(2)}. ${need} bits reach one in a billion.`} />
    </div>
  )
}
