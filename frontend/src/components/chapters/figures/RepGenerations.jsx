import { useState } from 'react'
import SettledReadout from './SettledReadout'

/**
 * Fig. - three generations of repeater (Muralidharan, Li, Kim, Lütkenhaus,
 * Lukin and Jiang 2016), qualitatively.
 *
 * Pick a generation. The diagram draws five nodes on a line and the
 * classical signals one step of the protocol needs: arrows back and forth
 * across the span being purified for the first generation, back and forth
 * only between neighbours for the second, forward only for the third. The
 * list says how each handles loss and operation errors and what it asks of
 * the hardware. No rates are drawn, because they depend on hardware numbers
 * this chapter does not assume.
 */

const GENS = [
  {
    id: 1,
    label: 'First',
    loss: 'Heralded generation',
    errors: 'Heralded purification',
    signals: 'Two-way, across the span being purified',
    needs: 'Long memory coherence; a few qubits per node',
    arrows: [[0, 4, true]],
  },
  {
    id: 2,
    label: 'Second',
    loss: 'Heralded generation',
    errors: 'Error correction on encoded pairs',
    signals: 'Two-way between neighbours only',
    needs: 'Many qubits per node; gates good enough for the code',
    arrows: [[0, 1, true], [1, 2, true], [2, 3, true], [3, 4, true]],
  },
  {
    id: 3,
    label: 'Third',
    loss: 'Error correction',
    errors: 'Error correction',
    signals: 'One-way, forward only',
    needs: 'Nodes close together; very good gates; many qubits per node',
    arrows: [[0, 1, false], [1, 2, false], [2, 3, false], [3, 4, false]],
  },
]

const X = [30, 95, 160, 225, 290]
const Y = 70

export default function RepGenerations() {
  const [id, setId] = useState(1)
  const g = GENS.find((x) => x.id === id)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Repeater generation">
        {GENS.map((x) => (
          <button key={x.id} type="button" aria-pressed={id === x.id} className={`fig-dm-chip${id === x.id ? ' is-on' : ''}`} onClick={() => setId(x.id)}>
            {x.label}
          </button>
        ))}
      </div>

      <svg viewBox="0 0 320 110" role="img" style={{ maxWidth: '22rem', display: 'block', marginInline: 'auto' }}
        aria-label={`${g.label} generation: classical signals are ${g.signals.toLowerCase()}.`}>
        <defs>
          <marker id="rep-gen-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L8,4 L0,8 z" fill="var(--signal)" />
          </marker>
        </defs>
        <line x1={X[0]} y1={Y} x2={X[4]} y2={Y} stroke="var(--border-strong)" />
        {g.arrows.map(([a, b, both], k) => {
          const lift = a === 0 && b === 4 ? 50 : 22
          return (
            <path key={k} d={`M${X[a] + 8},${Y - 10} Q${(X[a] + X[b]) / 2},${Y - lift} ${X[b] - 8},${Y - 10}`}
              fill="none" stroke="var(--signal)" strokeWidth="1.4"
              markerEnd="url(#rep-gen-arrow)" markerStart={both ? 'url(#rep-gen-arrow)' : undefined} />
          )
        })}
        {X.map((x, i) => (
          <g key={x}>
            <circle cx={x} cy={Y} r="8" fill="var(--surface-soft)" stroke="var(--ch-accent)" strokeWidth="1.5" />
            <text x={x} y={Y + 24} fontSize="9" textAnchor="middle" fill="var(--text-muted)">node {i + 1}</text>
          </g>
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>Loss: <b>{g.loss}</b></span>
        <span>Operation errors: <b>{g.errors}</b></span>
        <span>Signals: <b>{g.signals}</b></span>
        <span>Needs: <b>{g.needs}</b></span>
      </p>
      <SettledReadout text={`${g.label} generation. Loss: ${g.loss}. Operation errors: ${g.errors}. Signals: ${g.signals}. Needs: ${g.needs}.`} />
    </div>
  )
}
