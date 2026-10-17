import { useState } from 'react'
import { applyChannel, length, NAMED_STATES } from './noise.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the Bloch length under depolarizing and amplitude damping.
 *
 * Two curves, both from the closed forms in noise.js. Depolarizing is a
 * straight line: length falls from 1 to 0 as p goes from 0 to 1, and it does
 * so independent of the starting state. Amplitude damping is not: the length
 * curve depends on where the state started, because the destination is |0>
 * and moving toward a point is not the same thing as shrinking to a centre.
 *
 * Two states are drawn together so the reader can see that. |+> and |1> land
 * in different places under damping, and on the same place under
 * depolarizing.
 */

const W = 260
const H = 150
const PAD = 30
const N = 100
const STATES = ['|+>', '|1>']

function curve(channel, state) {
  const r0 = NAMED_STATES[state]
  const pts = []
  for (let i = 0; i <= N; i += 1) {
    const p = i / N
    pts.push({ p, l: length(applyChannel(channel, p, r0)) })
  }
  return pts
}

function path(pts) {
  return pts
    .map((pt, i) => {
      const x = PAD + pt.p * (W - 2 * PAD)
      const y = H - PAD - pt.l * (H - 2 * PAD)
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`
    })
    .join(' ')
}

export default function DepolShrink() {
  const [p, setP] = useState(0.35)

  const rows = [
    { channel: 'depolarizing', state: '|+>', colour: 'var(--ch-accent)', label: 'Depolarizing on any state' },
    { channel: 'amp_damping', state: '|+>', colour: 'var(--danger)', label: 'Damping on |+⟩' },
    { channel: 'amp_damping', state: '|1>', colour: 'var(--signal)', label: 'Damping on |1⟩' },
  ]

  return (
    <div className="fig-nm-panel">
      <label className="fig-nm-slider">
        <span>Error probability p</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={p}
          onChange={(e) => setP(Number(e.target.value))}
          aria-label="Error probability"
          aria-valuetext={`p ${p.toFixed(2)}`}
        />
        <b>{p.toFixed(2)}</b>
      </label>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Bloch length against p">
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        <text x={PAD - 6} y={PAD + 4} textAnchor="end" fontSize="9" fill="var(--text-muted)">1</text>
        <text x={PAD - 6} y={H - PAD + 4} textAnchor="end" fontSize="9" fill="var(--text-muted)">0</text>
        <text x={PAD} y={H - PAD + 14} fontSize="9" fill="var(--text-muted)">p=0</text>
        <text x={W - PAD} y={H - PAD + 14} textAnchor="end" fontSize="9" fill="var(--text-muted)">p=1</text>

        {rows.map((row) => (
          <path
            key={`${row.channel}-${row.state}`}
            d={path(curve(row.channel, row.state))}
            fill="none"
            stroke={row.colour}
            strokeWidth="2"
          />
        ))}

        <line
          x1={PAD + p * (W - 2 * PAD)}
          y1={PAD}
          x2={PAD + p * (W - 2 * PAD)}
          y2={H - PAD}
          stroke="var(--text-muted)"
          strokeDasharray="2 3"
        />
      </svg>

      <div className="fig-nm-legend">
        {rows.map((row) => {
          const r0 = NAMED_STATES[row.state]
          const l = length(applyChannel(row.channel, p, r0))
          return (
            <div key={`${row.channel}-${row.state}`} className="fig-nm-legend-row">
              <span
                className="fig-nm-swatch"
                style={{ background: row.colour }}
                aria-hidden="true"
              />
              <span>{row.label}</span>
              <b>length {l.toFixed(2)}</b>
            </div>
          )
        })}
      </div>
      <SettledReadout
        text={rows
          .map((row) => `${row.label.replace('⟩', '')}: length ${length(applyChannel(row.channel, p, NAMED_STATES[row.state])).toFixed(2)}`)
          .join('. ')}
      />

      <p className="fig-nm-note">
        Depolarizing shrinks the state toward the centre and its curve is the
        same for every starting state. Damping moves toward |0⟩ instead. Look
        at damping on the two states: they cross rather than agree, because
        moving toward a point is not the same as shrinking to a centre.
      </p>
    </div>
  )
}
