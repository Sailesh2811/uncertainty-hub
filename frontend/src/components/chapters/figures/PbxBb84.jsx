import { useState } from 'react'
import { bb84Expected, bb84Run, qberLimit } from '../../../lib/lab/photons.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { num, pct, whole } from './pbxShared.js'

/**
 * Fig. - BB84 on the bench: the QBER against the offset of Bob's half wave
 * plate.
 *
 * A half wave plate turned θ from its place turns every polarisation by 2θ,
 * so the optical error is sin²(2θ). The curve is the expected QBER (dark
 * clicks add a floor of about 0.005%); the horizontal line is where the
 * secret fraction 1 − 2.16 h(E) reaches zero, 9.81%. Above it the key is
 * abandoned. An intercept and resend attacker on every pulse adds 25%.
 */

const W = 300
const H = 170
const left = 34
const right = W - 12
const top = 10
const bottom = H - 28
const sx = lin(0, 12, left, right)
const sy = lin(0, 0.3, bottom, top)
const thetas = Array.from({ length: 61 }, (_, i) => i * 0.2)
const LIMIT = qberLimit()

const OFFSETS = [0, 2, 5, 10]
const EVE = [{ value: 0, label: 'No attacker' }, { value: 1, label: 'Intercept and resend' }]

export default function PbxBb84() {
  const [theta, setTheta] = useState(2)
  const [f, setF] = useState(0)
  const path = thetas.map((t, i) => `${i ? 'L' : 'M'}${sx(t).toFixed(1)} ${sy(Math.min(0.3, bb84Expected({ thetaDeg: t, f }).E)).toFixed(1)}`).join('')
  const run = bb84Run({ thetaDeg: theta, f })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Wave plate offset" options={OFFSETS.map((v) => ({ value: v, label: `${v}°` }))} value={theta} onChange={setTheta} />
        <Chips label="Attacker" options={EVE} value={f} onChange={setF} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`Offset ${theta} degrees: QBER ${pct(run.qber)} from ${whole(run.sifted)} sifted bits; ${run.secret > 0 ? `${whole(run.secret)} secret bits` : 'no key'}.`}>
        <rect x={left} y={top} width={right - left} height={sy(LIMIT) - top} fill="var(--surface-soft)" />
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[0, 0.1, 0.2, 0.3].map((v) => <text key={v} x={left - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{num(v * 100, 0)}%</text>)}
        {[0, 3, 6, 9, 12].map((v) => <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}°</text>)}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">half wave plate offset θ</text>
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">QBER</text>
        <line x1={left} y1={sy(LIMIT)} x2={right} y2={sy(LIMIT)} stroke="var(--text-primary)" />
        <text x={left + 4} y={sy(LIMIT) + 10} fontSize="7" fill="var(--text-primary)">no key above {pct(LIMIT)}</text>
        <path d={path} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <circle cx={sx(theta)} cy={sy(Math.min(0.3, run.qber))} r="2.6" fill="var(--ch-accent, var(--accent))" />
      </svg>
      <p className="fig-dm-readout">
        <span>Sifted: <b>{whole(run.sifted)}</b></span>
        <span>Errors: <b>{whole(run.errors)}</b></span>
        <span>QBER: <b>{pct(run.qber)}</b></span>
        <span>Secret bits: <b>{run.secret > 0 ? whole(run.secret) : 'none'}</b></span>
      </p>
    </div>
  )
}
