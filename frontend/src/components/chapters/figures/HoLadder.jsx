import { useState } from 'react'
import { energy, lowerFactor, raiseFactor } from '../../../lib/qm/harmonicOscillator.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the ladder of levels in the parabola.
 *
 * Levels at E_n = (n + ½)ħω, evenly spaced, the lowest half a step above
 * the bottom. Pick a level: a† climbs one rung with factor √(n + 1), a
 * steps down with factor √n, and a on |0⟩ gives zero.
 */

const W = 260
const H = 190
const TOP = 6
const PAD_B = 18
const sy = (e) => H - PAD_B - ((H - PAD_B - 14) * e) / TOP
const sx = (xi) => W / 2 + xi * 32
const LEVELS = [0, 1, 2, 3, 4, 5]
const svgStyle = { maxWidth: '20rem', display: 'block', margin: '0 auto', width: '100%' }

export default function HoLadder() {
  const [n, setN] = useState(2)
  const up = raiseFactor(n)
  const down = lowerFactor(n)
  const fmt = (f) => (Number.isInteger(f * f) && !Number.isInteger(f) ? `√${Math.round(f * f)}` : String(Math.round(f * 1000) / 1000))

  let d = ''
  for (let i = 0; i <= 80; i += 1) {
    const xi = -3.6 + (7.2 * i) / 80
    d += `${i ? 'L' : 'M'}${sx(xi).toFixed(1)} ${sy(Math.min(TOP, (xi * xi) / 2)).toFixed(1)}`
  }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls" role="group" aria-label="Level">
        <span style={{ fontSize: 13 }}>Level n</span>
        {LEVELS.slice(0, 5).map((k) => (
          <button key={k} type="button" className="btn-secondary btn-sm" aria-pressed={n === k} onClick={() => setN(k)}
            style={n === k ? { background: 'var(--accent)', color: 'var(--on-accent)' } : undefined}>{k}</button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img"
        aria-label={`Level ${n} at energy ${energy(n)} in units of h bar omega. Raising gives square root of ${n + 1} times level ${n + 1}.`}>
        <path d={d} fill="none" stroke="var(--border-strong)" strokeWidth="1.5" />
        <line x1={sx(-3.6)} y1={sy(0)} x2={sx(3.6)} y2={sy(0)} stroke="var(--border)" />
        {LEVELS.map((k) => {
          const A = Math.sqrt(2 * energy(k))
          const on = k === n
          return (
            <g key={k}>
              <line x1={sx(-A)} y1={sy(energy(k))} x2={sx(A)} y2={sy(energy(k))}
                stroke={on ? 'var(--ch-accent)' : 'var(--text-muted)'} strokeWidth={on ? 2.5 : 1.2} />
              <text x={sx(-A) - 4} y={sy(energy(k)) + 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">
                {`${k + 0.5}`}
              </text>
              <text x={sx(A) + 4} y={sy(energy(k)) + 3} fontSize="8" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{`|${k}⟩`}</text>
            </g>
          )
        })}
        <text x={6} y={12} fontSize="8" fill="var(--text-muted)">E in units of ħω</text>
        <g>
          <line x1={sx(0.6)} y1={sy(energy(n)) - 3} x2={sx(0.6)} y2={sy(energy(n + 1)) + 4} stroke="var(--signal)" strokeWidth="2" />
          <path d={`M ${sx(0.6)} ${sy(energy(n + 1)) + 1} l -3.5 6 l 7 0 z`} fill="var(--signal)" />
          <text x={sx(0.6) + 5} y={(sy(energy(n)) + sy(energy(n + 1))) / 2 + 3} fontSize="8" fill="var(--signal)">a†</text>
        </g>
        {n > 0 && (
          <g>
            <line x1={sx(-0.6)} y1={sy(energy(n)) + 3} x2={sx(-0.6)} y2={sy(energy(n - 1)) - 4} stroke="var(--text-primary)" strokeWidth="2" />
            <path d={`M ${sx(-0.6)} ${sy(energy(n - 1)) - 1} l -3.5 -6 l 7 0 z`} fill="var(--text-primary)" />
            <text x={sx(-0.6) - 5} y={(sy(energy(n)) + sy(energy(n - 1))) / 2 + 3} fontSize="8" textAnchor="end" fill="var(--text-primary)">a</text>
          </g>
        )}
      </svg>

      <p className="fig-dm-readout">
        <span>E<sub>{n}</sub>: <b>{energy(n)} ħω</b></span>
        <span>a†|{n}⟩ = <b>{fmt(up)} |{n + 1}⟩</b></span>
        <span>a|{n}⟩ = <b>{n === 0 ? '0' : `${fmt(down)} |${n - 1}⟩`}</b></span>
      </p>
      <SettledReadout text={`Level ${n}: energy ${energy(n)}, raising factor ${up.toFixed(3)}, lowering factor ${down.toFixed(3)}.`} />
    </div>
  )
}
