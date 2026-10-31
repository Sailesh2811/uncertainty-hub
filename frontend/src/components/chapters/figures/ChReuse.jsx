import { useState } from 'react'
import { constrainedAfter } from '../../../lib/pqc/codeHash.js'
import { svgStyle } from './deShared.js'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - what reusing a Lamport key costs.
 *
 * For a 256-bit digest, the expected number of positions still pinned (only
 * one secret known) after s signatures, b · 2^(1 − s). A forger must match
 * those bits, so log₂ of the forger's work is that number.
 */

const W = 300
const H = 150
const B = 256
const S_MAX = 8

export default function ChReuse() {
  const [s, setS] = useState(2)
  const left = 30
  const bw = (W - left - 10) / S_MAX
  const sy = (v) => H - 22 - ((H - 40) * v) / B
  const c = constrainedAfter(B, s)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Signatures with one key" value={s} min={1} max={S_MAX} step={1} onChange={setS} aria="Signatures made with one key" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`After ${s} signatures, about ${c} digest positions stay pinned, so a forgery takes about 2 to the ${c} tries.`}>
        <line x1={left} y1={H - 22} x2={W - 10} y2={H - 22} stroke="var(--border-strong)" />
        {[0, 128, 256].map((v) => (
          <text key={v} x={left - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{v}</text>
        ))}
        {Array.from({ length: S_MAX }, (_, i) => i + 1).map((k) => {
          const v = constrainedAfter(B, k)
          const x = left + (k - 1) * bw + 4
          return (
            <g key={k}>
              <rect x={x} y={sy(v)} width={bw - 8} height={H - 22 - sy(v)} fill={k === s ? 'var(--ch-accent)' : 'var(--text-secondary)'} opacity={k === s ? 0.9 : 0.35} />
              <text x={x + (bw - 8) / 2} y={H - 10} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{k}</text>
            </g>
          )
        })}
        <text x={W - 10} y={14} fontSize="8" textAnchor="end" fill="var(--text-secondary)">pinned positions, of 256</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Pinned positions: <b>{c}</b></span>
        <span>Forger's work: about <b>2<sup>{c}</sup></b> tries</span>
      </p>
      <SettledReadout text={`After ${s} signatures, about 2 to the ${c} tries forge one.`} />
    </div>
  )
}
