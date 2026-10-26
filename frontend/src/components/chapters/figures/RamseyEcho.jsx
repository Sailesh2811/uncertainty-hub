import { useState } from 'react'
import { echoPhase, ramseyFieldPhase } from '../../../lib/quantum/ramsey.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - what the echo keeps and what it cancels.
 *
 * The trace is the field over the wait τ, 1 µT in size. In a Hahn echo the π
 * pulse at τ/2 flips the sign of everything collected after it, so the
 * shaded area counts with its sign in the first half and against it in the
 * second. A static field cancels exactly. A field b sin(2πft) with f = 1/τ is
 * negative in the second half, so the flip makes both halves add: Φ = 4γbτ.
 */

const W = 300
const H = 150
const PAD = 26
const B = 1e-6

export default function RamseyEcho() {
  const [kind, setKind] = useState('ac')
  const [fKhz, setF] = useState(250)
  const [tauUs, setTau] = useState(4)
  const tau = tauUs * 1e-6
  const f = kind === 'dc' ? 0 : fKhz * 1e3
  const field = (t) => (kind === 'dc' ? 1 : Math.sin(2 * Math.PI * f * t))
  const sign = (t) => (t < tau / 2 ? 1 : -1)
  const sx = (t) => PAD + ((W - 2 * PAD) * t) / tau
  const sy = (v) => H / 2 - ((H / 2 - PAD) * v)
  const ts = Array.from({ length: 201 }, (_, i) => (tau * i) / 200)
  const area = (lo, hi) => {
    const seg = ts.filter((t) => t >= lo && t <= hi)
    return `${sx(seg[0])},${sy(0)} ${seg.map((t) => `${sx(t)},${sy(sign(t) * field(t))}`).join(' ')} ${sx(seg[seg.length - 1])},${sy(0)}`
  }
  const echo = echoPhase(B, f, tau)
  const plain = ramseyFieldPhase(B, f, tau)
  const fmt = (x) => `${x < -5e-4 ? '−' : ''}${Math.abs(x).toFixed(3)}`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Kind of field">
        {[['dc', 'Static field'], ['ac', 'Oscillating field']].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={kind === k} className={`fig-dm-chip${kind === k ? ' is-on' : ''}`} onClick={() => setKind(k)}>{l}</button>
        ))}
      </div>
      <div className="fig-dm-controls">
        {kind === 'ac' && (
          <label className="fig-dm-slider">
            <span>Frequency f</span>
            <input type="range" min="25" max="750" step="25" value={fKhz} onChange={(e) => setF(Number(e.target.value))}
              aria-label="Field frequency in kilohertz" aria-valuetext={`${fKhz} kilohertz`} />
            <b>{fKhz} kHz</b>
          </label>
        )}
        <label className="fig-dm-slider">
          <span>Wait τ</span>
          <input type="range" min="1" max="8" step="0.5" value={tauUs} onChange={(e) => setTau(Number(e.target.value))}
            aria-label="Echo wait tau in microseconds" aria-valuetext={`${tauUs} microseconds`} />
          <b>{tauUs.toFixed(1)} µs</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Field over the wait, with the sign flipped after the pi pulse. Echo phase ${fmt(echo)} radians, plain Ramsey ${fmt(plain)}.`}>
        <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border)" />
        <polygon points={area(0, tau / 2)} fill="var(--ch-accent)" opacity="0.25" />
        <polygon points={area(tau / 2, tau)} fill="var(--ch-accent)" opacity="0.25" />
        <polyline points={ts.map((t) => `${sx(t)},${sy(field(t))}`).join(' ')} fill="none" stroke="var(--text-muted)" strokeDasharray="3 3" />
        <polyline points={ts.map((t) => `${sx(t)},${sy(sign(t) * field(t))}`).join(' ')} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={sx(tau / 2)} y1={PAD - 8} x2={sx(tau / 2)} y2={H - PAD + 4} stroke="var(--signal)" strokeWidth="2" />
        <text x={sx(tau / 2)} y={PAD - 11} fontSize="9" textAnchor="middle" fill="var(--text-muted)">π pulse</text>
        <text x={PAD} y={H - 6} fontSize="9" fill="var(--text-muted)">0</text>
        <text x={W - PAD} y={H - 6} fontSize="9" textAnchor="end" fill="var(--text-muted)">τ = {tauUs} µs</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Plain Ramsey phase: <b>{fmt(plain)} rad</b></span>
        <span>Echo phase: <b>{fmt(echo)} rad</b></span>
      </p>
      <SettledReadout text={`${kind === 'dc' ? 'Static field' : `Field at ${fKhz} kilohertz`}, wait ${tauUs} microseconds: echo phase ${fmt(echo)} radians, plain Ramsey ${fmt(plain)}.`} />
    </div>
  )
}
