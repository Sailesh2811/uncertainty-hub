import { useState } from 'react'
import { ket, BASES, angleBasis, coordinates, fmt } from '../../../lib/toolkit/vectorsAndKets.js'
import { Arrow } from './ketPlane.jsx'
import { plane } from './ketPlaneScale.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one state, coordinates in a turned basis.
 *
 * The state ψ (a fixed arrow) and a pair of perpendicular unit axes: Z (the
 * page's own axes), X (|+⟩ and |−⟩, turned by 45°), or any turn t. Dashed
 * lines drop from the tip of ψ onto each axis; where they land are the
 * coordinates ⟨b0|ψ⟩ and ⟨b1|ψ⟩. The arrow never moves. Only the numbers
 * describing it change, and their squares always add to 1.
 */

const p = plane(240, 85)
const STATES = [
  { id: 'psi', label: 'ψ = (0.6, 0.8)', v: ket(0.6, 0.8) },
  { id: 'zero', label: '|0⟩', v: ket(1, 0) },
]

export default function KetRotate() {
  const [mode, setMode] = useState('X')
  const [t, setT] = useState(30)
  const [sid, setSid] = useState('psi')
  const psi = STATES.find((s) => s.id === sid).v
  const basis = mode === 'turn' ? angleBasis(t) : BASES[mode]
  const [c0, c1] = coordinates(psi, basis.vectors).map((z) => z.re)
  const b = basis.vectors.map((k) => [k[0].re, k[1].re])
  const tip = [psi[0].re, psi[1].re]
  const feet = [b[0].map((x) => x * c0), b[1].map((x) => x * c1)]
  const names = basis.labels

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="State">
        {STATES.map((s) => (
          <button key={s.id} type="button" aria-pressed={s.id === sid} className={`fig-dm-chip${s.id === sid ? ' is-on' : ''}`}
            onClick={() => setSid(s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      <div className="fig-dm-row" role="group" aria-label="Basis">
        {[['Z', 'Z basis'], ['X', 'X basis'], ['turn', 'Turned by t']].map(([k, label]) => (
          <button key={k} type="button" aria-pressed={mode === k} className={`fig-dm-chip${mode === k ? ' is-on' : ''}`}
            onClick={() => setMode(k)}>
            {label}
          </button>
        ))}
      </div>
      <label className="fig-dm-slider">
        <span>turn t</span>
        <input type="range" min={-90} max={90} step={5} value={t} aria-label="Basis turn t" aria-valuetext={`${t} degrees`}
          onChange={(e) => { setT(Number(e.target.value)); setMode('turn') }} />
        <b>{fmt(t, 0)}°</b>
      </label>

      <svg viewBox={`0 0 ${p.size} ${p.size}`} role="img" style={{ maxWidth: '15rem', display: 'block', marginInline: 'auto' }}
        aria-label={`In this basis the coordinates are ${fmt(c0)} and ${fmt(c1)}.`}>
        <line x1={p.x(-1.35)} y1={p.y(0)} x2={p.x(1.35)} y2={p.y(0)} stroke="var(--border)" />
        <line x1={p.x(0)} y1={p.y(-1.35)} x2={p.x(0)} y2={p.y(1.35)} stroke="var(--border)" />
        {b.map((v, k) => (
          <line key={k} x1={p.x(-1.35 * v[0])} y1={p.y(-1.35 * v[1])} x2={p.x(1.35 * v[0])} y2={p.y(1.35 * v[1])}
            stroke="var(--ch-hair)" strokeDasharray="5 3" />
        ))}
        {feet.map((f, k) => (
          <line key={k} x1={p.x(tip[0])} y1={p.y(tip[1])} x2={p.x(f[0])} y2={p.y(f[1])} stroke="var(--text-muted)" strokeDasharray="2 2" />
        ))}
        {feet.map((f, k) => (
          <line key={`f${k}`} x1={p.x(0)} y1={p.y(0)} x2={p.x(f[0])} y2={p.y(f[1])} stroke="var(--ch-accent)" strokeWidth="5" strokeOpacity="0.35" />
        ))}
        <Arrow p={p} to={b[0]} color="var(--ch-accent)" label={names[0]} labelDx={4} labelDy={12} />
        <Arrow p={p} to={b[1]} color="var(--ch-accent)" label={names[1]} labelDx={-26} labelDy={-4} />
        <Arrow p={p} to={tip} color="var(--text-primary)" width={2.5} label="ψ" />
      </svg>

      <p className="fig-dm-readout">
        <span>{`⟨${names[0].slice(1, -1)}|ψ⟩`} = <b>{fmt(c0)}</b></span>
        <span>{`⟨${names[1].slice(1, -1)}|ψ⟩`} = <b>{fmt(c1)}</b></span>
        <span>sum of squares = <b>{fmt(c0 * c0 + c1 * c1)}</b></span>
      </p>
      <SettledReadout text={`Coordinates ${fmt(c0)} along ${names[0]} and ${fmt(c1)} along ${names[1]}. Their squares add to ${fmt(c0 * c0 + c1 * c1)}.`} />
    </div>
  )
}
