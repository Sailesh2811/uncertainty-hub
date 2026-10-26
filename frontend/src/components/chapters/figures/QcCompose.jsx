import { useState } from 'react'
import {
  KETS, densityOf, rhoFromBloch, krausOf, applyKraus, blochOf, purity,
} from '../../../lib/quantum/densityMatrix.js'
import { QC_CHANNELS, channelLabel, fmtVec } from './quantumChannels.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - channels compose, and only some of them can raise purity.
 *
 * Two channels in a row, each with its own strength. The disc is the x-z
 * slice of the Bloch ball and the three dots are the state before, after the
 * first channel and after the second. Two things to find: two depolarizing
 * steps multiply their shrink factors, (1 − p₁)(1 − p₂); and amplitude damping
 * on I/2 raises the purity, because it pulls every state toward |0⟩ instead of
 * toward the centre.
 */

const C = 100
const R = 78
const STARTS = [
  { id: 'plus', label: '|+⟩', rho: () => densityOf(KETS['|+>']) },
  { id: 'one', label: '|1⟩', rho: () => densityOf(KETS['|1>']) },
  { id: 'mixed', label: 'I/2', rho: () => rhoFromBloch({ x: 0, y: 0, z: 0 }) },
]

function Stage({ n, channel, setChannel, p, setP }) {
  return (
    <div className="fig-dm-controls">
      <div className="fig-dm-row" role="group" aria-label={`Channel ${n}`}>
        {QC_CHANNELS.map((c) => (
          <button key={c.id} type="button" aria-pressed={channel === c.id} className={`fig-dm-chip${channel === c.id ? ' is-on' : ''}`} onClick={() => setChannel(c.id)}>
            {n}: {c.label}
          </button>
        ))}
      </div>
      <label className="fig-dm-slider">
        <span>p{n === 1 ? '₁' : '₂'}</span>
        <input type="range" min="0" max="1" step="0.01" value={p} onChange={(e) => setP(Number(e.target.value))}
          aria-label={`Strength of channel ${n}`} aria-valuetext={`p ${p.toFixed(2)}`} />
        <b>{p.toFixed(2)}</b>
      </label>
    </div>
  )
}

export default function QcCompose() {
  const [start, setStart] = useState('plus')
  const [c1, setC1] = useState('depolarizing')
  const [p1, setP1] = useState(0.2)
  const [c2, setC2] = useState('depolarizing')
  const [p2, setP2] = useState(0.2)

  const rho0 = STARTS.find((s) => s.id === start).rho()
  const rho1 = applyKraus(rho0, krausOf(c1, p1))
  const rho2 = applyKraus(rho1, krausOf(c2, p2))
  const pts = [rho0, rho1, rho2].map(blochOf)
  const purities = [rho0, rho1, rho2].map(purity)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Start state">
          {STARTS.map((s) => (
            <button key={s.id} type="button" aria-pressed={start === s.id} className={`fig-dm-chip${start === s.id ? ' is-on' : ''}`} onClick={() => setStart(s.id)}>
              start: {s.label}
            </button>
          ))}
        </div>
      </div>
      <Stage n={1} channel={c1} setChannel={setC1} p={p1} setP={setP1} />
      <Stage n={2} channel={c2} setChannel={setC2} p={p2} setP={setP2} />

      <div className="fig-dm-outer">
        <svg className="fig-dm-disc is-small" viewBox="0 0 200 200" role="img"
          aria-label={`The x-z slice of the Bloch ball with the state before and after each channel: ${pts.map((r) => fmtVec(r)).join(', then ')}`}>
          <circle cx={C} cy={C} r={R} fill="var(--surface-soft)" stroke="var(--border)" />
          <line x1={C - R} y1={C} x2={C + R} y2={C} stroke="var(--border)" />
          <line x1={C} y1={C - R} x2={C} y2={C + R} stroke="var(--border)" />
          <text x={C + 4} y="14" fontSize="10" fill="var(--text-muted)">z</text>
          <text x="186" y={C - 4} fontSize="10" fill="var(--text-muted)">x</text>
          <polyline
            points={pts.map((r) => `${C + R * r.x},${C - R * r.z}`).join(' ')}
            fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" strokeDasharray="3 3"
          />
          {pts.map((r, i) => (
            <g key={i}>
              <circle cx={C + R * r.x} cy={C - R * r.z} r={i === 0 ? 3.5 : 4.5} fill={i === 0 ? 'var(--surface-soft)' : 'var(--ch-accent)'} stroke="var(--ch-accent)" strokeWidth="1.5" />
              <text x={C + R * r.x + 6} y={C - R * r.z + (i === 1 ? 12 : -5)} fontSize="10" fill="var(--text-secondary)">{i}</text>
            </g>
          ))}
        </svg>
        <dl className="fig-dm-eigs" style={{ margin: 0 }}>
          {['Start', 'After 1', 'After 2'].map((k, i) => (
            <div key={k} className="fig-dm-eig">
              <dt className="fig-dm-eig-key">{i}. {k}</dt>
              <dd style={{ margin: 0 }} className="fig-dm-note">{fmtVec(pts[i])}</dd>
              <b>{purities[i].toFixed(3)}</b>
            </div>
          ))}
        </dl>
      </div>

      <p className="fig-dm-readout">
        <span>Purity: <b>{purities.map((v) => v.toFixed(3)).join(' → ')}</b></span>
      </p>
      <SettledReadout
        text={`${channelLabel(c1)} at ${p1.toFixed(2)} then ${channelLabel(c2)} at ${p2.toFixed(2)}: purity ${purities.map((v) => v.toFixed(3)).join(', then ')}.`}
      />
    </div>
  )
}
