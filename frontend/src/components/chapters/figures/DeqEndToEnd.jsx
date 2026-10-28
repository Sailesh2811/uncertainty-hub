import { useState } from 'react'
import { endToEnd } from '../../../lib/quantum/dequantization.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - end-to-end cost of a sparse linear system, quantum against classical.
 *
 * A cost model, constants dropped, not a published bound: classical
 * conjugate gradient N s √κ log2(1/ε); one quantum solve s κ log2(N) log2(1/ε);
 * loading b, N; readout of one expectation value, 1/ε repetitions, or of every
 * entry, N/ε² repetitions. s = 10 nonzeros per row and ε = 0.01 are fixed.
 */

const S = 10
const EPS = 0.01
const MAXLOG = 18

function Bar({ label, value, color, y }) {
  const lg = Math.log10(value)
  const w = (210 * Math.max(0, Math.min(lg, MAXLOG))) / MAXLOG
  return (
    <g>
      <text x={0} y={y + 8} fontSize="9" fill="var(--text-secondary)">{label}</text>
      <rect x={0} y={y + 12} width={Math.max(1, w)} height={12} fill={color} />
      <text x={w + 4} y={y + 22} fontSize="9" fill="var(--text-muted)">10<tspan baselineShift="super" fontSize="6">{lg.toFixed(1)}</tspan></text>
    </g>
  )
}

export default function DeqEndToEnd() {
  const [logN, setLogN] = useState(6)
  const [kappa, setKappa] = useState(100)
  const [readout, setReadout] = useState('one')
  const r = endToEnd({ N: 10 ** logN, s: S, kappa, eps: EPS, readout })
  const winner = r.quantum < r.classical ? 'quantum' : 'classical'

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Size N = 10<sup>n</sup></span>
          <input type="range" min="3" max="12" step="1" value={logN} onChange={(e) => setLogN(Number(e.target.value))} aria-label="Size exponent n" aria-valuetext={`10 to the ${logN}`} />
          <b>{logN}</b>
        </label>
        <div className="fig-dm-row" role="group" aria-label="Condition number κ">
          {[10, 100, 10000].map((v) => (
            <button key={v} type="button" className={`fig-dm-chip${v === kappa ? ' is-on' : ''}`} aria-pressed={v === kappa} onClick={() => setKappa(v)}>
              κ = {v.toLocaleString('en-GB')}
            </button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="What must be read out">
          {[['one', 'One number'], ['all', 'Every entry']].map(([v, label]) => (
            <button key={v} type="button" className={`fig-dm-chip${v === readout ? ' is-on' : ''}`} aria-pressed={v === readout} onClick={() => setReadout(v)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <svg viewBox="0 0 320 84" role="img" style={{ maxWidth: '26rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`N 10 to the ${logN}, condition number ${kappa}, ${readout === 'one' ? 'one number' : 'every entry'} read out: classical 10 to the ${Math.log10(r.classical).toFixed(1)}, quantum 10 to the ${Math.log10(r.quantum).toFixed(1)}.`}>
        <Bar label="Classical, conjugate gradient" value={r.classical} color="var(--ch-accent)" y={6} />
        <Bar label="Quantum, load + solve × repetitions" value={r.quantum} color="var(--signal)" y={44} />
      </svg>

      <p className="fig-dm-readout">
        <span>One quantum solve: <b>10<sup>{Math.log10(r.run).toFixed(1)}</sup></b></span>
        <span>Repetitions: <b>10<sup>{Math.log10(r.reps).toFixed(1)}</sup></b></span>
        <span>Cheaper end to end: <b>{winner}</b></span>
      </p>
      <SettledReadout text={`Classical 10 to the ${Math.log10(r.classical).toFixed(1)}, quantum 10 to the ${Math.log10(r.quantum).toFixed(1)}. Cheaper: ${winner}.`} />
    </div>
  )
}
