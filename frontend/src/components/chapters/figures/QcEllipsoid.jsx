import { useState } from 'react'
import { krausOf, blochAffine } from '../../../lib/quantum/densityMatrix.js'
import { QC_CHANNELS, channelLabel, fmt } from './quantumChannels.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - every one-qubit channel is an affine map of the Bloch vector,
 * r → M r + c, so it takes the ball to an ellipsoid inside it.
 *
 * The disc is the x-z slice of the ball. The dashed circle is the sphere of
 * pure states; the filled ellipse is where the channel sends it. Its
 * semi-axes are the diagonal of M (all four channels here have a diagonal M)
 * and its centre is c, the image of I/2. The four labelled dots are the
 * images of |0⟩, |1⟩, |+⟩ and |−⟩. Every number comes from blochAffine in
 * lib/quantum/densityMatrix.js.
 */

const C = 110
const R = 84
const POLES = [
  { k: '|0⟩', r: [0, 0, 1] },
  { k: '|1⟩', r: [0, 0, -1] },
  { k: '|+⟩', r: [1, 0, 0] },
  { k: '|−⟩', r: [-1, 0, 0] },
]

export default function QcEllipsoid() {
  const [channel, setChannel] = useState('amp_damping')
  const [p, setP] = useState(0.36)
  const { M, c } = blochAffine(krausOf(channel, p))
  const ax = [M[0][0], M[1][1], M[2][2]]
  const map = (v) => [0, 1, 2].map((i) => M[i].reduce((s, m, j) => s + m * v[j], 0) + [c.x, c.y, c.z][i])

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Channel">
          {QC_CHANNELS.map((ch) => (
            <button key={ch.id} type="button" aria-pressed={channel === ch.id} className={`fig-dm-chip${channel === ch.id ? ' is-on' : ''}`} onClick={() => setChannel(ch.id)}>
              {ch.label}
            </button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>Strength p</span>
          <input type="range" min="0" max="1" step="0.01" value={p} onChange={(e) => setP(Number(e.target.value))}
            aria-label="Channel strength p" aria-valuetext={`p ${p.toFixed(2)}`} />
          <b>{p.toFixed(2)}</b>
        </label>
      </div>

      <svg className="fig-dm-disc" viewBox="0 0 220 220" role="img"
        aria-label={`The x-z slice of the Bloch ball. The sphere maps to an ellipse with semi-axes ${Math.abs(ax[0]).toFixed(2)} along x and ${Math.abs(ax[2]).toFixed(2)} along z, centred at z ${c.z.toFixed(2)}.`}>
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--border-strong)" strokeDasharray="4 4" />
        <line x1={C - R - 8} y1={C} x2={C + R + 8} y2={C} stroke="var(--border)" />
        <line x1={C} y1={C - R - 8} x2={C} y2={C + R + 8} stroke="var(--border)" />
        <text x={C + 4} y="14" fontSize="10" fill="var(--text-muted)">z</text>
        <text x="206" y={C - 4} fontSize="10" fill="var(--text-muted)">x</text>
        <ellipse
          cx={C + R * c.x}
          cy={C - R * c.z}
          rx={Math.max(0.5, R * Math.abs(ax[0]))}
          ry={Math.max(0.5, R * Math.abs(ax[2]))}
          fill="color-mix(in srgb, var(--ch-accent) 18%, transparent)"
          stroke="var(--ch-accent)"
          strokeWidth="2"
        />
        {POLES.map(({ k, r }) => {
          const [x, , z] = map(r)
          return (
            <g key={k}>
              <circle cx={C + R * x} cy={C - R * z} r="3.5" fill="var(--ch-accent)" />
              <text x={C + R * x + 6} y={C - R * z - 5} fontSize="10" fill="var(--text-secondary)">{k}</text>
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>Semi-axes (x, y, z): <b>({fmt(ax[0])}, {fmt(ax[1])}, {fmt(ax[2])})</b></span>
        <span>Centre c: <b>({fmt(c.x)}, {fmt(c.y)}, {fmt(c.z)})</b></span>
      </p>
      <SettledReadout
        text={`${channelLabel(channel)} at p ${p.toFixed(2)}: the ball becomes an ellipsoid with semi-axes ${fmt(ax[0])}, ${fmt(ax[1])}, ${fmt(ax[2])}, centred at z ${fmt(c.z)}.`}
      />
    </div>
  )
}
