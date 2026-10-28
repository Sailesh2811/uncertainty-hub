import { useState } from 'react'
import { ONE_QUBIT_PRESETS, zyz, eulerPath, fmtDeg } from '../../../lib/quantum/decompose.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - any one-qubit gate is Rz(β) Ry(γ) Rz(δ), up to a phase e^{iα}.
 *
 * Pick a gate. The figure reads its four Euler angles off the matrix
 * (lib/quantum/decompose.js::zyz) and draws what the three rotations do to
 * the Bloch vector of |+⟩: first a turn by δ about z, then by γ about y, then
 * by β about z. The end point is where the gate itself sends |+⟩.
 */

const R = 78
const CX = 110
const CY = 100
// Orthographic view from azimuth 20°, elevation 15°: x points out of the page
// to the lower left, y to the right, z up.
const AZ = (20 * Math.PI) / 180
const EL = (15 * Math.PI) / 180
const right = [-Math.sin(AZ), Math.cos(AZ), 0]
const up = [-Math.sin(EL) * Math.cos(AZ), -Math.sin(EL) * Math.sin(AZ), Math.cos(EL)]
const view = [Math.cos(EL) * Math.cos(AZ), Math.cos(EL) * Math.sin(AZ), Math.sin(EL)]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const P = (p) => [CX + R * dot(p, right), CY - R * dot(p, up)]
const front = (p) => dot(p, view) >= 0

const ARC_TONE = ['var(--text-secondary)', 'var(--ch-accent)', 'var(--signal)']
const ARC_NAME = ['Rz(δ)', 'Ry(γ)', 'Rz(β)']

function ring(fn) {
  const pts = []
  for (let k = 0; k <= 72; k++) pts.push(fn((2 * Math.PI * k) / 72))
  return pts.map((p) => P(p).join(',')).join(' ')
}

export default function DecEuler() {
  const [id, setId] = useState('H')
  const gate = ONE_QUBIT_PRESETS.find((g) => g.id === id)
  const a = zyz(gate.U)
  const arcs = eulerPath([1, 0, 0], a)
  const end = arcs[2][arcs[2].length - 1]
  const [ex, ey] = P(end)
  const fmtP = (p) => `(${p.map((v) => (Math.abs(v) < 5e-4 ? '0.00' : `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}`)).join(', ')})`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Gate">
        {ONE_QUBIT_PRESETS.map((g) => (
          <button key={g.id} type="button" aria-pressed={id === g.id} className={`fig-dm-chip${id === g.id ? ' is-on' : ''}`} onClick={() => setId(g.id)}>
            {g.label}
          </button>
        ))}
      </div>

      <svg viewBox="0 0 300 200" role="img" style={{ width: '100%', maxWidth: '20rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Bloch sphere. ${gate.label} sends |+⟩ through Rz(${fmtDeg(a.delta)}), Ry(${fmtDeg(a.gamma)}), Rz(${fmtDeg(a.beta)}) to ${fmtP(end)}.`}>
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="var(--border-strong)" />
        <polyline points={ring((t) => [Math.cos(t), Math.sin(t), 0])} fill="none" stroke="var(--border)" strokeDasharray="3 3" />
        <polyline points={ring((t) => [Math.sin(t), 0, Math.cos(t)])} fill="none" stroke="var(--border)" strokeDasharray="1 3" />
        {[[[0, 0, 1], 'z'], [[1, 0, 0], 'x'], [[0, 1, 0], 'y']].map(([v, name]) => {
          const [x2, y2] = P(v.map((c) => c * 1.12))
          return (
            <g key={name}>
              <line x1={CX} y1={CY} x2={x2} y2={y2} stroke="var(--border-strong)" strokeWidth="0.8" />
              <text x={x2 + (name === 'x' ? -8 : 4)} y={y2 + (name === 'z' ? -2 : 10)} fontSize="10" fill="var(--text-muted)" fontFamily="var(--font-mono)">{name}</text>
            </g>
          )
        })}
        {arcs.map((pts, i) => (
          <g key={i}>
            {pts.slice(1).map((p, k) => {
              const [x1, y1] = P(pts[k])
              const [x2, y2] = P(p)
              return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={ARC_TONE[i]} strokeWidth="2.4" strokeDasharray={front(p) ? undefined : '3 2'} strokeLinecap="round" />
            })}
          </g>
        ))}
        <circle cx={P([1, 0, 0])[0]} cy={P([1, 0, 0])[1]} r="4" fill="var(--sheet)" stroke="var(--text-secondary)" strokeWidth="1.5" />
        <circle cx={ex} cy={ey} r="4.5" fill="var(--signal)" />
        {ARC_NAME.map((name, i) => (
          <g key={name} transform={`translate(205, ${48 + i * 22})`}>
            <line x1="0" y1="-3" x2="16" y2="-3" stroke={ARC_TONE[i]} strokeWidth="2.4" />
            <text x="22" y="1" fontSize="10" fontFamily="var(--font-mono)" fill="var(--text-secondary)">{i + 1}. {name}</text>
          </g>
        ))}
        <text x="205" y="128" fontSize="9" fill="var(--text-muted)">open dot: |+⟩</text>
        <text x="205" y="142" fontSize="9" fill="var(--text-muted)">filled dot: gate·|+⟩</text>
      </svg>

      <p className="fig-dm-readout">
        <span>α = <b>{fmtDeg(a.alpha)}</b></span>
        <span>β = <b>{fmtDeg(a.beta)}</b></span>
        <span>γ = <b>{fmtDeg(a.gamma)}</b></span>
        <span>δ = <b>{fmtDeg(a.delta)}</b></span>
      </p>
      <p className="fig-dm-note">Bloch vector of {gate.label}|+⟩: <b>{fmtP(end)}</b></p>
      <SettledReadout text={`${gate.label}: alpha ${fmtDeg(a.alpha)}, beta ${fmtDeg(a.beta)}, gamma ${fmtDeg(a.gamma)}, delta ${fmtDeg(a.delta)}.`} />
    </div>
  )
}
