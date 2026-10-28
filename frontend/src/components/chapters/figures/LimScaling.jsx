import { useState } from 'react'
import { sql, heisenberg } from '../../../lib/quantum/metrology.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - two scalings, and what each one costs.
 *
 * Log axes: δφ against N from 1 to 1000, with the standard quantum limit
 * 1/√N and the Heisenberg limit 1/N. Three ways to use N: N qubits in a
 * product state at once (1/√N, N qubit-runs of time t), N qubits in a GHZ
 * state at once (1/N, N qubit-runs of time t), and one qubit passed through
 * the phase N times in a row (1/N, one qubit held for time N t). The table
 * below the plot is the resource count, which is what makes the comparison
 * fair or not.
 */

const W = 300
const H = 170
const PAD = 34
const lx = (N) => PAD + (W - 2 * PAD) * (Math.log10(N) / 3)
const ly = (d) => PAD + (H - 2 * PAD) * (-Math.log10(d) / 3)
const MODES = [
  { id: 'product', label: 'N in parallel, product', d: sql, qubits: (N) => N, time: () => 1 },
  { id: 'ghz', label: 'N in parallel, GHZ', d: heisenberg, qubits: (N) => N, time: () => 1 },
  { id: 'seq', label: 'One qubit, N passes', d: heisenberg, qubits: () => 1, time: (N) => N },
]
const line = (f) => [1, 10, 100, 1000].map((N) => `${lx(N).toFixed(1)},${ly(f(N)).toFixed(1)}`).join(' ')

export default function LimScaling() {
  const [N, setN] = useState(100)
  const [mode, setMode] = useState('product')
  const m = MODES.find((x) => x.id === mode)
  const d = m.d(N)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="How the N uses are arranged">
        {MODES.map((x) => (
          <button key={x.id} type="button" aria-pressed={mode === x.id} className={`fig-dm-chip${mode === x.id ? ' is-on' : ''}`} onClick={() => setMode(x.id)}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>N</span>
          <input type="range" min="1" max="1000" step="1" value={N} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Number of uses N" aria-valuetext={`${N}`} />
          <b>{N}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: 360, display: 'block', margin: '0 auto' }}
        aria-label={`Error against N on log axes. ${m.label} at N ${N} gives ${d.toFixed(4)} radians.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[1, 10, 100, 1000].map((t) => (
          <text key={t} x={lx(t)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        {[1, 0.1, 0.01, 0.001].map((t) => (
          <text key={t} x={PAD - 4} y={ly(t) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{t}</text>
        ))}
        <polyline points={line(sql)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <polyline points={line(heisenberg)} fill="none" stroke="var(--signal)" strokeWidth="2" strokeDasharray="5 3" />
        <text x={lx(1000) - 2} y={ly(sql(1000)) - 6} fontSize="9" textAnchor="end" fill="var(--ch-accent)">1/√N</text>
        <text x={lx(1000) - 2} y={ly(heisenberg(1000)) - 6} fontSize="9" textAnchor="end" fill="var(--signal)">1/N</text>
        <circle cx={lx(N)} cy={ly(d)} r="5" fill="var(--text-primary)" />
        <text x={W / 2} y={H - 3} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">N (log scale)</text>
      </svg>

      <p className="fig-dm-readout">
        <span>δφ: <b>{d.toFixed(4)}</b> rad</span>
        <span>Qubits: <b>{m.qubits(N)}</b></span>
        <span>Probe time: <b>{m.time(N)} t</b></span>
        <span>Qubit-time used: <b>{N} t</b></span>
      </p>
      <SettledReadout text={`${m.label}, N ${N}: error ${d.toFixed(4)} radians, using ${m.qubits(N)} qubits for ${m.time(N)} probe times.`} />
    </div>
  )
}
