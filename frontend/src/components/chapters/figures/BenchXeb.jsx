import { useMemo, useState } from 'react'
import { xebRun } from '../../../lib/quantum/benchmarking.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - cross-entropy benchmarking against the digital error model.
 *
 * Six qubits on a line, random circuits of growing depth (rcsXeb.js's
 * brickwork: Haar-random one-qubit gates, CZs between neighbours). Errors are
 * random Paulis inserted inside the circuit: 0.1% after each one-qubit gate,
 * e2 after each CZ. Dots are the measured F_XEB from 200 noisy runs; the line
 * is the product of (1 − e) over every gate.
 */

const DEPTHS = [2, 4, 6, 8, 10, 12]
const W = 300
const H = 170
const PAD = 34
const sx = (d) => PAD + (W - 2 * PAD) * ((d - 2) / 10)
const sy = (y) => H - PAD - (H - 2 * PAD) * Math.max(0, Math.min(1.05, y))

export default function BenchXeb() {
  const [e2, setE2] = useState(0.01)
  const rows = useMemo(() => DEPTHS.map((depth) => ({ depth, ...xebRun({ n: 6, depth, e1: 0.001, e2, trajectories: 200 }) })), [e2])
  const last = rows[rows.length - 1]
  const line = rows.map((r) => `${sx(r.depth).toFixed(1)},${sy(r.predicted).toFixed(1)}`).join('L')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>CZ error e2</span>
          <input type="range" min="0" max="0.03" step="0.005" value={e2} onChange={(e) => setE2(Number(e.target.value))}
            aria-label="CZ error" aria-valuetext={e2.toFixed(3)} />
          <b>{e2.toFixed(3)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: 380, display: 'block', margin: '0 auto' }}
        aria-label={`XEB fidelity against depth for six qubits. At depth 12, it is ${last.xeb.toFixed(3)} and the digital model predicts ${last.predicted.toFixed(3)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD - 8} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {DEPTHS.map((d) => (
          <text key={d} x={sx(d)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{d}</text>
        ))}
        {[0, 0.5, 1].map((y) => (
          <text key={y} x={PAD - 4} y={sy(y) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{y}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">depth (cycles)</text>
        <path d={`M${line}`} fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="5 3" />
        {rows.map((r) => (
          <g key={r.depth}>
            <line x1={sx(r.depth)} x2={sx(r.depth)} y1={sy(r.xeb - 2 * r.xebErr)} y2={sy(r.xeb + 2 * r.xebErr)} stroke="var(--ch-accent)" />
            <circle cx={sx(r.depth)} cy={sy(r.xeb)} r="3.5" fill="var(--ch-accent)" />
          </g>
        ))}
        <text x={W - PAD} y={PAD - 10} fontSize="9" textAnchor="end" fill="var(--text-muted)">dashed: ∏(1 − e)</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Depth 12: F<sub>XEB</sub> <b>{last.xeb.toFixed(3)}</b> ± {last.xebErr.toFixed(3)}</span>
        <span>∏(1 − e): <b>{last.predicted.toFixed(3)}</b></span>
        <span>{last.twoQ} CZs, {last.oneQ} one-qubit gates</span>
      </p>
      <SettledReadout text={`CZ error ${e2.toFixed(3)}: at depth 12 the XEB fidelity is ${last.xeb.toFixed(3)}, the model predicts ${last.predicted.toFixed(3)}.`} />
    </div>
  )
}
