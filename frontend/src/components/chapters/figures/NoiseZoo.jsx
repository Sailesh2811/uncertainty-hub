import { useState } from 'react'
import {
  CHANNELS, CHANNEL_SHORT, NAMED_STATES,
  applyChannel, length, nameOf,
} from './noise.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the four channels, drawn on the Bloch sphere.
 *
 * Pick a state, pick a channel, drag the error probability. The blue arrow is
 * the input Bloch vector, the coloured arrow is the vector after the channel.
 * The three shrink toward the centre; amplitude damping does not, and the
 * readout says so.
 *
 * The figure runs the closed form Bloch maps in noise.js, which the test
 * pins against the diagonal of each channel's quantum-map matrix. So a reader
 * dragging the slider and a reader deriving it by hand see the same numbers.
 */

const STATES = ['|0>', '|1>', '|+>', '|->', '|+i>']

const CH_COLOR = {
  bit_flip: 'var(--ch-accent)',
  phase_flip: 'var(--signal)',
  depolarizing: 'var(--text-secondary)',
  amp_damping: 'var(--danger)',
}

function project(r) {
  const S = 90
  return { cx: 120 + S * r.x, cy: 120 - S * r.z }
}

export default function NoiseZoo() {
  const [state, setState] = useState('|+>')
  const [channel, setChannel] = useState('phase_flip')
  const [p, setP] = useState(0.35)

  const r0 = NAMED_STATES[state]
  const r1 = applyChannel(channel, p, r0)
  const l1 = length(r1)
  const named = nameOf(r1)
  const before = project(r0)
  const after = project(r1)
  const colour = CH_COLOR[channel]

  return (
    <div className="fig-nm-zoo">
      <div className="fig-nm-controls">
        <div className="fig-nm-row" role="tablist" aria-label="State">
          {STATES.map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={s === state}
              className={`fig-nm-chip${s === state ? ' is-on' : ''}`}
              onClick={() => setState(s)}
            >
              {s.replace('>', '⟩')}
            </button>
          ))}
        </div>
        <div className="fig-nm-row" role="tablist" aria-label="Channel">
          {CHANNELS.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={c === channel}
              className={`fig-nm-chip${c === channel ? ' is-on' : ''}`}
              onClick={() => setChannel(c)}
            >
              {CHANNEL_SHORT[c]}
            </button>
          ))}
        </div>
        <label className="fig-nm-slider">
          <span>Error probability p</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={p}
            onChange={(e) => setP(Number(e.target.value))}
            aria-label="Error probability p"
            aria-valuetext={`p ${p.toFixed(2)}`}
          />
          <b>{p.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox="0 0 240 240" role="img" aria-label="Bloch view of the channel">
        <circle cx="120" cy="120" r="90" fill="none" stroke="var(--border)" />
        <ellipse cx="120" cy="120" rx="90" ry="30" fill="none" stroke="var(--border)" strokeDasharray="3 4" />
        <line x1="30" y1="120" x2="210" y2="120" stroke="var(--border)" />
        <line x1="120" y1="30" x2="120" y2="210" stroke="var(--border)" />
        <text x="120" y="24" textAnchor="middle" fontSize="10" fill="var(--text-muted)">|0⟩</text>
        <text x="120" y="222" textAnchor="middle" fontSize="10" fill="var(--text-muted)">|1⟩</text>
        <text x="216" y="124" fontSize="10" fill="var(--text-muted)">|+⟩</text>
        <text x="6" y="124" fontSize="10" fill="var(--text-muted)">|−⟩</text>

        <line
          x1="120" y1="120"
          x2={before.cx} y2={before.cy}
          stroke="var(--text-secondary)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx={before.cx} cy={before.cy} r="3" fill="var(--text-secondary)" />

        <line
          x1="120" y1="120"
          x2={after.cx} y2={after.cy}
          stroke={colour}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx={after.cx} cy={after.cy} r="3.5" fill={colour} />
      </svg>

      <p className="fig-nm-readout">
        <span>Bloch length after: <b>{l1.toFixed(2)}</b></span>
        <span>
          Nearest known state: <b>{named ?? 'a mixture'}</b>
        </span>
      </p>
      <SettledReadout
        text={`p ${p.toFixed(2)}: Bloch length after ${l1.toFixed(2)}, nearest known state ${named ?? 'a mixture'}.`}
      />
    </div>
  )
}
