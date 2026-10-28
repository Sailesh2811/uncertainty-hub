import { useState } from 'react'
import { diffieHellman, modPow } from '../../../lib/crypto/lwe.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - Diffie-Hellman over p = 23 with g = 5.
 *
 * The 22 cells are 5^k mod 23 for k = 0..21: every non-zero residue once,
 * then the row repeats, because 5 has period 22. Alice's and Bob's secrets
 * pick a cell each; the public numbers are the values in those cells. Finding
 * k from a value is the discrete logarithm, easy to read off here and
 * believed hard for a 2048-bit p.
 */

const P = 23
const G = 5
const CELLS = Array.from({ length: 22 }, (_, k) => modPow(G, k, P))
const CW = 24
const CH = 30
const W = 11 * CW + 20
const H = 2 * CH + 40

export default function PqcDiffieHellman() {
  const [a, setA] = useState(6)
  const [b, setB] = useState(15)
  const r = diffieHellman({ p: P, g: G, a, b })

  const cell = (k) => {
    const x = 10 + (k % 11) * CW
    const y = 18 + Math.floor(k / 11) * (CH + 4)
    const isA = k === a
    const isB = k === b
    return (
      <g key={k}>
        <rect x={x} y={y} width={CW - 2} height={CH} rx="3"
          fill={isA || isB ? 'var(--ch-accent)' : 'var(--surface-soft)'} stroke="var(--border)" />
        <text x={x + (CW - 2) / 2} y={y + 12} fontSize="7" textAnchor="middle"
          fill={isA || isB ? 'var(--on-accent)' : 'var(--text-muted)'}>k={k}</text>
        <text x={x + (CW - 2) / 2} y={y + 25} fontSize="10" textAnchor="middle"
          fill={isA || isB ? 'var(--on-accent)' : 'var(--text-primary)'}>{CELLS[k]}</text>
      </g>
    )
  }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Alice&apos;s a</span>
          <input type="range" min="1" max="21" step="1" value={a} onChange={(e) => setA(Number(e.target.value))}
            aria-label="Alice's secret a" aria-valuetext={String(a)} />
          <b>{a}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Bob&apos;s b</span>
          <input type="range" min="1" max="21" step="1" value={b} onChange={(e) => setB(Number(e.target.value))}
            aria-label="Bob's secret b" aria-valuetext={String(b)} />
          <b>{b}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '26rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`The powers of 5 mod 23. Alice's cell k = ${a} holds A = ${r.A}; Bob's cell k = ${b} holds B = ${r.B}.`}>
        <text x="10" y="11" fontSize="9" fill="var(--text-secondary)">5<tspan dy="-3" fontSize="6.5">k</tspan><tspan dy="3"> mod 23, for k = 0 to 21. The row then repeats.</tspan></text>
        {CELLS.map((_, k) => cell(k))}
      </svg>

      <p className="fig-dm-readout">
        <span>A = 5<sup>{a}</sup> mod 23 = <b>{r.A}</b></span>
        <span>B = 5<sup>{b}</sup> mod 23 = <b>{r.B}</b></span>
        <span>Alice: B<sup>a</sup> = <b>{r.sharedAlice}</b></span>
        <span>Bob: A<sup>b</sup> = <b>{r.sharedBob}</b></span>
      </p>
      <SettledReadout text={`a ${a}, b ${b}: A is ${r.A}, B is ${r.B}, and both compute the shared secret ${r.sharedAlice}.`} />
    </div>
  )
}
