import { useState } from 'react'
import { A_OBS, X, Z, eigenpairs } from '../../../lib/qm/postulates.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'
import { f } from './pdShared.js'

/**
 * Fig. - an observable's eigenvectors are the directions it only stretches.
 *
 * A real unit vector v at angle α is drawn with Av. The dashed lines are the
 * eigenvectors of the chosen observable. Turn α until v lies on one: Av then
 * lies on the same line, scaled by the eigenvalue, which is a possible
 * outcome of measuring the observable.
 */

const OBS = { A: { label: 'A', m: A_OBS }, X: { label: 'X', m: X }, Z: { label: 'Z', m: Z } }
const W = 220
const H = 220
const c = { x: W / 2, y: H / 2 }
const S = 30

const pt = (x, y) => [c.x + S * x, c.y - S * y]
const matVecReal = (M, v) => M.map((row) => row[0].re * v[0] + row[1].re * v[1])

/** The eigenpair whose line lies within half a degree of v, if any. */
function onEigenLine(pairs, alpha) {
  return pairs.find((p) => {
    const beta = (Math.atan2(p.vector[1].re, p.vector[0].re) * 180) / Math.PI
    const d = Math.abs(((alpha - beta) % 180 + 180) % 180)
    return Math.min(d, 180 - d) < 0.5
  }) || null
}

export default function PdSpectrum() {
  const [k, setK] = useState('A')
  const [alpha, setAlpha] = useState(0)
  const M = OBS[k].m
  const v = [Math.cos((alpha * Math.PI) / 180), Math.sin((alpha * Math.PI) / 180)]
  const Av = matVecReal(M, v)
  const pairs = eigenpairs(M)
  const hit = onEigenLine(pairs, alpha)
  const [vx, vy] = pt(v[0], v[1])
  const [ax, ay] = pt(Av[0], Av[1])

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Observable">
          {Object.entries(OBS).map(([key, o]) => (
            <button key={key} type="button" className={`fig-dm-chip${k === key ? ' is-on' : ''}`} aria-pressed={k === key} onClick={() => setK(key)}>{o.label}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>α</span>
          <input type="range" min="-90" max="90" step="0.5" value={alpha} onChange={(e) => setAlpha(Number(e.target.value))}
            aria-label="Angle alpha of the vector v" aria-valuetext={`${alpha} degrees`} />
          <b>{alpha}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(16)} role="img"
        aria-label={`v at ${alpha} degrees and A v. ${hit ? `v is an eigenvector with eigenvalue ${f(hit.value, 0)}.` : 'v is not an eigenvector.'}`}>
        <line x1={4} y1={c.y} x2={W - 4} y2={c.y} stroke="var(--border-strong)" />
        <line x1={c.x} y1={4} x2={c.x} y2={H - 4} stroke="var(--border-strong)" />
        <text x={W - 6} y={c.y - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">|0⟩</text>
        <text x={c.x + 4} y={12} fontSize="8" fill="var(--text-muted)">|1⟩</text>
        {pairs.map((p) => {
          const [ux, uy] = [p.vector[0].re, p.vector[1].re]
          const [x1, y1] = pt(-3.4 * ux, -3.4 * uy)
          const [x2, y2] = pt(3.4 * ux, 3.4 * uy)
          return (
            <g key={p.value}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--text-muted)" strokeDasharray="4 3" />
              <text x={x2} y={y2 + (uy >= 0 ? -3 : 10)} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">λ = {f(p.value, 0)}</text>
            </g>
          )
        })}
        <line x1={c.x} y1={c.y} x2={ax} y2={ay} stroke="var(--signal)" strokeWidth="2" />
        <circle cx={ax} cy={ay} r="3" fill="var(--signal)" />
        <text x={ax + 5} y={ay - 4} fontSize="9" fill="var(--signal)">Av</text>
        <line x1={c.x} y1={c.y} x2={vx} y2={vy} stroke="var(--ch-accent)" strokeWidth="2.5" />
        <text x={vx + 5} y={vy + 10} fontSize="9" fill="var(--ch-accent)">v</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Av = (<b>{f(Av[0], 2)}</b>, <b>{f(Av[1], 2)}</b>)</span>
        <span>Eigenvalues: <b>{pairs.map((p) => f(p.value, 0)).join(' and ')}</b></span>
        <span>{hit ? <>v is an eigenvector, Av = <b>{f(hit.value, 0)}</b> v</> : 'v is not an eigenvector'}</span>
      </p>
      <SettledReadout text={hit ? `v is an eigenvector with eigenvalue ${f(hit.value, 0)}.` : `At ${alpha} degrees v is not an eigenvector.`} />
    </div>
  )
}
