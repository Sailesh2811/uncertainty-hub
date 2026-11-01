import { useState } from 'react'
import { PSI_EXAMPLE, KETS, bra, inner, overlap2, qubitState } from '../../../lib/qm/postulates.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'
import { fc, f } from './pdShared.js'

/**
 * Fig. - a ket, its bra, and an inner product.
 *
 * The two amplitudes of |ψ⟩ are drawn as arrows on one complex plane (solid);
 * the bra's entries are their complex conjugates, the same arrows reflected
 * in the real axis (dashed). Pick a basis state |φ⟩: the readout gives
 * ⟨φ|ψ⟩, a complex number, and its squared size, a probability.
 */

const STATES = {
  example: { label: '(3|0⟩ + 4i|1⟩)/5', psi: PSI_EXAMPLE },
  plus: { label: '|+⟩', psi: KETS.plus },
  tilted: { label: 'θ 120°, φ 45°', psi: qubitState(120, 45) },
}
const TARGETS = { zero: '|0⟩', one: '|1⟩', plus: '|+⟩', minus: '|−⟩' }

const W = 220
const H = 200
const c = { x: W / 2, y: H / 2 }
const R = 80

function Arrow({ z, dashed, label }) {
  const x = c.x + R * z.re
  const y = c.y - R * z.im
  return (
    <g>
      <line x1={c.x} y1={c.y} x2={x} y2={y} stroke={dashed ? 'var(--text-secondary)' : 'var(--ch-accent)'}
        strokeWidth="2" strokeDasharray={dashed ? '4 3' : undefined} />
      <circle cx={x} cy={y} r="3" fill={dashed ? 'var(--text-secondary)' : 'var(--ch-accent)'} />
      <text x={x + (z.re >= 0 ? 6 : -6)} y={y + (z.im >= 0 ? -4 : 11)} fontSize="9" textAnchor={z.re >= 0 ? 'start' : 'end'} fill="var(--text-primary)">{label}</text>
    </g>
  )
}

export default function PdKetBra() {
  const [s, setS] = useState('example')
  const [t, setT] = useState('one')
  const psi = STATES[s].psi
  const b = bra(psi)
  const amp = inner(KETS[t], psi)
  const p = overlap2(KETS[t], psi)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="State">
          {Object.entries(STATES).map(([k, v]) => (
            <button key={k} type="button" className={`fig-dm-chip${s === k ? ' is-on' : ''}`} aria-pressed={s === k} onClick={() => setS(k)}>{v.label}</button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="Basis state phi">
          {Object.entries(TARGETS).map(([k, v]) => (
            <button key={k} type="button" className={`fig-dm-chip${t === k ? ' is-on' : ''}`} aria-pressed={t === k} onClick={() => setT(k)}>⟨φ| = {v.replace('|', '⟨').replace('⟩', '|')}</button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(16)} role="img"
        aria-label={`The amplitudes ${fc(psi[0])} and ${fc(psi[1])}, and their conjugates in the bra, ${fc(b[0])} and ${fc(b[1])}.`}>
        <circle cx={c.x} cy={c.y} r={R} fill="none" stroke="var(--border)" />
        <line x1={c.x - R - 10} y1={c.y} x2={c.x + R + 10} y2={c.y} stroke="var(--border-strong)" />
        <line x1={c.x} y1={c.y - R - 10} x2={c.x} y2={c.y + R + 10} stroke="var(--border-strong)" />
        <text x={c.x + R + 8} y={c.y - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">Re</text>
        <text x={c.x + 4} y={c.y - R - 2} fontSize="8" fill="var(--text-muted)">Im</text>
        <Arrow z={b[0]} dashed label="α*" />
        <Arrow z={b[1]} dashed label="β*" />
        <Arrow z={psi[0]} label="α" />
        <Arrow z={psi[1]} label="β" />
      </svg>

      <p className="fig-dm-readout">
        <span>|ψ⟩ = (<b>{fc(psi[0])}</b>, <b>{fc(psi[1])}</b>)</span>
        <span>⟨ψ| = (<b>{fc(b[0])}</b>, <b>{fc(b[1])}</b>)</span>
        <span>⟨φ|ψ⟩ = <b>{fc(amp)}</b></span>
        <span>|⟨φ|ψ⟩|² = <b>{f(p)}</b></span>
      </p>
      <SettledReadout text={`Inner product with ${TARGETS[t]}: ${fc(amp)}, probability ${f(p)}.`} />
    </div>
  )
}
