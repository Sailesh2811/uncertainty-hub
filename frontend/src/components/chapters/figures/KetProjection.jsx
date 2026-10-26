import { useState } from 'react'
import { ket, BASES, coordinates, project, fmt } from '../../../lib/toolkit/vectorsAndKets.js'
import { Arrow } from './ketPlane.jsx'
import { plane } from './ketPlaneScale.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - projections and squared overlaps.
 *
 * A real state ψ = (cos a, sin a) and a basis, Z or X. The thick arrows are
 * the projections ⟨k|ψ⟩|k⟩: the part of ψ that lies along each basis vector.
 * Their lengths are |⟨k|ψ⟩|, and the bars below are the squares |⟨k|ψ⟩|²,
 * the probabilities of the two outcomes. The two projections add back to ψ
 * and the two bars add to 1.
 */

const p = plane(240, 85)
const START = (Math.atan2(0.8, 0.6) * 180) / Math.PI

export default function KetProjection() {
  const [a, setA] = useState(START)
  const [mode, setMode] = useState('X')
  const r = (a * Math.PI) / 180
  const psi = ket(Math.cos(r), Math.sin(r))
  const basis = BASES[mode]
  const coords = coordinates(psi, basis.vectors).map((z) => z.re)
  const probs = coords.map((c) => c * c)
  const projs = basis.vectors.map((b) => project(psi, b).map((z) => z.re))
  const tip = [psi[0].re, psi[1].re]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Basis">
        {['Z', 'X'].map((k) => (
          <button key={k} type="button" aria-pressed={mode === k} className={`fig-dm-chip${mode === k ? ' is-on' : ''}`}
            onClick={() => setMode(k)}>
            {k} basis
          </button>
        ))}
        <button type="button" className="fig-dm-chip" onClick={() => setA(START)}>ψ = (0.6, 0.8)</button>
      </div>
      <label className="fig-dm-slider">
        <span>angle a</span>
        <input type="range" min={0} max={180} step={1} value={a} aria-label="State angle a" aria-valuetext={`${Math.round(a)} degrees`}
          onChange={(e) => setA(Number(e.target.value))} />
        <b>{fmt(a, 0)}°</b>
      </label>

      <svg viewBox={`0 0 ${p.size} ${p.size}`} role="img" style={{ maxWidth: '15rem', display: 'block', marginInline: 'auto' }}
        aria-label={`ψ is (${fmt(tip[0])}, ${fmt(tip[1])}). Squared overlaps ${fmt(probs[0])} and ${fmt(probs[1])}.`}>
        <circle cx={p.x(0)} cy={p.y(0)} r={p.unit} fill="none" stroke="var(--border)" />
        {basis.vectors.map((b, k) => (
          <Arrow key={k} p={p} to={[b[0].re, b[1].re]} color="var(--text-muted)" width={1} label={basis.labels[k]} labelDx={4} labelDy={k ? 12 : -4} />
        ))}
        {projs.map((v, k) => (
          <line key={`d${k}`} x1={p.x(tip[0])} y1={p.y(tip[1])} x2={p.x(v[0])} y2={p.y(v[1])} stroke="var(--text-muted)" strokeDasharray="2 2" />
        ))}
        {projs.map((v, k) => (
          <Arrow key={`p${k}`} p={p} to={v} color="var(--ch-accent)" width={3.5} />
        ))}
        <Arrow p={p} to={tip} color="var(--text-primary)" width={2} label="ψ" />
      </svg>

      <div className="fig-dm-eigs">
        {probs.map((q, k) => (
          <div key={k} className="fig-dm-eig">
            <span className="fig-dm-eig-key">|⟨{basis.labels[k].slice(1, -1)}|ψ⟩|²</span>
            <span className="fig-dm-bar"><span style={{ width: `${q * 100}%` }} /></span>
            <b>{fmt(q)}</b>
          </div>
        ))}
      </div>
      <p className="fig-dm-readout">
        <span>ψ = <b>({fmt(tip[0])}, {fmt(tip[1])})</b></span>
        <span>overlaps <b>{fmt(coords[0])}</b>, <b>{fmt(coords[1])}</b></span>
        <span>probabilities add to <b>{fmt(probs[0] + probs[1])}</b></span>
      </p>
      <SettledReadout text={`In the ${mode} basis the outcome probabilities are ${fmt(probs[0])} and ${fmt(probs[1])}.`} />
    </div>
  )
}
