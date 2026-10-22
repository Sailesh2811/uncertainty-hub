import { useState } from 'react'
import { CHANNELS, CHANNEL_SHORT, sliceAxes, sliceImage } from './noise.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - what each channel does to every state at once.
 *
 * The grey circle is every pure state in the x-z plane of the Bloch sphere.
 * The coloured curve is where the chosen channel sends all of them at the
 * chosen p. A bit flip keeps the x width and squashes z; a phase flip keeps
 * the z height and squashes x; depolarizing shrinks the circle evenly; damping
 * shrinks it and slides it up toward |0>. The axis a channel leaves at full
 * length is the axis whose measurement cannot see it.
 */

const C = 120
const S = 90

export default function NoiseSlice() {
  const [channel, setChannel] = useState('phase_flip')
  const [p, setP] = useState(0.25)
  const pts = sliceImage(channel, p)
  const d = pts
    .map((r, i) => `${i === 0 ? 'M' : 'L'} ${(C + S * r.x).toFixed(2)} ${(C - S * r.z).toFixed(2)}`)
    .join(' ') + ' Z'
  const { ax, az, cz } = sliceAxes(channel, p)

  return (
    <div className="fig-nm-panel">
      <div className="fig-nm-controls">
        <div className="fig-nm-row" role="group" aria-label="Channel">
          {CHANNELS.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={c === channel}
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

      <svg viewBox="0 0 240 240" role="img" aria-label="The circle of pure states and its image under the channel">
        <circle cx={C} cy={C} r={S} fill="none" stroke="var(--border)" strokeWidth="1.5" />
        <line x1={C - S} y1={C} x2={C + S} y2={C} stroke="var(--border)" />
        <line x1={C} y1={C - S} x2={C} y2={C + S} stroke="var(--border)" />
        <text x={C} y="24" textAnchor="middle" fontSize="10" fill="var(--text-muted)">|0⟩ (z)</text>
        <text x={C} y="222" textAnchor="middle" fontSize="10" fill="var(--text-muted)">|1⟩</text>
        <text x="216" y="124" fontSize="10" fill="var(--text-muted)">x</text>
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="2.5" />
        <circle cx={C} cy={C - S * cz} r="3" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-nm-readout">
        <span>Width along x: <b>{ax.toFixed(2)}</b></span>
        <span>Height along z: <b>{az.toFixed(2)}</b></span>
        <span>Centre at z = <b>{cz.toFixed(2)}</b></span>
      </p>
      <SettledReadout
        text={`${CHANNEL_SHORT[channel]} at p ${p.toFixed(2)}: half width along x ${ax.toFixed(2)}, along z ${az.toFixed(2)}, centre at z ${cz.toFixed(2)}.`}
      />
    </div>
  )
}
