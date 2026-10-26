import { useState } from 'react'
import { deg, KET, runWire, allPatterns, byproductLabel, blochOfKet, apply2, wireUnitary, fmt, fmtDeg } from '../../../lib/quantum/mbqc.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a five-qubit wire applies Rz(γ) Rx(β) Rz(α) with angles α, β, γ, 0,
 * for every one of the 16 outcome patterns.
 *
 * Pick a gate (its Euler angles), an input and adaptation on or off. Each row
 * of the table is one outcome pattern m1 m2 m3 m4, the angles actually used,
 * the byproduct left on qubit 5 and the fidelity of qubit 5, after the Pauli
 * correction, with the intended output. With adaptation every row is 1.000.
 */

const GATESET = [
  { id: 'h', label: 'H = Rz(90°) Rx(90°) Rz(90°)', angles: [90, 90, 90, 0] },
  { id: 'rx', label: 'Rx(90°)', angles: [0, 90, 0, 0] },
  { id: 'euler', label: 'Rz(30°) Rx(60°) Rz(45°)', angles: [45, 60, 30, 0] },
]

const INPUTS = [
  { id: 'zero', label: '|0⟩', ket: KET.zero },
  { id: 'plus', label: '|+⟩', ket: KET.plus },
  { id: 'plusI', label: '|+i⟩', ket: KET.plusI },
]

const cell = { padding: '2px 8px', textAlign: 'left', fontFamily: 'var(--font-mono)', fontSize: 12, whiteSpace: 'nowrap' }

export default function MbqcWire() {
  const [gate, setGate] = useState('h')
  const [input, setInput] = useState('plus')
  const [adapt, setAdapt] = useState(true)
  const g = GATESET.find((x) => x.id === gate)
  const ket = INPUTS.find((x) => x.id === input).ket
  const angles = g.angles.map(deg)
  const rows = allPatterns(4).map((pick) => ({ pick, r: runWire({ input: ket, angles, pick, adapt }) }))
  const fids = rows.map((x) => x.r.fidelity)
  const worst = Math.min(...fids)
  const mean = fids.reduce((s, x) => s + x, 0) / fids.length
  const target = blochOfKet(apply2(wireUnitary(angles), ket))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Gate">
          {GATESET.map((x) => (
            <button key={x.id} type="button" aria-pressed={gate === x.id} className={`fig-dm-chip${gate === x.id ? ' is-on' : ''}`} onClick={() => setGate(x.id)}>{x.label}</button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="Input state">
          {INPUTS.map((x) => (
            <button key={x.id} type="button" aria-pressed={input === x.id} className={`fig-dm-chip${input === x.id ? ' is-on' : ''}`} onClick={() => setInput(x.id)}>{x.label}</button>
          ))}
          <button type="button" aria-pressed={adapt} className={`fig-dm-chip${adapt ? ' is-on' : ''}`} onClick={() => setAdapt((a) => !a)}>
            Adaptation {adapt ? 'on' : 'off'}
          </button>
        </div>
      </div>

      <p className="fig-dm-note">Angles α, β, γ, 0: <b>{g.angles.map((a) => `${a}°`).join(', ')}</b>. Intended output Bloch vector: <b>({fmt(target.x, 2)}, {fmt(target.y, 2)}, {fmt(target.z, 2)})</b></p>

      <div style={{ overflowX: 'auto', maxHeight: '19rem', overflowY: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', margin: '0 auto' }}>
          <thead>
            <tr>
              <th scope="col" style={cell}>m1 m2 m3 m4</th>
              <th scope="col" style={cell}>angles used</th>
              <th scope="col" style={cell}>byproduct</th>
              <th scope="col" style={cell}>fidelity</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ pick, r }) => (
              <tr key={pick.join('')} style={{ borderTop: '1px solid var(--border)' }}>
                <th scope="row" style={cell}>{pick.join(' ')}</th>
                <td style={cell}>{r.steps.map((s) => fmtDeg(s.used)).join(', ')}</td>
                <td style={cell}>{byproductLabel(r.byproduct)}</td>
                <td style={{ ...cell, color: r.fidelity < 0.999 ? 'var(--danger)' : 'var(--text-primary)' }}>{fmt(r.fidelity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="fig-dm-readout">
        <span>Worst over 16 patterns: <b>{fmt(worst)}</b></span>
        <span>Average: <b>{fmt(mean)}</b></span>
      </p>
      <SettledReadout text={`With adaptation ${adapt ? 'on' : 'off'}, the worst fidelity over 16 outcome patterns is ${fmt(worst)} and the average ${fmt(mean)}.`} />
    </div>
  )
}
