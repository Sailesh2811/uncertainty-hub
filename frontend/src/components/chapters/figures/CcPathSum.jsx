import { useState } from 'react'
import {
  TINY_CIRCUITS, enumeratePaths, pathSum, bitLabel, gateLabel,
} from '../../../lib/quantum/complexityClasses.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a Feynman path sum, drawn.
 *
 * Columns are moments between gates; rows are basis states. Every path from
 * |0...0⟩ is drawn; the ones that end on the chosen output y are solid if
 * their sign is + and dashed if it is −. The amplitude ⟨y|U|0⟩ is
 * (N+ − N−)/2^(h/2), computed by pathSum in lib/quantum/complexityClasses.js.
 */

const W = 300
const H = 170
const PADX = 44
const PADY = 26

const fmt = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

export default function CcPathSum() {
  const [key, setKey] = useState('hh')
  const [y, setY] = useState(0)
  const c = TINY_CIRCUITS[key]
  const dim = 2 ** c.n
  const yy = Math.min(y, dim - 1)
  const paths = enumeratePaths(c.gates, 0)
  const r = pathSum(c.gates, 0, yy)
  const cols = c.gates.length + 1
  const sx = (i) => PADX + ((W - PADX - 30) * i) / (cols - 1)
  const sy = (b) => PADY + ((H - 2 * PADY) * b) / Math.max(1, dim - 1)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Circuit">
          {Object.entries(TINY_CIRCUITS).map(([k, v]) => (
            <button key={k} type="button" className={`fig-dm-chip${key === k ? ' is-on' : ''}`} aria-pressed={key === k}
              onClick={() => { setKey(k); setY(0) }}>{v.label}</button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="Output y">
          {Array.from({ length: dim }, (_, b) => (
            <button key={b} type="button" className={`fig-dm-chip${yy === b ? ' is-on' : ''}`} aria-pressed={yy === b}
              onClick={() => setY(b)}>y = |{bitLabel(b, c.n)}⟩</button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ width: '100%', maxWidth: '22rem', display: 'block', margin: '0 auto' }}
        aria-label={`${paths.length} paths. ${r.plus} end on y with sign plus and ${r.minus} with sign minus, so the amplitude is ${fmt(r.re)}.`}>
        {Array.from({ length: dim }, (_, b) => (
          <text key={b} x={PADX - 8} y={sy(b) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">|{bitLabel(b, c.n)}⟩</text>
        ))}
        {c.gates.map((g, i) => (
          <text key={i} x={(sx(i) + sx(i + 1)) / 2} y={12} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{gateLabel(g)}</text>
        ))}
        {paths.map((pth, i) => {
          const end = pth.states[pth.states.length - 1]
          const hit = end === yy
          const neg = pth.k === 4
          const off = (i - (paths.length - 1) / 2) * 1.6
          return (
            <polyline key={i} fill="none"
              points={pth.states.map((b, j) => `${sx(j)},${sy(b) + off}`).join(' ')}
              stroke={hit ? 'var(--ch-accent)' : 'var(--border)'} strokeWidth={hit ? 2 : 1}
              strokeDasharray={hit && neg ? '4 3' : undefined} />
          )
        })}
        {Array.from({ length: dim }, (_, b) => (
          Array.from({ length: cols }, (_, j) => <circle key={`${b}-${j}`} cx={sx(j)} cy={sy(b)} r="2.5" fill="var(--text-muted)" />)
        ))}
        <text x={W - 6} y={sy(yy) + 3} fontSize="10" textAnchor="end" fill="var(--text-primary)">y</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Paths <b>{r.paths}</b></span>
        <span>Ending on y: + <b>{r.plus}</b>, − <b>{r.minus}</b></span>
        <span>⟨y|U|0⟩ = ({r.plus} − {r.minus}) × (1/√2)<sup>{r.h}</sup> = <b>{fmt(r.re)}</b></span>
      </p>
      <SettledReadout text={`${c.label}, output ${bitLabel(yy, c.n)}: ${r.plus} paths with sign plus, ${r.minus} with sign minus; amplitude ${fmt(r.re)}.`} />
    </div>
  )
}
