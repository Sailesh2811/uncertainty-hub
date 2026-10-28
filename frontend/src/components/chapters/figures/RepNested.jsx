import { useState } from 'react'
import { nestedRepeater } from '../../../lib/quantum/repeaterMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a nested repeater, level by level.
 *
 * 2ⁿ segments of 25 km with fresh pairs at F = 0.95 and a 1 s memory. Each
 * level swaps two pairs of the level below and then runs m rounds of BBPSSW.
 * Each row of the tree is one level: its span, its fidelity and the raw
 * pairs behind one pair at that level. The last row compares with sending
 * single photons straight down the whole fibre: the mean number of attempts
 * is 1/η, which grows exponentially with distance.
 */

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
// 1.0 × 10¹⁶, with a real superscript: a caret would print as a caret.
const big = (v) => {
  if (v < 1e5) return v.toFixed(v < 100 ? 1 : 0)
  const [m, e] = v.toExponential(1).split('e+')
  return `${m} × 10${[...e].map((c) => SUP[c]).join('')}`
}

export default function RepNested() {
  const [levels, setLevels] = useState(3)
  const [rounds, setRounds] = useState(2)
  const n = nestedRepeater({ f0: 0.95, levels, rounds, protocol: 'bbpssw', memoryMs: 1000, segmentKm: 25 })
  const W = 300
  const rowH = 26

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Levels n</span>
          <input type="range" min="1" max="5" step="1" value={levels} onChange={(e) => setLevels(Number(e.target.value))}
            aria-label="Swap levels n" aria-valuetext={String(levels)} />
          <b>{levels}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Rounds m</span>
          <input type="range" min="0" max="3" step="1" value={rounds} onChange={(e) => setRounds(Number(e.target.value))}
            aria-label="Purification rounds per level m" aria-valuetext={String(rounds)} />
          <b>{rounds}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${(levels + 1) * rowH + 10}`} role="img" style={{ maxWidth: '22rem', display: 'block', marginInline: 'auto' }}
        aria-label={`${n.segments} segments, ${n.totalKm} km: final fidelity ${n.fidelity.toFixed(3)}, ${big(n.rawPairs)} raw pairs per delivered pair.`}>
        {n.trace.map((t) => {
          const span = 2 ** t.level
          const count = n.segments / span
          const y = 6 + t.level * rowH
          const w = (W - 120) / count
          return (
            <g key={t.level}>
              {Array.from({ length: count }, (_, k) => (
                <rect key={k} x={4 + k * w + 1} y={y} width={Math.max(1, w - 2)} height={rowH - 8} rx="2"
                  fill="var(--ch-accent)" opacity={0.2 + 0.8 * Math.max(0, (t.fidelity - 0.25) / 0.75)} />
              ))}
              <text x={W - 112} y={y + 13} fontSize="10" fill="var(--text-secondary)">F {t.fidelity.toFixed(3)}</text>
              <text x={W - 4} y={y + 13} fontSize="10" textAnchor="end" fill="var(--text-muted)">{big(t.pairs)} pairs</text>
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>Distance: <b>{n.totalKm} km</b></span>
        <span>Final F: <b>{n.fidelity.toFixed(3)}</b></span>
        <span>Raw pairs per pair: <b>{big(n.rawPairs)}</b></span>
        <span>Direct fibre, mean attempts: <b>{big(n.directAttempts)}</b></span>
      </p>
      <SettledReadout text={`${n.segments} segments over ${n.totalKm} km with ${rounds} rounds a level: final fidelity ${n.fidelity.toFixed(3)}, ${big(n.rawPairs)} raw pairs per delivered pair, against ${big(n.directAttempts)} attempts over bare fibre.`} />
    </div>
  )
}
