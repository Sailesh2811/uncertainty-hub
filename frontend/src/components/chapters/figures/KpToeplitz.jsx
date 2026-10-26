import { useState } from 'react'
import { toeplitzSeed, toeplitzEntry, toeplitzHash } from '../../../lib/quantum/qkdPipeline.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a Toeplitz hash, bit by bit.
 *
 * Eight key bits in, three out. The 3 × 8 matrix is constant along every
 * diagonal, so n + m − 1 = 10 random bits define it. Output bit i is the
 * parity (sum mod 2) of the input bits where row i has a 1. Toggle an input
 * bit and watch which outputs change; draw a new matrix and the same key
 * hashes to a different string.
 */

const N = 8
const M = 3
const C = 22
const LEFT = 8
const TOP = 8

export default function KpToeplitz() {
  const [x, setX] = useState([1, 0, 1, 1, 0, 0, 1, 0])
  const [seed, setSeed] = useState(3)
  const s = toeplitzSeed(N, M, seed)
  const y = toeplitzHash(x, M, s)
  const W = LEFT + N * C + 50
  const H = TOP + (M + 1) * C + 14

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Input key bits">
          {x.map((bit, j) => (
            <button key={j} type="button" aria-pressed={bit === 1} aria-label={`Input bit ${j + 1}`}
              className={`fig-dm-chip${bit ? ' is-on' : ''}`}
              onClick={() => setX((v) => v.map((b, k) => (k === j ? b ^ 1 : b)))}>
              {bit}
            </button>
          ))}
        </div>
        <div className="fig-dm-row">
          <button type="button" className="fig-dm-chip" onClick={() => setSeed((v) => v + 1)}>New random matrix</button>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '22rem', margin: '0 auto', display: 'block' }} role="img"
        aria-label={`A 3 by 8 Toeplitz matrix. The hash of the input is ${y.join('')}.`}>
        {x.map((bit, j) => (
          <text key={`x${j}`} x={LEFT + j * C + C / 2} y={TOP + 12} fontSize="11" textAnchor="middle"
            fill={bit ? 'var(--ch-accent)' : 'var(--text-muted)'} fontWeight="600">{bit}</text>
        ))}
        {Array.from({ length: M }, (_, i) => (
          <g key={i}>
            {Array.from({ length: N }, (_, j) => {
              const t = toeplitzEntry(s, N, i, j)
              const counts = t && x[j]
              return (
                <g key={j}>
                  <rect x={LEFT + j * C + 1} y={TOP + (i + 1) * C + 1} width={C - 2} height={C - 2} rx="2"
                    fill={counts ? 'var(--ch-accent)' : t ? 'var(--surface-muted)' : 'var(--surface-soft)'}
                    stroke="var(--border)" />
                  <text x={LEFT + j * C + C / 2} y={TOP + (i + 1) * C + C / 2 + 4} fontSize="10" textAnchor="middle"
                    fill={counts ? 'var(--on-accent)' : 'var(--text-secondary)'}>{t}</text>
                </g>
              )
            })}
            <text x={LEFT + N * C + 10} y={TOP + (i + 1) * C + C / 2 + 4} fontSize="11" fill="var(--text-secondary)">→</text>
            <text x={LEFT + N * C + 30} y={TOP + (i + 1) * C + C / 2 + 4} fontSize="12" fontWeight="700"
              fill="var(--signal)">{y[i]}</text>
          </g>
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>Input: <b>{x.join('')}</b></span>
        <span>Hash: <b>{y.join('')}</b></span>
        <span>Matrix bits: <b>{N + M - 1}</b></span>
      </p>
      <SettledReadout text={`Input ${x.join('')} hashes to ${y.join('')}.`} />
    </div>
  )
}
