import { useState } from 'react'
import { dimension, productNumbers, stateBytes, bytesText } from '../../../lib/toolkit/tensorProducts.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - how many numbers n qubits need.
 *
 * A general state of n qubits has 2ⁿ amplitudes; n qubits each in their own
 * state need only 2n. The vertical axis counts doublings (log base 2), so
 * 2^n is a straight line and 2n hugs the floor. The readout gives the memory
 * at 16 bytes per complex amplitude (two 8-byte floating point numbers).
 */

const W = 290
const H = 170
const PAD = 34
const NMAX = 50
const sx = (n) => PAD + ((W - PAD - 10) * n) / NMAX
const sy = (l) => H - 26 - ((H - 46) * l) / NMAX

const group = (x) => x.toLocaleString('en-US')
/** 2 to the power k with a superscript exponent, since a caret would show raw. */
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const pow2 = (k) => `2${String(k).split('').map((d) => SUP[d]).join('')}`

export default function TensorDimension() {
  const [n, setN] = useState(30)
  const line = (f) => Array.from({ length: NMAX }, (_, i) => i + 1).map((k) => `${sx(k)},${sy(Math.log2(f(k)))}`).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Qubits n</span>
          <input type="range" min="1" max={NMAX} step="1" value={n} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Number of qubits" aria-valuetext={`${n} qubits`} />
          <b>{n}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 320, display: 'block', margin: '0 auto' }}
        aria-label={`Amplitudes against qubits on a doubling scale. ${n} qubits need ${group(dimension(n))} amplitudes, or ${productNumbers(n)} numbers if each qubit is separate.`}>
        <line x1={PAD} y1={sy(0)} x2={W - 10} y2={sy(0)} stroke="var(--border)" />
        <line x1={PAD} y1={sy(0)} x2={PAD} y2={sy(NMAX)} stroke="var(--border)" />
        {[0, 10, 20, 30, 40, 50].map((k) => (
          <g key={k}>
            <text x={sx(k)} y={H - 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{k}</text>
            <text x={PAD - 4} y={sy(k) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{pow2(k)}</text>
          </g>
        ))}
        <polyline points={line(dimension)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <polyline points={line(productNumbers)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" />
        <line x1={sx(n)} y1={sy(0)} x2={sx(n)} y2={sy(n)} stroke="var(--signal)" strokeWidth="1.5" />
        <circle cx={sx(n)} cy={sy(n)} r="4" fill="var(--ch-accent)" />
        <circle cx={sx(n)} cy={sy(Math.log2(productNumbers(n)))} r="3.5" fill="var(--text-secondary)" />
        <text x={sx(6)} y={sy(44)} fontSize="9" fill="var(--ch-accent-text)">2ⁿ, any state</text>
        <text x={sx(30)} y={sy(9)} fontSize="9" fill="var(--text-secondary)">2n, separate qubits</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Amplitudes 2ⁿ: <b>{group(dimension(n))}</b></span>
        <span>Separate qubits 2n: <b>{productNumbers(n)}</b></span>
        <span>Memory at 16 bytes each: <b>{bytesText(stateBytes(n))}</b></span>
      </p>
      <SettledReadout text={`${n} qubits: ${group(dimension(n))} amplitudes, ${bytesText(stateBytes(n))} of memory.`} />
    </div>
  )
}
