import { useState } from 'react'
import { wotsParams } from '../../../lib/pqc/codeHash.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. - one Winternitz chain, and the trade-off w sets.
 *
 * A chain starts at a secret and is hashed w − 1 times; the end is public.
 * To sign a digit d, reveal the value d steps along. Below, for a 256-bit
 * hash and 32-byte values: chains, signature bytes and key generation hashes
 * for w = 2, 4, 16, 256.
 */

const W = 300
const H = 80
const WS = [2, 4, 16, 256]

export default function ChWinternitz() {
  const [w, setW] = useState(16)
  const [d, setD] = useState(9)
  const p = wotsParams(w)
  const steps = 15
  const sx = (i) => 20 + (i * (W - 40)) / steps

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Winternitz parameter w" options={WS.map((v) => ({ value: v, label: `w = ${v}` }))} value={w} onChange={setW} />
        <label className="fig-dm-slider">
          <span>Digit signed (w = 16 chain)</span>
          <input type="range" min={0} max={15} step={1} value={d} onChange={(e) => setD(Number(e.target.value))} aria-label="Digit signed on the w = 16 chain" />
          <b>{d}</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`A chain of 16 values. Signing digit ${d} reveals the value ${d} hashes along. Anyone can hash forward from it, nobody can step back.`}>
        <line x1={sx(0)} y1={34} x2={sx(steps)} y2={34} stroke="var(--border-strong)" />
        {Array.from({ length: steps + 1 }, (_, i) => (
          <circle key={i} cx={sx(i)} cy={34} r={i === d ? 6 : 4}
            fill={i === d ? 'var(--signal)' : i > d ? 'var(--text-secondary)' : 'var(--surface-soft)'}
            stroke="var(--border-strong)" strokeWidth="0.6" />
        ))}
        <text x={sx(0)} y={18} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">secret</text>
        <text x={sx(steps)} y={18} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">public</text>
        <text x={sx(d)} y={58} fontSize="8" textAnchor="middle" fill="var(--text-primary)">revealed, digit {d}</text>
        <text x={W / 2} y={74} fontSize="8" textAnchor="middle" fill="var(--text-muted)">grey: anyone can compute by hashing on; white: hidden</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Chains at w = {w}: <b>{p.len}</b> ({p.len1} + {p.len2} checksum)</span>
        <span>Signature: <b>{p.sigBytes.toLocaleString('en-US')} bytes</b></span>
        <span>Key generation: <b>{p.keygenHashes.toLocaleString('en-US')} hashes</b></span>
      </p>
    </div>
  )
}
