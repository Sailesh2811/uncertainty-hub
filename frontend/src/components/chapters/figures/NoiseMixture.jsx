import { useState } from 'react'
import { NAMED_STATES, length, mixture, purity } from './noise.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a mixture is a weighted average of Bloch vectors.
 *
 * Two pure states sit on the circle. Preparing the first with probability w
 * and the second otherwise, then forgetting which one was made, is the dot at
 * their weighted average. The dot lies on the chord between them, so it is
 * inside the circle for every w strictly between 0 and 1. That is the picture
 * of "a shorter Bloch vector means less information" the chapter uses.
 */

const PAIRS = [
  { id: '01', a: '|0>', b: '|1>', label: '|0⟩ and |1⟩' },
  { id: '0+', a: '|0>', b: '|+>', label: '|0⟩ and |+⟩' },
  { id: '+-', a: '|+>', b: '|->', label: '|+⟩ and |−⟩' },
]

const C = 120
const S = 90
const proj = (r) => ({ x: C + S * r.x, y: C - S * r.z })
const ket = (s) => s.replace('>', '⟩').replace('-', '−')

export default function NoiseMixture() {
  const [pairId, setPairId] = useState('0+')
  const [w, setW] = useState(0.5)
  const pair = PAIRS.find((p) => p.id === pairId)
  const a = NAMED_STATES[pair.a]
  const b = NAMED_STATES[pair.b]
  const m = mixture(a, b, w)
  const pa = proj(a)
  const pb = proj(b)
  const pm = proj(m)
  const l = length(m)

  return (
    <div className="fig-nm-panel">
      <div className="fig-nm-controls">
        <div className="fig-nm-row" role="group" aria-label="Pair of states">
          {PAIRS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === pairId}
              className={`fig-nm-chip${p.id === pairId ? ' is-on' : ''}`}
              onClick={() => setPairId(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <label className="fig-nm-slider">
          <span>Probability w of {ket(pair.a)}</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={w}
            onChange={(e) => setW(Number(e.target.value))}
            aria-label="Probability of the first state"
            aria-valuetext={`w ${w.toFixed(2)}`}
          />
          <b>{w.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox="0 0 240 240" role="img" aria-label="Two pure states and their weighted average inside the Bloch circle">
        <circle cx={C} cy={C} r={S} fill="none" stroke="var(--border)" />
        <line x1={C - S} y1={C} x2={C + S} y2={C} stroke="var(--border)" />
        <line x1={C} y1={C - S} x2={C} y2={C + S} stroke="var(--border)" />
        <text x={C} y="24" textAnchor="middle" fontSize="10" fill="var(--text-muted)">|0⟩</text>
        <text x={C} y="222" textAnchor="middle" fontSize="10" fill="var(--text-muted)">|1⟩</text>
        <text x="216" y="124" fontSize="10" fill="var(--text-muted)">|+⟩</text>
        <text x="6" y="124" fontSize="10" fill="var(--text-muted)">|−⟩</text>
        <line x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke="var(--text-muted)" strokeDasharray="3 3" />
        <circle cx={pa.x} cy={pa.y} r="4" fill="var(--text-secondary)" />
        <circle cx={pb.x} cy={pb.y} r="4" fill="var(--text-secondary)" />
        <line x1={C} y1={C} x2={pm.x} y2={pm.y} stroke="var(--ch-accent)" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx={pm.x} cy={pm.y} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-nm-readout">
        <span>Vector: <b>({m.x.toFixed(2)}, {m.y.toFixed(2)}, {m.z.toFixed(2)})</b></span>
        <span>Length: <b>{l.toFixed(2)}</b></span>
        <span>Purity: <b>{purity(m).toFixed(2)}</b></span>
      </p>
      <SettledReadout
        text={`w ${w.toFixed(2)}: mixture vector length ${l.toFixed(2)}, purity ${purity(m).toFixed(2)}.`}
      />
    </div>
  )
}
