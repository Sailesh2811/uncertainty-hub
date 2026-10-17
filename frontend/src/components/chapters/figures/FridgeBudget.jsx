import { useState } from 'react'
import { STAGES, fmtW, heatBudget } from './cryoMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — The refrigerator as a stack of budgets.
 *
 * Five plates, each colder than the last and each with a fixed power it
 * can remove. Every wire from room temperature to the chip conducts heat
 * onto every plate it passes, and every amplifier at 4 K dissipates its
 * own. Add qubits and the wires add up; the plate that runs out of budget
 * first is the one that caps the machine. In 2024 that plate is 4 K and
 * the number is about a thousand lines: the wiring wall.
 */
export default function FridgeBudget() {
  const [qubits, setQubits] = useState(100)
  const [lines, setLines] = useState(1)
  const b = heatBudget(qubits, lines)
  const worst = STAGES.reduce((w, s) => (b.load[s.key] / s.power > b.load[w.key] / w.power ? s : w), STAGES[0])
  const fraction = b.load[worst.key] / worst.power

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {[{ key: 'room', label: 'Room, 300 K', tK: 300 }, ...STAGES].map((s, i) => {
          const load = s.key === 'room' ? null : b.load[s.key]
          const frac = s.key === 'room' ? 0 : Math.min(1, load / s.power)
          const over = frac >= 1
          return (
            <div key={s.key} style={{ display: 'grid', gridTemplateColumns: '150px 1fr 120px', gap: 8, alignItems: 'center', padding: '6px 10px', borderRadius: 8, background: `color-mix(in srgb, var(--accent) ${8 + i * 6}%, var(--surface-soft))`, border: `1px solid ${over ? 'var(--danger)' : 'var(--border)'}` }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{s.label}</span>
              <div style={{ position: 'relative', height: 10, borderRadius: 999, background: 'var(--surface-muted)' }}>{load != null && <div style={{ height: '100%', width: `${frac * 100}%`, borderRadius: 999, background: over ? 'var(--danger)' : 'var(--accent)', opacity: 0.8, transition: 'width .2s' }} />}</div>
              <span className="font-mono" style={{ fontSize: 11, color: over ? 'var(--danger)' : 'var(--text-secondary)', textAlign: 'right' }}>{load == null ? 'the lab' : `${fmtW(load)} / ${fmtW(s.power)}`}</span>
            </div>
          )
        })}
      </div>
      <div className="lab-grid" data-min="narrow">
        <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Qubits</span><span className="font-mono">{qubits}</span></span>
          <input type="range" min={5} max={2000} step={5} value={qubits} onChange={(e) => setQubits(Number(e.target.value))} aria-label="Number of qubits" aria-valuetext={`${qubits} qubits`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </label>
        <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Control lines per qubit</span><span className="font-mono">{lines}</span></span>
          <input type="range" min={1} max={3} step={1} value={lines} onChange={(e) => setLines(Number(e.target.value))} aria-label="Control lines per qubit" aria-valuetext={`${lines} ${lines === 1 ? 'line' : 'lines'} per qubit`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </label>
      </div>
      <SettledReadout text={fraction >= 1 ? `The ${worst.label.toLowerCase()} is over budget.` : `The tightest plate is the ${worst.label.toLowerCase()} at ${(fraction * 100).toFixed(0)} percent of its cooling power.`} />
      <p style={{ margin: 0, fontSize: 12, color: fraction >= 1 ? 'var(--danger)' : 'var(--text-muted)' }}>
        {b.lines} coaxial lines and {b.readout} cryogenic amplifiers. {fraction >= 1 ? `The ${worst.label.toLowerCase()} is over budget: this machine does not stay cold.` : `The tightest plate is the ${worst.label.toLowerCase()} at ${(fraction * 100).toFixed(0)} percent of its cooling power.`} One line per qubit is a fixed frequency transmon; two adds a flux line for a tunable one; three is a tunable qubit with a tunable coupler. Order of magnitude loads after Krinner et al. 2019.
      </p>
    </div>
  )
}
