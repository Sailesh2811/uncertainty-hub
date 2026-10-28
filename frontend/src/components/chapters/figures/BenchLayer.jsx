import { useState } from 'react'
import { layerFidelity } from '../../../lib/quantum/benchmarking.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - layer fidelity of a chain.
 *
 * A chain of N qubits has N − 1 neighbouring pairs. Two layers of
 * simultaneous two-qubit gates cover them all. Layer fidelity LF is the
 * product of the process fidelities of everything in those layers; the error
 * per layered gate is EPLG = 1 − LF^(1/(N − 1)). The curve is LF against N.
 */

const W = 300
const H = 160
const PAD = 34
const NMAX = 100
const sx = (n) => PAD + (W - 2 * PAD) * ((n - 2) / (NMAX - 2))
const sy = (y) => H - PAD - (H - 2 * PAD) * y

export default function BenchLayer() {
  const [N, setN] = useState(10)
  const [e2, setE2] = useState(0.01)
  const [e1, setE1] = useState(0.001)
  const { LF, eplg } = layerFidelity({ N, f2: 1 - e2, f1: 1 - e1 })
  const pts = []
  for (let n = 2; n <= NMAX; n += 2) pts.push(`${sx(n).toFixed(1)},${sy(layerFidelity({ N: n, f2: 1 - e2, f1: 1 - e1 }).LF).toFixed(1)}`)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Qubits in the chain N</span>
          <input type="range" min="2" max={NMAX} step="1" value={N} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Qubits in the chain" aria-valuetext={`${N}`} />
          <b>{N}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Two-qubit infidelity</span>
          <input type="range" min="0.001" max="0.03" step="0.001" value={e2} onChange={(e) => setE2(Number(e.target.value))}
            aria-label="Two-qubit process infidelity" aria-valuetext={e2.toFixed(3)} />
          <b>{e2.toFixed(3)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>One-qubit infidelity per layer</span>
          <input type="range" min="0" max="0.005" step="0.0005" value={e1} onChange={(e) => setE1(Number(e.target.value))}
            aria-label="One-qubit process infidelity per layer" aria-valuetext={e1.toFixed(4)} />
          <b>{e1.toFixed(4)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: 380, display: 'block', margin: '0 auto' }}
        aria-label={`Layer fidelity against chain length. At N ${N} it is ${LF.toFixed(3)}, an error per layered gate of ${eplg.toFixed(4)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD - 8} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[2, 50, 100].map((n) => (
          <text key={n} x={sx(n)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{n}</text>
        ))}
        {[0, 0.5, 1].map((y) => (
          <text key={y} x={PAD - 4} y={sy(y) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{y}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">qubits in the chain N</text>
        <path d={`M${pts.join('L')}`} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(N)} cy={sy(LF)} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>{N - 1} two-qubit gates</span>
        <span>Layer fidelity: <b>{LF.toFixed(4)}</b></span>
        <span>EPLG: <b>{eplg.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Chain of ${N}: layer fidelity ${LF.toFixed(4)}, error per layered gate ${eplg.toFixed(4)}.`} />
    </div>
  )
}
