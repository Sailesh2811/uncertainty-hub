import { useState } from 'react'
import {
  ONE_QUBIT_PRESETS, nativeSequence, sequenceMatrix, globalPhase, pulseCount, ionForm, ionFormMatrix, fmtDeg,
} from '../../../lib/quantum/decompose.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the same gate in two native gate sets.
 *
 * IBM: rz, sx and x. An sx or an x is a microwave pulse and takes time; an
 * rz is a change of the phase reference for later pulses (a virtual Z), so it
 * is drawn with no width. Trapped ions: one pulse R(θ, φ), then a virtual Rz.
 * The check multiplies the native sequence back out and compares it with the
 * gate up to a global phase.
 */

function Timeline({ items }) {
  const W = 300
  const widths = items.map((it) => (it.pulse ? 96 : 26))
  const blocks = items.map((it, i) => ({
    ...it,
    x: 12 + widths.slice(0, i).reduce((acc, v) => acc + v, 0),
    w: it.pulse ? 70 : 0,
  }))
  return (
    <svg viewBox={`0 0 ${W} 70`} role="img" style={{ width: '100%', maxWidth: '20rem', display: 'block', marginInline: 'auto' }}
      aria-label={`Timeline: ${items.map((i) => i.label).join(', ')}. Only the pulses take time.`}>
      <line x1="6" y1="40" x2={W - 6} y2="40" stroke="var(--border-strong)" />
      <text x={W - 6} y="62" fontSize="9" textAnchor="end" fill="var(--text-muted)">time</text>
      {blocks.map((b, i) => (b.pulse ? (
        <g key={i}>
          <rect x={b.x} y="26" width={b.w} height="28" rx="3" fill="var(--surface-soft)" stroke="var(--ch-accent)" strokeWidth="1.5" />
          <text x={b.x + b.w / 2} y="44" fontSize="10" textAnchor="middle" fontFamily="var(--font-mono)" fill="var(--text-primary)">{b.label}</text>
        </g>
      ) : (
        <g key={i}>
          <line x1={b.x + 6} y1="22" x2={b.x + 6} y2="58" stroke="var(--signal)" strokeWidth="2" />
          <text x={b.x + 6} y="16" fontSize="9" textAnchor="middle" fontFamily="var(--font-mono)" fill="var(--text-secondary)">{b.label}</text>
        </g>
      )))}
    </svg>
  )
}

export default function DecNative() {
  const [id, setId] = useState('H')
  const [platform, setPlatform] = useState('ibm')
  const gate = ONE_QUBIT_PRESETS.find((g) => g.id === id)

  let items
  let M
  let pulses
  if (platform === 'ibm') {
    const seq = nativeSequence(gate.U)
    M = sequenceMatrix(seq)
    items = seq.map((s) => ({ pulse: s.g !== 'rz', label: s.g === 'rz' ? `rz ${fmtDeg(s.t, 0)}` : s.g }))
    pulses = pulseCount(seq)
  } else {
    const f = ionForm(gate.U)
    M = ionFormMatrix(f)
    pulses = Math.abs(f.theta) < 1e-9 ? 0 : 1
    items = [
      ...(pulses ? [{ pulse: true, label: `R(${fmtDeg(f.theta, 0)}, ${fmtDeg(f.phi, 0)})` }] : []),
      { pulse: false, label: `rz ${fmtDeg(f.z, 0)}` },
    ]
  }
  const { phi, diff } = globalPhase(gate.U, M)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Machine">
        {[['ibm', 'IBM: rz, sx, x'], ['ion', 'Trapped ion: R(θ, φ), rz']].map(([k, label]) => (
          <button key={k} type="button" aria-pressed={platform === k} className={`fig-dm-chip${platform === k ? ' is-on' : ''}`} onClick={() => setPlatform(k)}>{label}</button>
        ))}
      </div>
      <div className="fig-dm-row" role="group" aria-label="Gate">
        {ONE_QUBIT_PRESETS.map((g) => (
          <button key={g.id} type="button" aria-pressed={id === g.id} className={`fig-dm-chip${id === g.id ? ' is-on' : ''}`} onClick={() => setId(g.id)}>{g.label}</button>
        ))}
      </div>

      <Timeline items={items} />

      <p className="fig-dm-readout">
        <span>Pulses: <b>{pulses}</b></span>
        <span>Global phase: <b>{fmtDeg(phi)}</b></span>
        <span>Largest entry error: <b>{diff < 1e-9 ? 'below 10⁻⁹' : diff.toExponential(1)}</b></span>
      </p>
      <SettledReadout text={`${gate.label} on ${platform === 'ibm' ? 'IBM' : 'a trapped ion'}: ${items.map((i) => i.label).join(', ')}. ${pulses} pulses, global phase ${fmtDeg(phi)}.`} />
    </div>
  )
}
